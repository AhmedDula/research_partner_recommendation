const mongoose = require("mongoose");

const researcherProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    institution: { type: String, trim: true, maxlength: 200 },
    researchAreas: [{ type: String, trim: true, lowercase: true }],
    orcidId: { type: String, trim: true },
    openAlexAuthorId: { type: String, trim: true },
    lastSyncedAt: { type: Date },
  },
  { timestamps: true, collection: "researcher_profiles" },
);

// Partial index: only documents that have orcidId are checked
// Never store null for orcidId, or the index will reject the second profile
researcherProfileSchema.index(
  { orcidId: 1 },
  { unique: true, partialFilterExpression: { orcidId: { $exists: true } } },
);

module.exports = mongoose.model("ResearcherProfile", researcherProfileSchema);