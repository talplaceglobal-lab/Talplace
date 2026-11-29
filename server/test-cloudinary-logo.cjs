require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env.local"),
});

const cloudinary = require("./config/cloudinary.cjs");

async function testLogo() {
  const publicIds = [
    "talplace-logos",
    "talplace-branding/talplace-logos",
  ];

  for (const publicId of publicIds) {
    try {
      const result = await cloudinary.api.resource(publicId, {
        resource_type: "image",
        type: "upload",
      });

      console.log("\nFOUND:", publicId);
      console.log({
        public_id: result.public_id,
        resource_type: result.resource_type,
        type: result.type,
        format: result.format,
        secure_url: result.secure_url,
      });
    } catch (error) {
      console.log("\nNOT FOUND:", publicId);
      console.log(error.error?.message || error.message);
    }
  }
}

testLogo();