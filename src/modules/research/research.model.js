const mongoose = require("mongoose");

const researchPaperSchema = new mongoose.Schema(
  {
    source: {
      type: String,
      enum: ["csv", "manual", "openalex"],
      required: true,
    },
    externalId: { type: String, trim: true },
    researcherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ResearcherProfile",
    },
    doi: { type: String, trim: true, lowercase: true },
    contentHash: { type: String, trim: true },
    title: { type: String, required: true, trim: true },
    authors: [{ type: String, trim: true }],
    year: { type: Number, min: 1900, max: 2100 },
    venue: { type: String, trim: true },
    abstract: { type: String, trim: true },
    keywords: [{ type: String, trim: true, lowercase: true }],
    // Filled from OpenAlex on import, stays 0 for manual/CSV records
    citationCount: { type: Number, default: 0, min: 0 },
    // Pinned by the owner to show first on the profile Overview tab
    isFeatured: { type: Boolean, default: false },
    importId: { type: mongoose.Schema.Types.ObjectId, ref: "ImportReport" },
    // Draft until the owner reviews and publishes it from the app
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    // Set when the owner confirms permission to publish (required checkbox)
    permissionAttestedAt: { type: Date },
    // Assigned on publish, shown on the success screen as RS-YYYY-NNNN
    recordId: { type: String, trim: true },
    submittedAt: { type: Date },
    citationStyle: { type: String, trim: true, default: "APA 7th" },
    references: [
      {
        authors: [{ type: String, trim: true }],
        year: { type: Number, min: 1900, max: 2100 },
        title: { type: String, trim: true, maxlength: 500 },
        source: { type: String, trim: true, maxlength: 300 },
        publisher: { type: String, trim: true, maxlength: 200 },
        pages: { type: String, trim: true, maxlength: 50 },
        doi: { type: String, trim: true, lowercase: true },
      },
    ],
  },
  { timestamps: true, collection: "research_papers" },
);

researchPaperSchema.index(
  { source: 1, externalId: 1 },
  {
    unique: true,
    partialFilterExpression: { externalId: { $exists: true } },
  },
);

researchPaperSchema.index(
  { doi: 1 },
  {
    unique: true,
    partialFilterExpression: { doi: { $exists: true } },
  },
);

researchPaperSchema.index(
  { contentHash: 1 },
  {
    unique: true,
    partialFilterExpression: { contentHash: { $exists: true } },
  },
);

researchPaperSchema.index({ year: -1 });
researchPaperSchema.index({ keywords: 1 });
researchPaperSchema.index({ title: "text", abstract: "text" });
researchPaperSchema.index({ researcherId: 1, year: -1 });
// Partial index: drafts have no recordId yet, only published ones are checked
researchPaperSchema.index(
  { recordId: 1 },
  { unique: true, partialFilterExpression: { recordId: { $exists: true } } },
);
researchPaperSchema.index({ status: 1, submittedAt: -1 });

module.exports = mongoose.model("ResearchPaper", researchPaperSchema);
