const Joi = require("joi");

const ORCID_PATTERN = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/;

const fields = {
  fullName: Joi.string().trim().min(2).max(120),
  institution: Joi.string().trim().max(200),
  researchAreas: Joi.array().items(Joi.string().trim().max(100)).max(20),
  orcidId: Joi.string().trim().pattern(ORCID_PATTERN),
};

// Create requires fullName
const createProfile = Joi.object({
  ...fields,
  fullName: fields.fullName.required(),
});

// Update needs at least one field
const updateProfile = Joi.object(fields).min(1);

module.exports = { createProfile, updateProfile };