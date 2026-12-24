const Joi = require("joi");

const ORCID_PATTERN = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/;

const fields = {
  fullName: Joi.string().trim().min(2).max(120),
  institution: Joi.string().trim().max(200),
  researchAreas: Joi.array().items(Joi.string().trim().max(100)).max(20),
  orcidId: Joi.string().trim().pattern(ORCID_PATTERN),
  headline: Joi.string().trim().max(160).allow(""),
  location: Joi.string().trim().max(120).allow(""),
  avatarUrl: Joi.string().trim().uri().allow(""),
  about: Joi.string().trim().max(2000).allow(""),
  education: Joi.array().items(Joi.object({
    institution: Joi.string().trim().max(200).required(),
    degree: Joi.string().trim().max(120).allow(""),
    fieldOfStudy: Joi.string().trim().max(120).allow(""),
    startYear: Joi.number().integer().min(1950).max(2100),
    endYear: Joi.number().integer().min(1950).max(2100),
  })).max(10),
  cvUrl: Joi.string().trim().uri().allow(""),
  expertise: Joi.array().items(Joi.object({
    skill: Joi.string().trim().max(100).required(),
    level: Joi.string().valid("beginner", "intermediate", "advanced", "expert").required(),
  })).max(30),
  lookingFor: Joi.array().items(Joi.object({
    title: Joi.string().trim().max(120).required(),
    description: Joi.string().trim().max(500).allow(""),
  })).max(10),
};

// Create requires fullName
const createProfile = Joi.object({
  ...fields,
  fullName: fields.fullName.required(),
});

// Update needs at least one field
const updateProfile = Joi.object(fields).min(1);

module.exports = { createProfile, updateProfile };