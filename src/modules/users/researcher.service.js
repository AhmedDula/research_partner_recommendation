// Researcher profile and publications logic
const ResearcherProfile = require("./researcher.model");
const ResearchPaper = require("../research/research.model");
const ApiError = require("../../utils/ApiError");
const mongoose = require("mongoose");
const { importFromOpenAlex } = require("../research/research.service");

const ORCID_CONFLICT = "This ORCID is already linked to another profile";

const findOwnProfile = async (userId) => {
  const profile = await ResearcherProfile.findOne({ userId });
  if (!profile) throw ApiError.notFound("Researcher profile not found");
  return profile;
};

exports.createProfile = async (userId, data) => {
  const exists = await ResearcherProfile.exists({ userId });
  if (exists) throw ApiError.conflict("Profile already exists");

  try {
    return await ResearcherProfile.create({ ...data, userId });
  } catch (error) {
    if (error.code === 11000) throw ApiError.conflict(ORCID_CONFLICT);
    throw error;
  }
};

exports.getMyProfile = async (userId) => findOwnProfile(userId);

exports.updateMyProfile = async (userId, data) => {
  const profile = await findOwnProfile(userId);

  // New ORCID means old OpenAlex link no longer applies
  if (data.orcidId && data.orcidId !== profile.orcidId) {
    profile.openAlexAuthorId = undefined;
    profile.lastSyncedAt = undefined;
  }

  Object.assign(profile, data);

  try {
    await profile.save();
    return profile;
  } catch (error) {
    if (error.code === 11000) throw ApiError.conflict(ORCID_CONFLICT);
    throw error;
  }
};

exports.getProfileById = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest("Invalid profile id");
  }

  const profile = await ResearcherProfile.findById(id).select("-userId").lean();
  if (!profile) throw ApiError.notFound("Researcher profile not found");
  return profile;
};

exports.getMyPublications = async (userId, { page = 1, limit = 10 } = {}) => {
  const profile = await findOwnProfile(userId);

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  const filter = { researcherId: profile._id };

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
};

exports.syncMyPublications = async (userId) => {
  const profile = await findOwnProfile(userId);

  if (!profile.orcidId) {
    throw ApiError.badRequest("Add your ORCID to your profile before syncing");
  }

  const report = await importFromOpenAlex(profile.orcidId, profile._id);

  profile.lastSyncedAt = new Date();
  await profile.save();

  return report;
};
exports.updateAvatar = async (userId, file) => {
  if (!file) throw ApiError.badRequest("Avatar image is required");
  const profile = await findOwnProfile(userId);
  profile.avatarUrl = file.path;
  await profile.save();
  return profile;
};

exports.updateCv = async (userId, file) => {
  if (!file) throw ApiError.badRequest("CV PDF is required");
  const profile = await findOwnProfile(userId);
  profile.cvUrl = file.path;
  await profile.save();
  return profile;
};
