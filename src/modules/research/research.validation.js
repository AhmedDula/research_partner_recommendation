const Joi = require("joi");

const researchSchema = Joi.object({
  source: Joi.string().valid("csv", "manual", "openalex").required(),
  title: Joi.string().trim().min(3).max(500).required(),
  authors: Joi.array().items(Joi.string().trim()).default([]),
  year: Joi.number().integer().min(1900).max(2100).optional(),
  venue: Joi.string().trim().max(300).optional(),
  doi: Joi.string().trim().lowercase().pattern(/^10\.\d{4,9}\/\S+$/).optional(),
  abstract: Joi.string().trim().max(10000).optional(),
  keywords: Joi.array().items(Joi.string().trim().lowercase()).default([]),
  citationCount: Joi.number().integer().min(0).default(0),
  contentHash: Joi.string().length(64).required(),
}).unknown(false);

function validateResearch(record) {
  const { error, value } = researchSchema.validate(record, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    return {
      valid: false,
      errors: error.details.map((d) => d.message),
    };
  }

  return { valid: true, value };
}

const referenceSchema = Joi.object({
  authors: Joi.array().items(Joi.string().trim().max(200)).default([]),
  year: Joi.number().integer().min(1900).max(2100),
  title: Joi.string().trim().max(500).allow(""),
  source: Joi.string().trim().max(300).allow(""),
  publisher: Joi.string().trim().max(200).allow(""),
  pages: Joi.string().trim().max(50).allow(""),
  doi: Joi.string().trim().lowercase().allow(""),
});

// Fields the Add research flow sends (overview + references)
const researchFields = {
  title: Joi.string().trim().min(3).max(500),
  abstract: Joi.string().trim().max(10000).allow(""),
  keywords: Joi.array().items(Joi.string().trim().lowercase().max(100)).max(30),
  doi: Joi.string().trim().lowercase().allow(""),
  citationStyle: Joi.string().trim().max(50),
  references: Joi.array().items(referenceSchema).max(200),
};

// Creating publishes directly, so title, abstract and the permission
// checkbox are all required up front, no way around it
const createResearch = Joi.object({
  ...researchFields,
  title: researchFields.title.required(),
  abstract: Joi.string().trim().min(1).max(10000).required(),
  permissionAttested: Joi.boolean().valid(true).required(),
});

// Update needs at least one field
const updateResearch = Joi.object(researchFields).min(1);

module.exports = { validateResearch, createResearch, updateResearch };