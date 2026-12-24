const cloudinary = require("cloudinary").v2;
const env = require("./env");

if (env.cloudinary.cloudName) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
} else {
  // Not fatal — lets you develop other modules before Cloudinary keys exist.
  // Upload routes will fail clearly if hit without config.
  console.warn("[cloudinary] No CLOUDINARY_CLOUD_NAME set — image uploads will fail until configured.");
}

module.exports = cloudinary;
