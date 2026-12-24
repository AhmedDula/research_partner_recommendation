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

// Profile response shaped for the profile screens: header metrics,
// featured research, collaborators and followed companies in one payload
const buildProfileResponse = async (profile) => {
  const [stats, featuredResearch, populated] = await Promise.all([
    ResearchPaper.aggregate([
      { $match: { researcherId: profile._id } },
      {
        $group: {
          _id: null,
          publications: { $sum: 1 },
          citations: { $sum: "$citationCount" },
        },
      },
    ]),
    ResearchPaper.find({ researcherId: profile._id, isFeatured: true })
      .sort({ year: -1, _id: -1 })
      .lean(),
    ResearcherProfile.findById(profile._id)
      .populate("collaborators", "fullName headline institution avatarUrl")
      .lean(),
  ]);

  const data = { ...populated };
  delete data.userId;

  return {
    ...data,
    metrics: {
      publications: stats[0]?.publications || 0,
      citations: stats[0]?.citations || 0,
      collaborators: populated.collaborators.length,
      views: populated.profileViews || 0,
    },
    featuredResearch,
  };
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

exports.getMyProfile = async (userId) => buildProfileResponse(await findOwnProfile(userId));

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

  // Count the view before responding so the header metric stays honest
  const profile = await ResearcherProfile.findByIdAndUpdate(
    id,
    { $inc: { profileViews: 1 } },
    { new: true },
  ).lean();
  if (!profile) throw ApiError.notFound("Researcher profile not found");
  return buildProfileResponse(profile);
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

// Pin or unpin one of my papers on the profile Overview tab
exports.toggleFeatured = async (userId, paperId) => {
  if (!mongoose.isValidObjectId(paperId)) {
    throw ApiError.badRequest("Invalid research id");
  }
  const profile = await findOwnProfile(userId);
  const paper = await ResearchPaper.findOne({ _id: paperId, researcherId: profile._id });
  if (!paper) throw ApiError.notFound("Research paper not found");
  paper.isFeatured = !paper.isFeatured;
  await paper.save();
  return paper;
};

exports.addCollaborator = async (userId, profileId) => {
  if (!mongoose.isValidObjectId(profileId)) {
    throw ApiError.badRequest("Invalid profile id");
  }
  const profile = await findOwnProfile(userId);
  if (profile._id.equals(profileId)) {
    throw ApiError.badRequest("You cannot add yourself as a collaborator");
  }
  const collaborator = await ResearcherProfile.exists({ _id: profileId });
  if (!collaborator) throw ApiError.notFound("Researcher profile not found");
  // addToSet keeps the list free of duplicates on repeat taps
  await ResearcherProfile.updateOne(
    { _id: profile._id },
    { $addToSet: { collaborators: profileId } },
  );
  return buildProfileResponse(profile);
};

exports.removeCollaborator = async (userId, profileId) => {
  const profile = await findOwnProfile(userId);
  await ResearcherProfile.updateOne(
    { _id: profile._id },
    { $pull: { collaborators: profileId } },
  );
  return buildProfileResponse(profile);
};

