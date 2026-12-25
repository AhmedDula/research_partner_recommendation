// HTTP layer for researcher profiles
const service = require("./researcher.service");
const { sendSuccess } = require("../../utils/apiResponse");

exports.createProfile = async (req, res, next) => {
  try {
    const profile = await service.createProfile(req.user._id, req.body);
    return sendSuccess(res, 201, profile, "Profile created");
  } catch (error) {
    return next(error);
  }
};

exports.getMine = async (req, res, next) => {
  try {
    const profile = await service.getMyProfile(req.user._id);
    return sendSuccess(res, 200, profile, "Profile fetched");
  } catch (error) {
    return next(error);
  }
};

exports.updateMine = async (req, res, next) => {
  try {
    const profile = await service.updateMyProfile(req.user._id, req.body);
    return sendSuccess(res, 200, profile, "Profile updated");
  } catch (error) {
    return next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const profile = await service.getProfileById(req.params.id);
    return sendSuccess(res, 200, profile, "Profile fetched");
  } catch (error) {
    return next(error);
  }
};

exports.myPublications = async (req, res, next) => {
  try {
    const result = await service.getMyPublications(req.user._id, req.query);
    return sendSuccess(res, 200, result, "Publications fetched");
  } catch (error) {
    return next(error);
  }
};

exports.syncPublications = async (req, res, next) => {
  try {
    const report = await service.syncMyPublications(req.user._id);
    return sendSuccess(res, 201, report, "Publications sync finished");
  } catch (error) {
    return next(error);
  }
};
exports.uploadAvatar = async (req, res, next) => {
  try {
    const profile = await service.updateAvatar(req.user._id, req.file);
    return sendSuccess(res, 200, profile, "Avatar updated");
  } catch (error) {
    return next(error);
  }
};

exports.uploadCv = async (req, res, next) => {
  try {
    const profile = await service.updateCv(req.user._id, req.file);
    return sendSuccess(res, 200, profile, "CV updated");
  } catch (error) {
    return next(error);
  }
};

exports.toggleFeatured = async (req, res, next) => {
  try {
    const paper = await service.toggleFeatured(req.user._id, req.params.id);
    return sendSuccess(res, 200, paper, "Featured research updated");
  } catch (error) {
    return next(error);
  }
};

exports.addCollaborator = async (req, res, next) => {
  try {
    const profile = await service.addCollaborator(req.user._id, req.params.id);
    return sendSuccess(res, 200, profile, "Collaborator added");
  } catch (error) {
    return next(error);
  }
};

exports.removeCollaborator = async (req, res, next) => {
  try {
    const profile = await service.removeCollaborator(req.user._id, req.params.id);
    return sendSuccess(res, 200, profile, "Collaborator removed");
  } catch (error) {
    return next(error);
  }
};

