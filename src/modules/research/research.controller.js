const researchService = require("./research.service");
const { ApiError, sendSuccess } = require("../../utils/apiResponse");

async function importCsv(req, res, next) {
  try {
    if (!req.file) {
      throw ApiError.badRequest('CSV file is required in field "file"');
    }

    const profile = await researchService.getOwnProfileId(req.user._id);
    const report = await researchService.importResearchCsv(
      req.file.buffer,
      req.file.originalname,
      profile,
    );
    return sendSuccess(res, 201, report, "CSV import finished");
  } catch (error) {
    return next(error);
  }
}

async function createManual(req, res, next) {
  try {
    const profileId = await researchService.getOwnProfileId(req.user._id);
    const paper = await researchService.createManualResearch(req.body || {}, profileId);
    return sendSuccess(res, 201, paper, "Research paper created");
  } catch (error) {
    return next(error);
  }
}

async function list(req, res, next) {
  try {
    const result = await researchService.listResearch(req.query);
    return sendSuccess(res, 200, result, "Research papers fetched");
  } catch (error) {
    return next(error);
  }
}

async function getById(req, res, next) {
  try {
    const paper = await researchService.getResearchById(req.params.id);
    return sendSuccess(res, 200, paper, "Research paper fetched");
  } catch (error) {
    return next(error);
  }
}
const ORCID_PATTERN = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/;

async function importOpenAlex(req, res, next) {
  try {
    const orcid = String(req.body?.orcid || "").trim();
    if (!ORCID_PATTERN.test(orcid)) {
      throw ApiError.badRequest("orcid must look like 0000-0002-1825-0097");
    }

    const profileId = await researchService.getOwnProfileId(req.user._id);
    const report = await researchService.importFromOpenAlex(orcid, profileId);
    return sendSuccess(res, 201, report, "OpenAlex import finished");
  } catch (error) {
    return next(error);
  }
}

// ── Own research management ─────────────────────────────

async function createDraft(req, res, next) {
  try {
    const paper = await researchService.createDraft(req.user._id, req.body);
    return sendSuccess(res, 201, paper, "Research draft created");
  } catch (error) {
    return next(error);
  }
}

async function updateDraft(req, res, next) {
  try {
    const paper = await researchService.updateDraft(req.user._id, req.params.id, req.body);
    return sendSuccess(res, 200, paper, "Research draft updated");
  } catch (error) {
    return next(error);
  }
}

async function publish(req, res, next) {
  try {
    const paper = await researchService.publishResearch(req.user._id, req.params.id);
    return sendSuccess(res, 200, paper, "Research published");
  } catch (error) {
    return next(error);
  }
}

async function listMine(req, res, next) {
  try {
    const result = await researchService.listMyResearch(req.user._id, req.query);
    return sendSuccess(res, 200, result, "My research fetched");
  } catch (error) {
    return next(error);
  }
}

async function getMineById(req, res, next) {
  try {
    const paper = await researchService.getMyResearchById(req.user._id, req.params.id);
    return sendSuccess(res, 200, paper, "Research paper fetched");
  } catch (error) {
    return next(error);
  }
}

async function removeMine(req, res, next) {
  try {
    await researchService.deleteMyResearch(req.user._id, req.params.id);
    return sendSuccess(res, 200, null, "Research deleted");
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  importCsv,
  createManual,
  list,
  getById,
  importOpenAlex,
  createDraft,
  updateDraft,
  publish,
  listMine,
  getMineById,
  removeMine,
};