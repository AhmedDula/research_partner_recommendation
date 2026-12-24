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
    headline: { type: String, trim: true, maxlength: 160 },
    location: { type: String, trim: true, maxlength: 120 },
    avatarUrl: { type: String, trim: true },
    isVerified: { type: Boolean, default: false },
    about: { type: String, trim: true, maxlength: 2000 },
    education: [
      {
        institution: { type: String, trim: true, maxlength: 200 },
        degree: { type: String, trim: true, maxlength: 120 },
        fieldOfStudy: { type: String, trim: true, maxlength: 120 },
        startYear: { type: Number, min: 1950, max: 2100 },
        endYear: { type: Number, min: 1950, max: 2100 },
      },
    ],
    cvUrl: { type: String, trim: true },
    expertise: [
      {
        skill: { type: String, trim: true, maxlength: 100 },
        level: { type: String, enum: ["beginner", "intermediate", "advanced", "expert"] },
      },
    ],
    lookingFor: [
      {
        title: { type: String, trim: true, maxlength: 120 },
        description: { type: String, trim: true, maxlength: 500 },
      },
    ],
    profileViews: { type: Number, default: 0, min: 0 },
    // Collaborations tab: researcher profiles this researcher works with
    collaborators: [{ type: mongoose.Schema.Types.ObjectId, ref: "ResearcherProfile" }],
    // Companies followed from the Collaborations tab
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