const cloudinary = require("../config/cloudinary.cjs");

const LOGO_PUBLIC_ID = process.env.CLOUDINARY_LOGO_PUBLIC_ID;

function getWatermarkedUrl(publicId, resourceType = "image") {
  if (!publicId) {
    throw new Error("Cloudinary public ID is required.");
  }

  if (!LOGO_PUBLIC_ID) {
    throw new Error("CLOUDINARY_LOGO_PUBLIC_ID is missing.");
  }

  // Cloudinary uses colons for folder separators in overlay IDs.
  const overlayPublicId = LOGO_PUBLIC_ID.replace(/\//g, ":");

  return cloudinary.url(publicId, {
    resource_type: resourceType,
    secure: true,
    transformation: [
      {
        quality: "auto",
        fetch_format: "auto",
      },

      // 1. Declare the logo overlay.
      {
        overlay: overlayPublicId,
      },

      // 2. Resize and adjust the logo overlay.
      {
        crop: "scale",
        width: "0.28",
        flags: "relative",
        opacity: 85,
      },

      // 3. Apply the logo to the centre of the property media.
      {
        flags: "layer_apply",
        gravity: "center",
      },
    ],
  });
}

module.exports = { getWatermarkedUrl };