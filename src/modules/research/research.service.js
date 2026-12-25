const mongoose = require("mongoose");
const ResearchPaper = require("./research.model");
const ImportReport = require("./importReport.model");
const { parseCsv } = require("../../utils/csvParser");
const { normalizeResearch } = require("../../utils/normalizeResearch");
const { validateResearch } = require("./research.validation");
const { ApiError } = require("../../utils/apiResponse");
const openAlex = require("../../integrations/openalex/openalex.service");
const ResearcherProfile = require("../users/researcher.model");

const DUPLICATE_MESSAGE = "Duplicate record (DOI or contentHash already exists)";

function prepareRecord(raw, source) {
  return validateResearch(normalizeResearch(raw, source));
}

async function saveRows(rows, source, report, rowOffset ,extra = {}) {
  const counters = { inserted: 0, skipped: 0, failed: 0 };
  const rowErrors = [];

  for (let index = 0; index < rows.length; index++) {
    const rowNumber = index + rowOffset;
    const result = prepareRecord(rows[index], source);

    if (!result.valid) {
      counters.failed++;
      rowErrors.push({ row: rowNumber, message: result.errors.join("; ") });
      continue;
    }

    try {
      await ResearchPaper.create({ ...result.value,...extra,importId: report._id });
      counters.inserted++;
    } catch (error) {
      if (error.code === 11000) {
        counters.skipped++;
        rowErrors.push({ row: rowNumber, message: DUPLICATE_MESSAGE });
      } else {
        counters.failed++;
        rowErrors.push({ row: rowNumber, message: error.message });
      }
    }
  }

  report.inserted = counters.inserted;
  report.skipped = counters.skipped;
  report.failed = counters.failed;
  report.rowErrors = rowErrors;
  await report.save();

  return report;
}

async function importResearchCsv(buffer, fileName, researcherId) {
  let rows;
  try {
    rows = parseCsv(buffer);
  } catch (error) {
    throw ApiError.badRequest(`Invalid CSV: ${error.message}`);
  }

  const report = await ImportReport.create({ fileName, totalRows: rows.length });
  const extra = researcherId ? { researcherId, status: "published" } : {};
  return saveRows(rows, "csv", report, 2, extra);
}

async function importFromOpenAlex(orcid, researcherId) {
  const author = await openAlex.getAuthorByOrcid(orcid);
  const works = await openAlex.fetchWorksByAuthor(author.id.split("/").pop());
  const rows = works.map(openAlex.toResearchRecord);

  const report = await ImportReport.create({
    fileName: `openalex:${orcid}`,
    totalRows: rows.length,
  });

  const extra = researcherId ? { researcherId, status: "published" } : {};
  return saveRows(rows, "openalex", report, 1, extra);
}

async function createManualResearch(body, researcherId) {
  const result = prepareRecord(body, "manual");

  if (!result.valid) {
    throw ApiError.badRequest(result.errors.join("; "));
  }

  try {
    return await ResearchPaper.create({ ...result.value, researcherId });
  } catch (error) {
    if (error.code === 11000) {
      throw ApiError.conflict(DUPLICATE_MESSAGE);
    }
    throw error;
  }
}

async function listResearch({ page = 1, limit = 10, year, keyword } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));

  const filter = { status: "published" };
  if (year !== undefined) {
    filter.year = Number(year);
    if (!Number.isInteger(filter.year)) {
      throw ApiError.badRequest("year must be an integer");
    }
  }
  if (keyword) {
    filter.keywords = String(keyword).toLowerCase();
  }

  const [items, total] = await Promise.all([
    ResearchPaper.find(filter)
      .sort({ year: -1, _id: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    ResearchPaper.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}

async function getResearchById(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest("Invalid research id");
  }

  // Public view only ever shows published records, drafts stay private
  const paper = await ResearchPaper.findOne({ _id: id, status: "published" }).lean();
  if (!paper) {
    throw ApiError.notFound("Research paper not found");
  }

  return paper;
}

// ── Own research management ─────────────────────────────

// Papers belong to the profile, not the login account, so resolve it first
async function findOwnProfile(userId) {
  const profile = await ResearcherProfile.findOne({ userId });
  if (!profile) throw ApiError.notFound("Researcher profile not found");
  return profile;
}

async function findOwnPaper(userId, id) {
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest("Invalid research id");
  }
  const profile = await findOwnProfile(userId);
  const paper = await ResearchPaper.findOne({ _id: id, researcherId: profile._id });
  // Same 404 whether it is missing or someone else's, no ownership leak
  if (!paper) throw ApiError.notFound("Research paper not found");
  return paper;
}

async function getOwnProfileId(userId) {
  const profile = await findOwnProfile(userId);
  return profile._id;
}

async function createDraft(userId, body) {
  const profile = await findOwnProfile(userId);
  return ResearchPaper.create({ ...body, source: "manual", researcherId: profile._id });
}

async function updateDraft(userId, id, body) {
  const paper = await findOwnPaper(userId, id);
  // Published records are locked, edits go through a new draft
  if (paper.status === "published") {
    throw ApiError.conflict("Published research cannot be edited");
  }
  Object.assign(paper, body);
  await paper.save();
  return paper;
}

// Sequential per year, matches the RS-YYYY-NNNN shown on the success screen
async function nextRecordId(year) {
  const prefix = `RS-${year}-`;
  const last = await ResearchPaper.findOne({ recordId: new RegExp(`^${prefix}`) })
    .sort({ recordId: -1 })
    .select("recordId")
    .lean();
  const sequence = last ? Number(last.recordId.slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(sequence).padStart(4, "0")}`;
}

async function publishResearch(userId, id) {
  const paper = await findOwnPaper(userId, id);
  if (paper.status === "published") {
    throw ApiError.conflict("Research is already published");
  }
  // UI marks abstract required, so a draft without one cannot go live
  if (!paper.abstract || !paper.abstract.trim()) {
    throw ApiError.badRequest("Abstract is required before publishing");
  }

  const now = new Date();
  paper.status = "published";
  paper.permissionAttestedAt = now;
  paper.submittedAt = now;
  paper.recordId = await nextRecordId(now.getFullYear());

  try {
    await paper.save();
  } catch (error) {
    // Two publishes raced for the same recordId, take the next one
    if (error.code === 11000) {
      paper.recordId = await nextRecordId(now.getFullYear());
      await paper.save();
    } else {
      throw error;
    }
  }
  return paper;
}

async function listMyResearch(userId, { status, page = 1, limit = 10 } = {}) {
  const profile = await findOwnProfile(userId);
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));

  const filter = { researcherId: profile._id };
  if (status !== undefined) {
    if (!["draft", "published"].includes(status)) {
      throw ApiError.badRequest("status must be draft or published");
    }
    filter.status = status;
  }

  const [items, total] = await Promise.all([
    ResearchPaper.find(filter)
      .sort({ updatedAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    ResearchPaper.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}

async function getMyResearchById(userId, id) {
  return findOwnPaper(userId, id);
}

async function deleteMyResearch(userId, id) {
  const paper = await findOwnPaper(userId, id);
  await paper.deleteOne();
  return paper;
}

module.exports = {
  importResearchCsv,
  importFromOpenAlex,
  createManualResearch,
  listResearch,
  getResearchById,
  createDraft,
  updateDraft,
  publishResearch,
  listMyResearch,
  getMyResearchById,
  deleteMyResearch,
  getOwnProfileId,
};