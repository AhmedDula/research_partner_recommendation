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