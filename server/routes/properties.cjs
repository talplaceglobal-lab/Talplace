
const express = require("express");
const multer = require("multer");
const {
  randomUUID,
  randomInt,
  randomBytes,
  createHmac,
} = require("crypto");
const pool = require("../db/pool.cjs");
const cloudinary = require("../config/cloudinary.cjs");
const requireUserAuth = require("../middleware/requireUserAuth.cjs");
const { getWatermarkedUrl } = require("../utils/propertyWatermark.cjs");
const router = express.Router();
const sharp = require("sharp");
const ffmpeg = require("ffmpeg-static");
const { spawn } = require("child_process");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const yauzl = require("yauzl");
const zlib = require("zlib");
const { Transform } = require("stream");
const { pipeline } = require("stream/promises");

// ======================================================
// IMAGE UPLOAD CONFIGURATION
// ======================================================

const PROPERTY_IMAGE_MAX_SIZE = 10 * 1024 * 1024;
const PROPERTY_VIDEO_MAX_SIZE = 100 * 1024 * 1024;

const propertyMediaStorage = {
  _handleFile(req, file, cb) {
    const maxSize =
      file.fieldname === "images"
        ? PROPERTY_IMAGE_MAX_SIZE
        : file.fieldname === "video"
          ? PROPERTY_VIDEO_MAX_SIZE
          : 0;

    if (!maxSize) {
      return cb(new Error("Unsupported property media field."));
    }

    let size = 0;
    let chunks = [];
    let finished = false;
    let exceededLimit = false;

    const finish = (error, info) => {
      if (finished) return;
      finished = true;
      chunks = [];
      cb(error, info);
    };

    file.stream.on("data", (chunk) => {
      size += chunk.length;

      if (size > maxSize) {
        exceededLimit = true;
        chunks = [];
        return;
      }

      if (!exceededLimit) {
        chunks.push(chunk);
      }
    });

    file.stream.once("error", (error) => finish(error));

    file.stream.once("end", () => {
      if (exceededLimit || file.stream.truncated) {
        return finish(
          new multer.MulterError("LIMIT_FILE_SIZE", file.fieldname)
        );
      }

      const buffer = Buffer.concat(chunks, size);
      finish(null, { buffer, size });
    });
  },

  _removeFile(req, file, cb) {
    delete file.buffer;
    delete file.size;
    cb(null);
  },
};

const upload = multer({
  storage: propertyMediaStorage,
  limits: {
    fileSize: PROPERTY_VIDEO_MAX_SIZE,
    files: 21,
  },
  fileFilter: (req, file, cb) => {
    const allowedImageTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    const isImage =
      file.fieldname === "images" &&
      allowedImageTypes.includes(file.mimetype);

    const isVideo =
      file.fieldname === "video" &&
      file.mimetype.startsWith("video/");

    if (isImage || isVideo) {
      return cb(null, true);
    }

    return cb(
      new Error(
        file.fieldname === "video"
          ? "Only video files are allowed in the video field."
          : "Only JPEG, PNG, or WebP images are allowed in the images field."
      )
    );
  },
});

const handlePropertyMediaUpload = (req, res, next) => {
  upload.fields([
    { name: "images", maxCount: 20 },
    { name: "video", maxCount: 1 },
  ])(req, res, (error) => {
    if (error) {
      const isTooLarge = error.code === "LIMIT_FILE_SIZE";
      const message = isTooLarge
        ? error.field === "images"
          ? "Each property image must not exceed 10 MB."
          : "The property video must not exceed 100 MB."
        : error.message || "Unable to process the property media upload.";

      return res.status(isTooLarge ? 413 : 400).json({
        success: false,
        message,
      });
    }

    return next();
  });
};

const aiAssistUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 4,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (allowedTypes.includes(file.mimetype)) {
      return cb(null, true);
    }

    return cb(new Error("AI assistance accepts JPEG, PNG, or WebP images only."));
  },
});



const tourZipUpload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 250 * 1024 * 1024, // 250 MB maximum
    files: 1,
  },

  fileFilter: (req, file, cb) => {
    const isZipExtension = /\.zip$/i.test(file.originalname);

    const allowedMimeTypes = [
      "application/zip",
      "application/x-zip-compressed",
      "application/octet-stream",
    ];

    if (
      isZipExtension &&
      allowedMimeTypes.includes(file.mimetype)
    ) {
      return cb(null, true);
    }

    return cb(
      new Error("Please upload a valid Marzipano ZIP file.")
    );
  },
});


// ======================================================
// NATIVE 360 PANORAMA UPLOAD
// ======================================================

const panoramaUpload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 10,
    fields: 5,
    fieldSize: 1024 * 1024,
  },

  fileFilter: (req, file, cb) => {
    const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp"];
    const allowedMimeTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    const extension = path.extname(file.originalname).toLowerCase();

    if (
      file.fieldname === "panoramas" &&
      allowedExtensions.includes(extension) &&
      allowedMimeTypes.includes(file.mimetype)
    ) {
      return cb(null, true);
    }

    return cb(
      new Error("360 panoramas must be JPEG, PNG, or WebP images.")
    );
  },
});
// ======================================================
// ENUM MAPPINGS
// ======================================================

const listingTypeMap = {
  rent: "RENT",
  sale: "SALE",
  shortlet: "SHORT_LET",
  "short-let": "SHORT_LET",
  short_let: "SHORT_LET",
};

const propertyTypeAliases = {
  apartment: "APARTMENT",
  house: "HOUSE",
  "detached house": "HOUSE",
  "semi-detached house": "HOUSE",
  "terraced house": "HOUSE",
  bungalow: "HOUSE",
  duplex: "DUPLEX",
  land: "LAND",
  office: "OFFICE",
  commercial: "COMMERCIAL",
  shop: "COMMERCIAL",
  warehouse: "COMMERCIAL",
  other: "OTHER",
};

function normalizeListingType(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

function normalizePropertyType(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/_/g, "-");
}

// ======================================================
// VALIDATION HELPERS
// ======================================================

function optionalNumber(value, fieldName, options = {}) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error(`${fieldName} must be a valid number.`);
  }

  if (options.integer && !Number.isInteger(number)) {
    throw new Error(`${fieldName} must be a whole number.`);
  }

  if (options.min !== undefined && number < options.min) {
    throw new Error(`${fieldName} must be at least ${options.min}.`);
  }

  if (options.max !== undefined && number > options.max) {
    throw new Error(`${fieldName} cannot exceed ${options.max}.`);
  }

  return number;
}

function parseBoolean(value, fieldName, defaultValue = false) {
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }

  if (value === true || value === "true" || value === "1" || value === 1) {
    return true;
  }

  if (value === false || value === "false" || value === "0" || value === 0) {
    return false;
  }

  throw new Error(`${fieldName} must be true or false.`);
}

function parseAmenities(value) {
  if (value === undefined || value === null || value === "") {
    return [];
  }

  let result = value;

  if (typeof value === "string") {
    try {
      result = JSON.parse(value);
    } catch {
      throw new Error("The selected amenities are invalid.");
    }
  }

  if (!Array.isArray(result)) {
    throw new Error("Amenities must be a list.");
  }

  return [
    ...new Set(
      result
        .filter((item) => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ];
}


// ======================================================
// PROPERTY DUPLICATE DETECTION
// ======================================================

function normalizeDuplicateText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function duplicateTextSimilarity(first, second) {
  const a = new Set(normalizeDuplicateText(first).split(" ").filter(Boolean));
  const b = new Set(normalizeDuplicateText(second).split(" ").filter(Boolean));

  if (!a.size || !b.size) return 0;

  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection++;
  }

  return intersection / (a.size + b.size - intersection);
}

async function createPropertyImageHash(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer)) return null;

  try {
    const pixels = await sharp(buffer)
      .rotate()
      .resize(9, 8, { fit: "fill" })
      .greyscale()
      .raw()
      .toBuffer();

    let hash = 0n;
    let bit = 0n;

    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const left = pixels[y * 9 + x];
        const right = pixels[y * 9 + x + 1];

        if (left > right) {
          hash |= 1n << bit;
        }

        bit++;
      }
    }

    return hash.toString(16).padStart(16, "0");
  } catch {
    return null;
  }
}

function propertyImageHashDistance(first, second) {
  if (!first || !second) return 64;

  let value = BigInt("0x" + first) ^ BigInt("0x" + second);
  let distance = 0;

  while (value) {
    distance++;
    value &= value - 1n;
  }

  return distance;
}

async function getExistingPropertyImageHash(url) {
  try {
    const parsed = new URL(url);

    // Only fetch images hosted by Cloudinary.
    if (
      parsed.protocol !== "https:" ||
      !(
        parsed.hostname === "cloudinary.com" ||
        parsed.hostname.endsWith(".cloudinary.com")
      )
    ) {
      return null;
    }

    const response = await fetch(url, {
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) return null;

    const contentType = response.headers.get("content-type") || "";
    const contentLength = Number(
      response.headers.get("content-length") || 0
    );

    if (
      !contentType.startsWith("image/") ||
      (contentLength && contentLength > 12 * 1024 * 1024)
    ) {
      return null;
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    if (buffer.length > 12 * 1024 * 1024) return null;

    return await createPropertyImageHash(buffer);
  } catch {
    return null;
  }
}

async function findSimilarPropertyDuplicate(client, input) {
  const incomingHashes = [];

  for (const buffer of input.imageBuffers || []) {
    const hash = await createPropertyImageHash(buffer);
    if (hash) incomingHashes.push(hash);
  }

  // Retained images must also be checked when editing without
  // uploading replacement images.
  for (const url of input.imageUrls || []) {
    const hash = await getExistingPropertyImageHash(url);
    if (hash) incomingHashes.push(hash);
  }

  const result = await client.query(
    `
    SELECT
      p."id",
      p."title",
      p."address",
      p."city",
      p."state",
      p."type",
      p."listingType",
      p."bedrooms",
      p."bathrooms",
      p."area",
      COALESCE(
        json_agg(
          DISTINCT pi."url"
        ) FILTER (WHERE pi."url" IS NOT NULL),
        '[]'::json
      ) AS "images"
    FROM public."Property" p
    LEFT JOIN public."PropertyImage" pi
      ON pi."propertyId" = p."id"
    WHERE LOWER(BTRIM(p."state")) = LOWER(BTRIM($1))
      AND LOWER(p."type"::text) = LOWER($2::text)
      AND LOWER(p."listingType"::text) = LOWER($3::text)
      AND ($4::text IS NULL OR p."id" <> $4)
    GROUP BY p."id"
    ORDER BY p."createdAt" DESC
    LIMIT 150
    `,
    [
      input.state,
      input.propertyType,
      input.listingType,
      input.excludePropertyId || null,
    ]
  );

  for (const candidate of result.rows) {
    const titleSimilarity = duplicateTextSimilarity(
      input.title,
      candidate.title
    );

    const addressSimilarity = duplicateTextSimilarity(
      input.address,
      candidate.address
    );

    const citySimilarity = duplicateTextSimilarity(
      input.city,
      candidate.city
    );

    const featureMatches = [];

    for (const field of ["bedrooms", "bathrooms"]) {
      if (
        input[field] !== null &&
        input[field] !== undefined &&
        candidate[field] !== null &&
        candidate[field] !== undefined &&
        Number(input[field]) === Number(candidate[field])
      ) {
        featureMatches.push(field);
      }
    }

    if (
      input.area !== null &&
      input.area !== undefined &&
      candidate.area !== null &&
      candidate.area !== undefined
    ) {
      const incomingArea = Number(input.area);
      const existingArea = Number(candidate.area);
      const tolerance = Math.max(5, incomingArea * 0.05);

      if (Math.abs(incomingArea - existingArea) <= tolerance) {
        featureMatches.push("area");
      }
    }

    // Avoid downloading images for candidates with little
    // similarity in their title or street address.
    const possibleTextMatch =
      titleSimilarity >= 0.35 ||
      addressSimilarity >= 0.55 ||
      (
        citySimilarity >= 0.30 &&
        (titleSimilarity >= 0.20 || addressSimilarity >= 0.30)
      );

    if (!possibleTextMatch) continue;

    let imageMatch = false;

    if (incomingHashes.length) {
      for (const url of candidate.images || []) {
        const existingHash = await getExistingPropertyImageHash(url);

        if (!existingHash) continue;

        if (
          incomingHashes.some(
            (incomingHash) =>
              propertyImageHashDistance(incomingHash, existingHash) <= 8
          )
        ) {
          imageMatch = true;
          break;
        }
      }
    }

    // Strong image match plus matching identifying content,
    // or an exceptionally close address/title/features match.
    const duplicate =
      (
        citySimilarity >= 0.30 &&
        imageMatch &&
        (titleSimilarity >= 0.4 || addressSimilarity >= 0.6)
      ) ||
      (
        citySimilarity >= 0.30 &&
        addressSimilarity >= 0.88 &&
        titleSimilarity >= 0.45 &&
        featureMatches.length >= 2
      );

    if (duplicate) {
      return {
        id: candidate.id,
        title: candidate.title,
        address: candidate.address,
        city: candidate.city,
        state: candidate.state,
      };
    }
  }

  return null;
}

// ======================================================
// CLOUDINARY HELPERS
// ======================================================

// ======================================================
// CLOUDINARY IMAGE HELPERS
// ======================================================


const LOGO_PUBLIC_ID = process.env.CLOUDINARY_LOGO_PUBLIC_ID;

// Cache the logo so Cloudinary is not contacted for every uploaded image.
let watermarkBufferPromise = null;

async function getWatermarkBuffer() {
  if (!LOGO_PUBLIC_ID) {
    throw new Error("CLOUDINARY_LOGO_PUBLIC_ID is missing.");
  }

  if (!watermarkBufferPromise) {
    watermarkBufferPromise = (async () => {
      const logoUrl = cloudinary.url(LOGO_PUBLIC_ID, {
        secure: true,
        resource_type: "image",
      });

      const response = await fetch(logoUrl);

      if (!response.ok) {
        throw new Error(
          "Unable to retrieve the TALPLACE watermark logo."
        );
      }

      return Buffer.from(await response.arrayBuffer());
    })().catch((error) => {
      // Allow another attempt if the first download fails.
      watermarkBufferPromise = null;
      throw error;
    });
  }

  return watermarkBufferPromise;
}

// Create a separate image with the TALPLACE logo permanently embedded.
async function createWatermarkedImage(imageBuffer) {
  const metadata = await sharp(imageBuffer, { limitInputPixels: 100000000, failOn: "warning" }).metadata();

  if (!metadata.width || !metadata.height) {
    throw new Error("Unable to read the uploaded image dimensions.");
  }

  const watermarkBuffer = await getWatermarkBuffer();

  const watermarkWidth = Math.max(
    1,
    Math.round(metadata.width * 0.28)
  );

  const resizedLogo = await sharp(watermarkBuffer)
    .resize({
      width: watermarkWidth,
      withoutEnlargement: true,
    })
    .png()
    .toBuffer();

  // Apply 85% opacity to the watermark.
  const watermarkMetadata = await sharp(resizedLogo).metadata();

  const watermarkSvg = Buffer.from(`
    <svg
      width="${watermarkMetadata.width}"
      height="${watermarkMetadata.height}"
      xmlns="http://www.w3.org/2000/svg"
    >
      <image
        href="data:image/png;base64,${resizedLogo.toString("base64")}"
        width="100%"
        height="100%"
        opacity="0.85"
      />
    </svg>
  `);

  // Flatten transparent images against white and bake in the watermark.
  return sharp(imageBuffer, { limitInputPixels: 100000000, failOn: "warning" })
    .rotate()
    .flatten({ background: "#ffffff" })
    .composite([
      {
        input: watermarkSvg,
        gravity: "centre",
        blend: "over",
      },
    ])
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
}



async function createWatermarkedVideo(videoBuffer) {
  if (!ffmpeg) {
    throw new Error("FFmpeg executable was not found.");
  }

  const logoPublicId = process.env.CLOUDINARY_LOGO_PUBLIC_ID;

  if (!logoPublicId) {
    throw new Error("CLOUDINARY_LOGO_PUBLIC_ID is missing.");
  }

  const tempDir = await fs.mkdtemp(
    path.join(os.tmpdir(), "talplace-video-")
  );

  const inputPath = path.join(tempDir, "original.mp4");
  const logoPath = path.join(tempDir, "watermark.png");
  const outputPath = path.join(tempDir, "watermarked.mp4");

  try {
    await fs.writeFile(inputPath, videoBuffer);

    const logoUrl = cloudinary.url(logoPublicId, {
      secure: true,
      resource_type: "image",
      type: "upload",
      format: "png",
    });

    const logoResponse = await fetch(logoUrl);

    if (!logoResponse.ok) {
      throw new Error("Unable to retrieve the TALPLACE watermark logo.");
    }

    const logoBuffer = Buffer.from(await logoResponse.arrayBuffer());
    await fs.writeFile(logoPath, logoBuffer);

    await new Promise((resolve, reject) => {
      const args = [
        "-y",
        "-i", inputPath,
        "-i", logoPath,
        "-filter_complex",
        "[1:v][0:v]scale2ref=w=main_w*0.28:h=-1[wm][base];[base][wm]overlay=(W-w)/2:(H-h)/2:format=auto[v]",
        "-map", "[v]",
        "-map", "0:a?",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "23",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "128k",
        "-movflags", "+faststart",
        outputPath,
      ];

      const child = spawn(ffmpeg, args, {
        windowsHide: true,
      });

      let errorOutput = "";
      let settled = false;
      let timedOut = false;

      const timeout = setTimeout(() => {
        timedOut = true;
        child.kill();
      }, 15 * 60 * 1000);

      const finish = (error) => {
        if (settled) return;

        settled = true;
        clearTimeout(timeout);

        if (error) {
          reject(error);
        } else {
          resolve();
        }
      };

      child.stderr.on("data", (data) => {
        errorOutput = (
          errorOutput + data.toString()
        ).slice(-8000);
      });

      child.once("error", (error) => {
        finish(error);
      });

      child.once("close", (code, signal) => {
        if (timedOut) {
          return finish(
            new Error("Video processing exceeded the 15-minute time limit.")
          );
        }

        if (code === 0) {
          return finish();
        }

        finish(
          new Error(
            `Video watermarking failed (exit code ${code ?? "unknown"}): ${errorOutput}`
          )
        );
      });
    });

    return await fs.readFile(outputPath);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}


function uploadBufferToCloudinary(
  buffer,
  resourceType = "image",
  options = {}
) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "talplace/properties",
        resource_type: resourceType,
        ...options,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    stream.end(buffer);
  });
}



// ======================================================
// MARZIPANO TOUR CLOUDINARY HELPERS
// ======================================================

const TOUR_MAX_FILES = 3000;
const TOUR_MAX_ENTRIES = 6000;
const TOUR_MAX_UNCOMPRESSED_SIZE = 500 * 1024 * 1024;
const TOUR_MAX_FILE_SIZE = 100 * 1024 * 1024;

function getTourResourceType(filePath) {
  const extension = path.extname(filePath).toLowerCase();

  const imageExtensions = [
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".gif",
    ".avif",
  ];

  return imageExtensions.includes(extension) ? "image" : "raw";
}

function validateTourFilePath(filePath) {
  if (
    !filePath ||
    filePath.includes("\\") ||
    filePath.includes("\0") ||
    filePath.startsWith("/") ||
    /^[a-zA-Z]:/.test(filePath)
  ) {
    return false;
  }

  const segments = filePath.split("/");

  if (
    segments.some(
      (segment) =>
        !segment ||
        segment === "." ||
        segment === ".."
    )
  ) {
    return false;
  }

  const allowedExtensions = [
    ".html",
    ".htm",
    ".js",
    ".css",
    ".json",
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".gif",
    ".avif",
    ".svg",
    ".ico",
    ".xml",
    ".txt",
    ".bin",
    ".webmanifest",
    ".woff",
    ".woff2",
    ".ttf",
    ".otf",
  ];

  return allowedExtensions.includes(
    path.extname(filePath).toLowerCase()
  );
}


async function uploadTourStreamToCloudinary(
  inputStream,
  options,
  expectedCrc32
) {
  let resolveUpload;
  let rejectUpload;

  const uploadResult = new Promise((resolve, reject) => {
    resolveUpload = resolve;
    rejectUpload = reject;
  });

  const outputStream = cloudinary.uploader.upload_stream(
    options,
    (error, result) => {
      if (error) return rejectUpload(error);
      resolveUpload(result);
    }
  );

  const pipelineStreams = [inputStream];

  if (expectedCrc32 !== undefined && expectedCrc32 !== null) {
    let actualCrc32 = 0;

    const crc32Verifier = new Transform({
      transform(chunk, encoding, callback) {
        actualCrc32 = zlib.crc32(chunk, actualCrc32);
        callback(null, chunk);
      },
      flush(callback) {
        if ((actualCrc32 >>> 0) !== (expectedCrc32 >>> 0)) {
          return callback(
            new Error("Marzipano ZIP entry CRC-32 checksum mismatch.")
          );
        }

        callback();
      },
    });

    pipelineStreams.push(crc32Verifier);
  }

  pipelineStreams.push(outputStream);

  const pipelineResult = pipeline(...pipelineStreams);

  const [, result] = await Promise.all([
    pipelineResult,
    uploadResult,
  ]);

  return result;
}



function destroyTourCloudinaryAssets(assets) {
  return Promise.allSettled(
    assets.map((asset) =>
      cloudinary.uploader.destroy(asset.publicId, {
        resource_type: asset.resourceType,
        type: "authenticated",
      })
    )
  ).then((results) => {
    const failedCount = results.filter(
      (result) => result.status === "rejected"
    ).length;

    if (failedCount > 0) {
      console.error("Cloudinary asset cleanup incomplete:", {
        failedCount,
        totalCount: results.length,
      });
    }

    return results;
  });
}

function collectTourCloudinaryAssets(value, assets = [], seen = new Set()) {
  if (!value || typeof value !== "object") {
    return assets;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectTourCloudinaryAssets(item, assets, seen);
    }
    return assets;
  }

  if (value.publicId && value.resourceType) {
    const key = `${value.resourceType}:${value.publicId}`;

    if (!seen.has(key)) {
      seen.add(key);
      assets.push({
        publicId: value.publicId,
        resourceType: value.resourceType,
      });
    }
  }

  for (const child of Object.values(value)) {
    if (child && typeof child === "object") {
      collectTourCloudinaryAssets(child, assets, seen);
    }
  }

  return assets;
}


async function uploadMarzipanoZip(zipBuffer, propertyId, tourId) {
  const folder = `talplace/virtual-tours/${propertyId}/${tourId}`;

  const isDocumentationFile = (fileName) =>
    !fileName.includes("/") &&
    ["README.TXT", "LICENSE.TXT"].includes(
      fileName.toUpperCase()
    );

  // --------------------------------------------
  // PASS 1: Inspect ZIP and determine its folder
  // --------------------------------------------
  const inspectZip = () =>
    new Promise((resolve, reject) => {
      yauzl.fromBuffer(
        zipBuffer,
        {
          lazyEntries: true,
          validateEntrySizes: true,
          strictFileNames: true,
        },
        (zipError, zipfile) => {
          if (zipError) return reject(zipError);

          const entries = [];
          let fileCount = 0;
          let entryCount = 0;
          let totalSize = 0;
          let finished = false;

          const fail = (error) => {
            if (finished) return;
            finished = true;

            try {
              zipfile.close();
            } catch (_) { }

            reject(error);
          };

          zipfile.on("error", fail);

          zipfile.on("entry", (entry) => {
            if (finished) return;

            try {
              entryCount += 1;

              if (entryCount > TOUR_MAX_ENTRIES) {
                throw new Error(
                  "The tour ZIP contains too many entries."
                );
              }
              const originalPath = entry.fileName;

              // Reject unsafe paths, including directory paths.
              if (
                originalPath.includes("\\") ||
                originalPath.includes("\0") ||
                originalPath.startsWith("/") ||
                /^[a-zA-Z]:/.test(originalPath)
              ) {
                throw new Error(
                  `Unsafe ZIP path: ${originalPath}`
                );
              }

              const isDirectory = originalPath.endsWith("/");
              const checkedPath = isDirectory
                ? originalPath.slice(0, -1)
                : originalPath;

              if (
                !checkedPath ||
                checkedPath.split("/").some(
                  (part) =>
                    !part || part === "." || part === ".."
                )
              ) {
                throw new Error(
                  `Unsafe ZIP path: ${originalPath}`
                );
              }


              if (!isDirectory) {
                fileCount += 1;
                totalSize += entry.uncompressedSize || 0;

                if (fileCount > TOUR_MAX_FILES) {
                  throw new Error(
                    "The tour contains too many files."
                  );
                }

                if (
                  totalSize > TOUR_MAX_UNCOMPRESSED_SIZE
                ) {
                  throw new Error(
                    "The extracted tour is too large."
                  );
                }

                if (
                  entry.uncompressedSize > TOUR_MAX_FILE_SIZE
                ) {
                  throw new Error(
                    `Tour file is too large: ${originalPath}`
                  );
                }

                if (!isDocumentationFile(originalPath) && !validateTourFilePath(originalPath)) {
                  throw new Error(
                    `Unsupported or unsafe tour file: ${originalPath}`
                  );
                }
              }

              // Reject encrypted ZIP entries.
              if (entry.generalPurposeBitFlag & 0x1) {
                throw new Error(
                  "Encrypted ZIP files are not supported."
                );
              }

              // Reject symbolic links.
              const unixMode =
                (entry.externalFileAttributes >>> 16) & 0xF000;

              if (unixMode === 0xA000) {
                throw new Error(
                  "Symbolic links are not allowed in tour ZIP files."
                );
              }

              entries.push({
                fileName: originalPath,
                isDirectory,
              });

              zipfile.readEntry();
            } catch (error) {
              fail(error);
            }
          });

          zipfile.on("end", () => {
            if (finished) return;
            finished = true;
            resolve(entries);
          });

          zipfile.readEntry();
        }
      );
    });

  const entries = await inspectZip();

  const fileNames = entries
    .filter((entry) => !entry.isDirectory)
    .map((entry) => entry.fileName);

  let prefix = "";

  if (fileNames.includes("index.html")) {
    // ZIP already has index.html at its root.
    prefix = "";
  } else {
    // Find index.html inside one top-level folder.
    const candidates = fileNames.filter((name) =>
      /^[^/]+\/index\.html$/i.test(name)
    );

    if (candidates.length !== 1) {
      throw new Error(
        "Could not find index.html. The ZIP must contain index.html at its root or inside one enclosing folder."
      );
    }

    prefix = candidates[0].split("/")[0] + "/";
  }

  // Ensure tour files belong to the selected folder.
  for (const fileName of fileNames) {
    if (isDocumentationFile(fileName)) continue;

    if (prefix && !fileName.startsWith(prefix)) {
      throw new Error(
        `Unexpected file outside the Marzipano folder: ${fileName}`
      );
    }

    if (!prefix && fileName.includes("/")) {
      throw new Error(
        `Unexpected nested folder in ZIP: ${fileName}`
      );
    }
  }

  // --------------------------------------------
  // PASS 2: Upload files using normalized paths
  // --------------------------------------------
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(
      zipBuffer,
      {
        lazyEntries: true,
        validateEntrySizes: true,
        strictFileNames: true,
      },
      (zipError, zipfile) => {
        if (zipError) return reject(zipError);

        const manifest = {};
        const uploadedAssets = [];
        const seenPaths = new Set();
        const seenPublicIds = new Set();

        let finished = false;

        const fail = async (error) => {
          if (finished) return;
          finished = true;

          try {
            zipfile.close();
          } catch (_) { }

          await destroyTourCloudinaryAssets(uploadedAssets);
          reject(error);
        };

        zipfile.on("error", fail);

        zipfile.on("entry", async (entry) => {
          if (finished) return;

          try {
            const originalPath = entry.fileName;

            // Skip directory entries.
            if (originalPath.endsWith("/")) {
              zipfile.readEntry();
              return;
            }

            // Skip root-level documentation files.
            if (isDocumentationFile(originalPath)) {
              zipfile.readEntry();
              return;
            }

            // Remove the enclosing folder if present.
            const filePath = prefix
              ? originalPath.slice(prefix.length)
              : originalPath;

            if (
              !filePath ||
              !validateTourFilePath(filePath)
            ) {
              throw new Error(
                `Unsupported or unsafe tour file: ${originalPath}`
              );
            }

            const normalizedFilePath = filePath.normalize("NFC").toLowerCase();
            if (seenPaths.has(normalizedFilePath)) {
              throw new Error(
                `Duplicate file in tour ZIP: ${filePath}`
              );
            }

            seenPaths.add(normalizedFilePath);

            const resourceType =
              getTourResourceType(filePath);

            const extension =
              path.extname(filePath).toLowerCase();

            const publicId =
              resourceType === "image"
                ? filePath.slice(0, -extension.length)
                : filePath;
            // Prevent different files from mapping to the same Cloudinary public ID.
            const normalizedPublicId =
              `${resourceType}:${publicId.normalize("NFC").toLowerCase()}`;

            if (seenPublicIds.has(normalizedPublicId)) {
              throw new Error(
                `Cloudinary public ID collision in tour ZIP: ${filePath}`
              );
            }

            seenPublicIds.add(normalizedPublicId);

            const readStream = await new Promise(
              (streamResolve, streamReject) => {
                zipfile.openReadStream(
                  entry,
                  (error, stream) => {
                    if (error) return streamReject(error);
                    streamResolve(stream);
                  }
                );
              }
            );

            const result =
              await uploadTourStreamToCloudinary(
                readStream,
                {
                  folder,
                  public_id: publicId,
                  resource_type: resourceType,
                  type: "authenticated",
                  overwrite: false,
                  unique_filename: false,
                  use_filename: false,
                },
                entry.crc32
              );

            const asset = {
              publicId: result.public_id,
              resourceType,
              format:
                result.format ||
                extension.replace(".", ""),
            };

            uploadedAssets.push(asset);
            manifest[filePath] = asset;

            zipfile.readEntry();
          } catch (error) {
            await fail(error);
          }
        });

        zipfile.on("end", async () => {
          if (finished) return;

          if (!manifest["index.html"]) {
            await fail(
              new Error(
                "The Marzipano ZIP does not contain a valid index.html file."
              )
            );
            return;
          }

          finished = true;

          resolve({
            folder,
            manifest,
            uploadedAssets,
            entryFile: "index.html",
          });
        });

        zipfile.readEntry();
      }
    );
  });
}




// ======================================================

// ======================================================
// NATIVE PANORAMA VALIDATION AND CLOUDINARY UPLOAD
// ======================================================

async function uploadNativePanoramas(
  files,
  propertyId,
  tourId,
  sceneTitlesInput,
  startSceneIndexInput
) {
  if (!Array.isArray(files) || files.length < 1 || files.length > 10) {
    const error = new Error("Upload between 1 and 10 panorama images.");
    error.statusCode = 400;
    throw error;
  }

  const totalBytes = files.reduce(
    (total, file) => total + (file.size || file.buffer?.length || 0),
    0
  );

  if (totalBytes > 100 * 1024 * 1024) {
    const error = new Error("The combined panorama upload cannot exceed 100MB.");
    error.statusCode = 400;
    throw error;
  }

  let sceneTitles = [];

  if (sceneTitlesInput) {
    try {
      sceneTitles = JSON.parse(sceneTitlesInput);
    } catch {
      const error = new Error("Scene titles must be valid JSON.");
      error.statusCode = 400;
      throw error;
    }

    if (
      !Array.isArray(sceneTitles) ||
      sceneTitles.length !== files.length ||
      sceneTitles.some(
        (title) =>
          typeof title !== "string" ||
          !title.trim() ||
          title.trim().length > 80
      )
    ) {
      const error = new Error(
        "Provide one valid scene title (maximum 80 characters) for each panorama."
      );
      error.statusCode = 400;
      throw error;
    }
  }

  const startSceneIndex =
    startSceneIndexInput === undefined || startSceneIndexInput === ""
      ? 0
      : Number(startSceneIndexInput);

  if (
    !Number.isInteger(startSceneIndex) ||
    startSceneIndex < 0 ||
    startSceneIndex >= files.length
  ) {
    const error = new Error("Choose a valid starting room.");
    error.statusCode = 400;
    throw error;
  }

  const folder = `talplace/virtual-tours/${propertyId}/${tourId}`;
  const uploadedAssets = [];
  const scenes = [];

  try {
    for (let index = 0; index < files.length; index++) {
      const file = files[index];

      if (!file?.buffer?.length) {
        const error = new Error("One of the panorama files is empty.");
        error.statusCode = 400;
        throw error;
      }

      const sourceMetadata = await sharp(file.buffer, {
        animated: false,
        limitInputPixels: 100000000,
      }).metadata();

      const allowedFormats = ["jpeg", "png", "webp"];

      if (!allowedFormats.includes(sourceMetadata.format)) {
        const error = new Error(
          "Panoramas must be genuine JPEG, PNG, or WebP image files."
        );
        error.statusCode = 400;
        throw error;
      }

      if (sourceMetadata.pages && sourceMetadata.pages > 1) {
        const error = new Error("Animated or multipage images are not supported.");
        error.statusCode = 400;
        throw error;
      }

      let panoramaBuffer = file.buffer;
      let metadata = sourceMetadata;

      if (sourceMetadata.orientation && sourceMetadata.orientation !== 1) {
        const normalized = await sharp(file.buffer, {
          animated: false,
          limitInputPixels: 100000000,
        })
          .rotate()
          .toFormat(sourceMetadata.format)
          .toBuffer({ resolveWithObject: true });

        panoramaBuffer = normalized.data;
        metadata = normalized.info;
      }

      if (
        !metadata.width ||
        !metadata.height ||
        metadata.width < 1024 ||
        metadata.height < 512 ||
        metadata.width > 16000 ||
        metadata.height > 8000 ||
        metadata.width * metadata.height > 100000000
      ) {
        const error = new Error(
          "Each panorama must be between 1024 x 512 and 16000 x 8000 pixels."
        );
        error.statusCode = 400;
        throw error;
      }

      const aspectRatio = metadata.width / metadata.height;

      if (Math.abs(aspectRatio - 2) > 0.02) {
        const error = new Error(
          `"${file.originalname}" is not a 2:1 equirectangular panorama. Ordinary photos cannot be uploaded as 360 panoramas.`
        );
        error.statusCode = 400;
        throw error;
      }

      const sceneId = randomUUID();

      const title = sceneTitles.length
        ? sceneTitles[index].trim()
        : path.basename(file.originalname, path.extname(file.originalname))
            .replace(/[-_]+/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 80) || `Scene ${index + 1}`;

      const result = await uploadTourStreamToCloudinary(
        require("stream").Readable.from([panoramaBuffer]),
        {
          folder,
          public_id: sceneId,
          resource_type: "image",
          type: "authenticated",
          overwrite: false,
          unique_filename: false,
        }
      );

      uploadedAssets.push({
        publicId: result.public_id,
        resourceType: "image",
      });

      scenes.push({
        id: sceneId,
        title,
        image: {
          publicId: result.public_id,
          resourceType: "image",
          format: result.format,
        },
        width: metadata.width,
        height: metadata.height,
        initialView: {
          yaw: 0,
          pitch: 0,
          hfov: 115,
        },
        hotspots: [],
      });
    }

    return {
      folder,
      uploadedAssets,
      manifest: {
        type: "PANORAMA",
        version: 1,
        startSceneId: scenes[startSceneIndex].id,
        scenes,
      },
    };
  } catch (error) {
    if (uploadedAssets.length) {
      await destroyTourCloudinaryAssets(uploadedAssets);
    }

    throw error;
  }
}

// UPLOAD MARZIPANO VIRTUAL TOUR
// POST /api/properties/:id/virtual-tour/upload
// ======================================================

router.post(
  "/:id/virtual-tour/upload",
  requireUserAuth,

  (req, res, next) => {
    tourZipUpload.single("tourZip")(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.message || "Invalid tour ZIP upload.",
        });
      }

      next();
    });
  },

  async (req, res) => {
    let client;
    let newUploadedAssets = [];
    let transactionStarted = false;

    try {
      const userId = req.user?.id;
      const propertyId = req.params.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Please sign in.",
        });
      }


      if (!req.file?.buffer) {
        return res.status(400).json({
          success: false,
          message: "Please select a Marzipano ZIP file.",
        });
      }
      // Verify the actual ZIP signature; extension and MIME type are not proof.
      const zipSignature = req.file.buffer.subarray(0, 4);
      const validZipSignatures = [
        "504b0304",
        "504b0506",
        "504b0708",
      ];

      if (!validZipSignatures.includes(zipSignature.toString("hex"))) {
        return res.status(400).json({
          success: false,
          message: "The uploaded file is not a valid ZIP archive.",
        });
      }

      if (!TOUR_PIN_SECRET) {
        throw new Error("TOUR_PIN_SECRET is not configured.");
      }

      // First authorization check.
      client = await pool.connect();

      const propertyResult = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        LIMIT 1
        `,
        [propertyId]
      );

      if (!propertyResult.rowCount) {
        return res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      }

      const authorized = await canManageProperty(
        client,
        propertyResult.rows[0],
        userId
      );

      if (!authorized) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to upload a tour for this property.",
        });
      }

      // Release the database connection while Cloudinary processes the ZIP.
      client.release();
      client = null;

      const tourId = randomUUID();

      // Inspect ZIP and upload its files to authenticated Cloudinary storage.
      const uploaded = await uploadMarzipanoZip(
        req.file.buffer,
        propertyId,
        tourId
      );

      newUploadedAssets = uploaded.uploadedAssets;

      // Acquire a fresh connection before rechecking authorization.
      client = await pool.connect();

      // Recheck authorization while locking the property before saving.
      await client.query("BEGIN");
      transactionStarted = true;

      const lockedProperty = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        FOR UPDATE
        `,
        [propertyId]
      );

      if (!lockedProperty.rowCount) {
        throw new Error("Property no longer exists.");
      }

      const stillAuthorized = await canManageProperty(
        client,
        lockedProperty.rows[0],
        userId
      );

      if (!stillAuthorized) {
        const error = new Error(
          "You are no longer authorized to manage this property."
        );
        error.statusCode = 403;
        throw error;
      }

      const existingResult = await client.query(
        `
        SELECT *
        FROM public."PropertyVirtualTour"
        WHERE "propertyId" = $1
        FOR UPDATE
        `,
        [propertyId]
      );

      const existing = existingResult.rows[0] || null;

      const oldManifest = existing?.tourManifest
        ? (
          typeof existing.tourManifest === "string"
            ? JSON.parse(existing.tourManifest)
            : existing.tourManifest
        )
        : {};

      const oldAssets = collectTourCloudinaryAssets(oldManifest);

      await client.query(
        `
        INSERT INTO public."PropertyVirtualTour" (
          "id",
          "propertyId",
          "matterportUrl",
          "tourStorageKey",
          "tourManifest",
          "tourEntryFile",
          "isEnabled",
          "createdByUserId",
          "createdAt",
          "updatedAt"
        )
        VALUES (
          $1,
          $2,
          NULL,
          $3,
          $4::jsonb,
          $5,
          TRUE,
          $6,
          NOW(),
          NOW()
        )
        ON CONFLICT ("propertyId")
        DO UPDATE SET
          "matterportUrl" = NULL,
          "tourStorageKey" = EXCLUDED."tourStorageKey",
          "tourManifest" = EXCLUDED."tourManifest",
          "tourEntryFile" = EXCLUDED."tourEntryFile",
          "isEnabled" = TRUE,
          "updatedAt" = NOW()
        `,
        [
          existing?.id || randomUUID(),
          propertyId,
          uploaded.folder,
          JSON.stringify(uploaded.manifest),
          uploaded.entryFile,
          userId,
        ]
      );

      // Revoke old access after a tour replacement.
      await client.query(
        `
        UPDATE public."PropertyTourSession"
        SET "revokedAt" = NOW()
        WHERE "propertyId" = $1
          AND "revokedAt" IS NULL
        `,
        [propertyId]
      );

      await client.query(
        `
        UPDATE public."PropertyTourPin"
        SET "revokedAt" = NOW()
        WHERE "propertyId" = $1
          AND "redeemedAt" IS NULL
          AND "revokedAt" IS NULL
        `,
        [propertyId]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      // Delete the old Cloudinary files only after the DB commit.
      if (oldAssets.length) {
        await destroyTourCloudinaryAssets(oldAssets);
      }

      res.set({
        "Cache-Control": "private, no-store",
        Pragma: "no-cache",
      });

      return res.status(201).json({
        success: true,
        message: "Marzipano virtual tour uploaded successfully.",
        tour: {
          propertyId,
          isEnabled: true,
          entryFile: uploaded.entryFile,
          fileCount: uploaded.uploadedAssets.length,
        },
      });
    } catch (error) {
      if (client && transactionStarted) {
        await client.query("ROLLBACK").catch(() => { });
      }

      // Remove new files if the database operation failed.
      if (newUploadedAssets.length) {
        await destroyTourCloudinaryAssets(
          newUploadedAssets
        );
      }

      console.error("Marzipano tour upload error:", error);

      return res.status(error.statusCode || 500).json({
        success: false,
        message:
          error.statusCode === 403
            ? error.message
            : "Unable to upload the virtual tour.",
      });
    } finally {
      if (client) client.release();
    }
  }
);



 // ======================================================
 // NATIVE 360 PANORAMA UPLOAD
 // POST /api/properties/:id/virtual-tour/panoramas
 // ======================================================

router.post(
  "/:id/virtual-tour/panoramas",
  requireUserAuth,

  (req, res, next) => {
    panoramaUpload.array("panoramas", 10)(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.message || "Invalid panorama upload.",
        });
      }

      next();
    });
  },

  async (req, res) => {
    let client;
    let newUploadedAssets = [];
    let transactionStarted = false;
    let databaseCommitted = false;

    try {
      const userId = req.user?.id;
      const propertyId = req.params.id;
      const uploadMode = String(req.body?.uploadMode || "append").trim().toLowerCase();

      if (!["append", "replace"].includes(uploadMode)) {
        const error = new Error("Invalid upload mode. Choose append or replace.");
        error.statusCode = 400;
        throw error;
      }

      if (uploadMode === "replace" && req.body?.confirmReplace !== "true") {
        const error = new Error("Confirm that you want to replace the existing virtual tour.");
        error.statusCode = 400;
        throw error;
      }

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Authentication is required.",
        });
      }

      if (!Array.isArray(req.files) || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Select at least one 360 panorama image.",
        });
      }

      if (!TOUR_PIN_SECRET) {
        throw new Error("Virtual tour security is not configured.");
      }

      client = await pool.connect();

      const propertyResult = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        LIMIT 1
        `,
        [propertyId]
      );

      if (!propertyResult.rowCount) {
        return res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      }

      const authorized = await canManageProperty(
        client,
        propertyResult.rows[0],
        userId
      );

      if (!authorized) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to manage this property.",
        });
      }

      // Release the database connection while Cloudinary processes images.
      client.release();
      client = null;

      const tourId = randomUUID();

      const uploaded = await uploadNativePanoramas(
        req.files,
        propertyId,
        tourId,
        req.body?.sceneTitles,
        req.body?.startSceneIndex
      );

      newUploadedAssets = uploaded.uploadedAssets;

      // Acquire a fresh connection before starting the transaction.
      client = await pool.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      const lockedProperty = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        FOR UPDATE
        `,
        [propertyId]
      );

      if (!lockedProperty.rowCount) {
        throw new Error("Property no longer exists.");
      }

      const stillAuthorized = await canManageProperty(
        client,
        lockedProperty.rows[0],
        userId
      );

      if (!stillAuthorized) {
        const error = new Error(
          "You are no longer authorized to manage this property."
        );
        error.statusCode = 403;
        throw error;
      }

      const existingResult = await client.query(
        `
        SELECT *
        FROM public."PropertyVirtualTour"
        WHERE "propertyId" = $1
        FOR UPDATE
        `,
        [propertyId]
      );

      const existing = existingResult.rows[0] || null;

      const oldManifest = existing?.tourManifest
        ? (
          typeof existing.tourManifest === "string"
            ? JSON.parse(existing.tourManifest)
            : existing.tourManifest
        )
        : {};

      const oldScenes = Array.isArray(oldManifest.scenes)
        ? oldManifest.scenes
        : [];

      // Reuse only the deliberately cleared and disabled placeholder.
      const isClearedTourPlaceholder =
        existing &&
        existing.isEnabled === false &&
        !existing.matterportUrl &&
        !existing.tourStorageKey &&
        oldManifest &&
        typeof oldManifest === "object" &&
        !Array.isArray(oldManifest) &&
        Object.keys(oldManifest).length === 0 &&
        existing.tourEntryFile === "index.html";

      if (
        uploadMode === "append" &&
        existing &&
        !isClearedTourPlaceholder &&
        (oldManifest.type !== "PANORAMA" || oldScenes.length === 0)
      ) {
        const error = new Error(
          "This property already has a non-panorama or empty tour. Use confirmed replacement to create a panorama tour."
        );
        error.statusCode = 409;
        throw error;
      }

      const isReplacing = uploadMode === "replace";
      const isAppendingToExisting =
        uploadMode === "append" &&
        existing &&
        oldManifest.type === "PANORAMA" &&
        oldScenes.length > 0;

      const finalManifest = isAppendingToExisting
        ? {
            ...oldManifest,
            type: "PANORAMA",
            version: oldManifest.version || 1,
            startSceneId: oldScenes.some(
              (scene) => scene.id === oldManifest.startSceneId
            )
              ? oldManifest.startSceneId
              : oldScenes[0].id,
            scenes: [...oldScenes, ...uploaded.manifest.scenes],
          }
        : uploaded.manifest;

      const finalStorageKey = isAppendingToExisting
        ? existing.tourStorageKey || uploaded.folder
        : uploaded.folder;

      const finalMatterportUrl = isAppendingToExisting
        ? existing.matterportUrl || null
        : null;

      const finalEntryFile = isAppendingToExisting
        ? existing.tourEntryFile || "panorama"
        : "panorama";

      const finalIsEnabled = isAppendingToExisting
        ? existing.isEnabled === true
        : true;

      // Old assets are deleted only during an explicitly confirmed replacement.
      const oldAssets = isReplacing
        ? collectTourCloudinaryAssets(oldManifest)
        : [];

      await client.query(
        `
        INSERT INTO public."PropertyVirtualTour" (
          "id",
          "propertyId",
          "matterportUrl",
          "tourStorageKey",
          "tourManifest",
          "tourEntryFile",
          "isEnabled",
          "createdByUserId",
          "createdAt",
          "updatedAt"
        )
        VALUES (
          $1,
          $2,
          $3,
          $4,
          $5::jsonb,
          $6,
          $7,
          $8,
          NOW(),
          NOW()
        )
        ON CONFLICT ("propertyId")
        DO UPDATE SET
          "matterportUrl" = EXCLUDED."matterportUrl",
          "tourStorageKey" = EXCLUDED."tourStorageKey",
          "tourManifest" = EXCLUDED."tourManifest",
          "tourEntryFile" = EXCLUDED."tourEntryFile",
          "isEnabled" = EXCLUDED."isEnabled",
          "updatedAt" = NOW()
        `,
        [
          existing?.id || randomUUID(),
          propertyId,
          finalMatterportUrl,
          finalStorageKey,
          JSON.stringify(finalManifest),
          finalEntryFile,
          finalIsEnabled,
          userId,
        ]
      );

      if (isReplacing) {
        // Revoke visitor sessions only after explicit replacement.
        await client.query(
          `
          UPDATE public."PropertyTourSession"
          SET "revokedAt" = NOW()
          WHERE "propertyId" = $1
            AND "revokedAt" IS NULL
          `,
          [propertyId]
        );

        // Revoke unused PINs only after explicit replacement.
        await client.query(
          `
          UPDATE public."PropertyTourPin"
          SET "revokedAt" = NOW()
          WHERE "propertyId" = $1
            AND "redeemedAt" IS NULL
            AND "revokedAt" IS NULL
          `,
          [propertyId]
        );
      }

      await client.query("COMMIT");
      transactionStarted = false;
      databaseCommitted = true;

      // Delete old images only after the database replacement succeeds.
      if (oldAssets.length) {
        await destroyTourCloudinaryAssets(oldAssets);
      }

      res.set({
        "Cache-Control": "private, no-store",
        Pragma: "no-cache",
      });

      return res.status(201).json({
        success: true,
        message: "360 panorama virtual tour uploaded successfully.",
        tour: {
          propertyId,
          type: "PANORAMA",
          isEnabled: finalIsEnabled,
          sceneCount: finalManifest.scenes.length,
          uploadedSceneCount: uploaded.manifest.scenes.length,
          uploadMode,
          startSceneId: finalManifest.startSceneId,
        },
      });
    } catch (error) {
      if (client && transactionStarted) {
        await client.query("ROLLBACK").catch(() => {});
      }

      if (!databaseCommitted && newUploadedAssets.length) {
        await destroyTourCloudinaryAssets(newUploadedAssets);
      }

      console.error("Native panorama upload error:", error);

      return res.status(error.statusCode || 500).json({
        success: false,
        message:
          error.statusCode && error.statusCode < 500
            ? error.message
            : "Unable to upload the 360 panorama virtual tour.",
      });
    } finally {
      if (client) client.release();
    }
  }
);


// SAVE NATIVE PANORAMA SCENE NAVIGATION
router.put(
  "/:id/virtual-tour/navigation",
  requireUserAuth,
  async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
      const userId = req.user?.id;
      const propertyId = req.params.id;
      const submittedScenes = req.body?.scenes;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Authentication is required.",
        });
      }

      if (
        !Array.isArray(submittedScenes) ||
        submittedScenes.length < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Provide navigation settings for every panorama scene.",
        });
      }

      client = await pool.connect();
      await client.query("BEGIN");
      transactionStarted = true;

      const propertyResult = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        FOR UPDATE
        `,
        [propertyId]
      );

      if (!propertyResult.rowCount) {
        const error = new Error("Property not found.");
        error.statusCode = 404;
        throw error;
      }

      const authorized = await canManageProperty(
        client,
        propertyResult.rows[0],
        userId
      );

      if (!authorized) {
        const error = new Error(
          "You are not authorized to manage this property."
        );
        error.statusCode = 403;
        throw error;
      }

      const tourResult = await client.query(
        `
        SELECT *
        FROM public."PropertyVirtualTour"
        WHERE "propertyId" = $1
        FOR UPDATE
        `,
        [propertyId]
      );

      if (!tourResult.rowCount) {
        const error = new Error("Virtual tour not found.");
        error.statusCode = 404;
        throw error;
      }

      const tour = tourResult.rows[0];

      const manifest =
        typeof tour.tourManifest === "string"
          ? JSON.parse(tour.tourManifest)
          : tour.tourManifest;

      if (
        manifest?.type !== "PANORAMA" ||
        !Array.isArray(manifest.scenes) ||
        manifest.scenes.length < 1
      ) {
        const error = new Error(
          "Navigation editing is only available for native 360 panorama tours."
        );
        error.statusCode = 400;
        throw error;
      }

      if (submittedScenes.length !== manifest.scenes.length) {
        const error = new Error(
          "Navigation settings must include every scene in the tour."
        );
        error.statusCode = 400;
        throw error;
      }

      const sceneIds = new Set(
        manifest.scenes.map((scene) => scene.id)
      );

      const submittedOrder = req.body?.sceneOrder;
      const submittedStartSceneId = req.body?.startSceneId;

      if (
        !Array.isArray(submittedOrder) ||
        submittedOrder.length !== sceneIds.size ||
        new Set(submittedOrder).size !== sceneIds.size ||
        submittedOrder.some((id) => !sceneIds.has(id))
      ) {
        const error = new Error(
          "The walkthrough order must include every panorama scene exactly once."
        );
        error.statusCode = 400;
        throw error;
      }

      if (!sceneIds.has(submittedStartSceneId)) {
        const error = new Error("Choose a valid starting room for the walkthrough.");
        error.statusCode = 400;
        throw error;
      }

      const submittedIds = new Set();
      let totalHotspots = 0;

      const updatedScenes = manifest.scenes.map((scene) => {
        const submitted = submittedScenes.find(
          (item) => item?.sceneId === scene.id
        );

        if (!submitted || submittedIds.has(submitted.sceneId)) {
          const error = new Error(
            "Each panorama scene must appear exactly once."
          );
          error.statusCode = 400;
          throw error;
        }

        submittedIds.add(submitted.sceneId);

        if (
          !Array.isArray(submitted.hotspots) ||
          submitted.hotspots.length > 20
        ) {
          const error = new Error(
            "Each scene can have a maximum of 20 navigation arrows."
          );
          error.statusCode = 400;
          throw error;
        }

        totalHotspots += submitted.hotspots.length;

        if (totalHotspots > 200) {
          const error = new Error(
            "The tour cannot contain more than 200 navigation arrows."
          );
          error.statusCode = 400;
          throw error;
        }

        const existingNonSceneHotspots = Array.isArray(scene.hotspots)
          ? scene.hotspots.filter(
              (hotspot) => hotspot?.type !== "scene"
            )
          : [];

        const hotspots = submitted.hotspots.map((hotspot) => {
          const targetSceneId = hotspot?.targetSceneId;
          const yaw = Number(hotspot?.yaw);
          const pitch = Number(hotspot?.pitch);
          const text = typeof hotspot?.text === "string"
            ? hotspot.text.trim()
            : "";

          if (
            typeof targetSceneId !== "string" ||
            !sceneIds.has(targetSceneId) ||
            targetSceneId === scene.id
          ) {
            const error = new Error(
              "A navigation arrow has an invalid destination scene."
            );
            error.statusCode = 400;
            throw error;
          }

          if (
            !Number.isFinite(yaw) ||
            yaw < -180 ||
            yaw > 180 ||
            !Number.isFinite(pitch) ||
            pitch < -90 ||
            pitch > 90
          ) {
            const error = new Error(
              "Navigation arrow positions must have valid yaw and pitch values."
            );
            error.statusCode = 400;
            throw error;
          }

          if (!text || text.length > 80) {
            const error = new Error(
              "Every navigation arrow needs a label of 1 to 80 characters."
            );
            error.statusCode = 400;
            throw error;
          }

          return {
            id: randomUUID(),
            type: "scene",
            targetSceneId,
            text,
            yaw,
            pitch,
          };
        });

        return {
          ...scene,
          hotspots: [
            ...existingNonSceneHotspots,
            ...hotspots,
          ],
        };
      });

      if (submittedIds.size !== manifest.scenes.length) {
        const error = new Error(
          "Navigation settings contain missing or duplicate scenes."
        );
        error.statusCode = 400;
        throw error;
      }

      const updatedManifest = {
        ...manifest,
        startSceneId: submittedStartSceneId,
        sceneOrder: submittedOrder,
        scenes: updatedScenes,
      };

      await client.query(
        `
        UPDATE public."PropertyVirtualTour"
        SET
          "tourManifest" = $2::jsonb,
          "updatedAt" = NOW()
        WHERE "propertyId" = $1
        `,
        [propertyId, JSON.stringify(updatedManifest)]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      res.set({
        "Cache-Control": "private, no-store",
        Pragma: "no-cache",
      });

      return res.json({
        success: true,
        message: "360 panorama navigation saved successfully.",
        tour: {
          propertyId,
          sceneCount: updatedScenes.length,
          navigationCount: totalHotspots,
          startSceneId: updatedManifest.startSceneId,
        },
      });
    } catch (error) {
      if (client && transactionStarted) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("Panorama navigation save error:", error);

      return res.status(error.statusCode || 500).json({
        success: false,
        message:
          error.statusCode && error.statusCode < 500
            ? error.message
            : "Unable to save panorama navigation.",
      });
    } finally {
      if (client) client.release();
    }
  }
);
// Upload the original image as a private Cloudinary asset.
// Upload the original image as an authenticated Cloudinary asset.
async function uploadPrivateImage(file) {
  return uploadBufferToCloudinary(file.buffer, "image", {
    type: "authenticated",
  });
}

// Upload a separate public image with the watermark permanently embedded.
async function uploadPublicWatermarkedImage(file) {
  const watermarkedBuffer = await createWatermarkedImage(file.buffer);

  return uploadBufferToCloudinary(watermarkedBuffer, "image", {
    type: "upload",
    format: "jpg",
  });
}

// Delete both the public watermarked image and private original.
async function deleteCloudinaryImages(images = []) {
  const deletions = images.flatMap((image) => {
    const tasks = [];

    if (image.publicId) {
      tasks.push(
        cloudinary.uploader.destroy(image.publicId, {
          resource_type: "image",
          type: "upload",
        })
      );
    }

    if (image.privatePublicId) {
      tasks.push(
        cloudinary.uploader.destroy(image.privatePublicId, {
          resource_type: "image",
          type: "authenticated",
        })
      );
    }

    return tasks;
  });

  const results = await Promise.allSettled(deletions);

  results.forEach((result) => {
    if (result.status === "rejected") {
      console.error(
        "Cloudinary image cleanup failed:",
        result.reason
      );
    }
  });
}


async function deleteCloudinaryVideo(video) {
  const deletions = [];

  // Delete the public watermarked video.
  if (video?.publicId) {
    deletions.push(
      cloudinary.uploader.destroy(video.publicId, {
        resource_type: "video",
        type: "upload",
      })
    );
  }

  // Delete the authenticated original video.
  if (video?.privatePublicId) {
    deletions.push(
      cloudinary.uploader.destroy(video.privatePublicId, {
        resource_type: "video",
        type: "authenticated",
      })
    );
  }

  const results = await Promise.allSettled(deletions);

  results.forEach((result) => {
    if (result.status === "rejected") {
      console.error(
        "Cloudinary video cleanup failed:",
        result.reason
      );
    }
  });
}
// ======================================================
// NATURAL PROPERTY SEARCH
// ======================================================

const parseNaturalPropertySearch = (query) => {
  const result = {
    listingType: null,
    propertyType: null,
    bedrooms: null,
    minPrice: null,
    maxPrice: null,
    location: null,
    remainingQuery: query.trim(),
  };

  let text = query.toLowerCase().trim();

  // LISTING TYPE
  if (/\b(for rent|to rent|rent|rental|renting)\b/.test(text)) {
    result.listingType = "RENT";
    text = text.replace(/\b(for rent|to rent|rent|rental|renting)\b/g, " ");
  } else if (/\b(for sale|to buy|buy|purchase|sale|selling)\b/.test(text)) {
    result.listingType = "SALE";
    text = text.replace(/\b(for sale|to buy|buy|purchase|sale|selling)\b/g, " ");
  } else if (/\b(short let|shortlet|short stay|holiday let)\b/.test(text)) {
    result.listingType = "SHORT_LET";
    text = text.replace(/\b(short let|shortlet|short stay|holiday let)\b/g, " ");
  }

  // PROPERTY TYPE
  const propertyTypes = [
    { pattern: /\b(apartment|apartments|flat|flats)\b/, value: "APARTMENT" },
    { pattern: /\b(duplex|duplexes)\b/, value: "DUPLEX" },
    { pattern: /\b(house|houses|home|homes|bungalow)\b/, value: "HOUSE" },
    { pattern: /\b(land|plot|plots)\b/, value: "LAND" },
    {
      pattern: /\b(commercial property|commercial properties|commercial)\b/,
      value: "COMMERCIAL",
    },
    { pattern: /\b(office|offices)\b/, value: "OFFICE" },
  ];

  for (const item of propertyTypes) {
    if (item.pattern.test(text)) {
      result.propertyType = item.value;
      text = text.replace(item.pattern, " ");
      break;
    }
  }

  // BEDROOMS
  const bedroomMatch = text.match(
    /\b(\d+)\s*(?:bed|beds|bedroom|bedrooms|br)\b/
  );

  if (bedroomMatch) {
    result.bedrooms = Number(bedroomMatch[1]);
    text = text.replace(bedroomMatch[0], " ");
  }

  // PRICE
  const pricePattern =
    /\b(under|below|less than|maximum|max|up to|above|over|more than|minimum|min|at least)\s*(?:ngn|n)?\s*([\d,.]+)\s*(billion|bn|b|million|m|thousand|k)?\b/i;

  const priceMultipliers = {
    billion: 1_000_000_000,
    bn: 1_000_000_000,
    b: 1_000_000_000,
    million: 1_000_000,
    m: 1_000_000,
    thousand: 1_000,
    k: 1_000,
  };

  const priceMatch = text.match(pricePattern);

  if (priceMatch) {
    const operator = priceMatch[1].toLowerCase();
    const amount = Number(priceMatch[2].replace(/,/g, ""));
    const unit = (priceMatch[3] || "").toLowerCase();
    const price = amount * (priceMultipliers[unit] || 1);

    if (Number.isFinite(price) && price >= 0) {
      if (/^(under|below|less than|maximum|max|up to)$/.test(operator)) {
        result.maxPrice = price;
      } else {
        result.minPrice = price;
      }

      text = text.replace(priceMatch[0], " ");
    }
  } else {
    // A standalone amount means the user's maximum budget.
    // Ignore small numbers to avoid interpreting street numbers as prices.
    const standalonePricePattern =
      /(?:\b(?:ngn|n)\s*)?(\d[\d,]*(?:\.\d+)?)\s*(billion|bn|b|million|m|thousand|k)?\b/i;

    const standaloneMatch = text.match(standalonePricePattern);

    if (standaloneMatch) {
      const amount = Number(standaloneMatch[1].replace(/,/g, ""));
      const unit = (standaloneMatch[2] || "").toLowerCase();
      const price = amount * (priceMultipliers[unit] || 1);

      if (
        Number.isFinite(price) &&
        price > 0 &&
        (unit !== "" || price >= 10000)
      ) {
        result.maxPrice = price;
        text = text.replace(standaloneMatch[0], " ");
      }
    }
  }

  text = text.replace(/\u20a6/g, " ");
  // REMAINING LOCATION / SEARCH TEXT
  text = text
    .replace(/\b(in|at|around|near|within|located|location|property|properties)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  result.location = text || null;
  result.remainingQuery = text || null;

  return result;
};

// ======================================================
// GET /api/properties
// FETCH PUBLISHED PROPERTIES
// ======================================================

router.get("/locations", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT DISTINCT
        locations."country",
        locations."state",
        locations."city"
      FROM (
        SELECT
          p."country",
          p."state",
          p."city"
        FROM public."Property" p
        WHERE p."status" = 'PUBLISHED'::"PropertyStatus"
          AND p."availabilityStatus" = 'AVAILABLE'::"PropertyAvailabilityStatus"

        UNION

        SELECT
          COALESCE(NULLIF(BTRIM(r."country"), ''), p."country") AS "country",
          COALESCE(NULLIF(BTRIM(r."state"), ''), p."state") AS "state",
          COALESCE(NULLIF(BTRIM(r."city"), ''), p."city") AS "city"
        FROM public."AgentPropertyRepost" r
        INNER JOIN public."Property" p
          ON p."id" = r."propertyId"
          AND p."availabilityStatus" = 'AVAILABLE'::"PropertyAvailabilityStatus"
        WHERE r."status" = 'APPROVED'::"AgentPropertyRepostStatus"
          AND r."publishedAt" IS NOT NULL
      ) locations
      WHERE NULLIF(BTRIM(locations."state"), '') IS NOT NULL
      ORDER BY locations."state" ASC, locations."city" ASC
    `);

    const statesMap = new Map();

    for (const row of result.rows) {
      const state = typeof row.state === "string" ? row.state.trim() : "";
      const city = typeof row.city === "string" ? row.city.trim() : "";

      if (!state) continue;

      const stateKey = state.toLocaleLowerCase();

      if (!statesMap.has(stateKey)) {
        statesMap.set(stateKey, {
          name: state,
          cities: new Map(),
        });
      }

      if (city) {
        const stateEntry = statesMap.get(stateKey);
        const cityKey = city.toLocaleLowerCase();

        if (!stateEntry.cities.has(cityKey)) {
          stateEntry.cities.set(cityKey, city);
        }
      }
    }

    const states = Array.from(statesMap.values())
      .map(({ name, cities }) => ({
        name,
        cities: Array.from(cities.values()).sort((a, b) => a.localeCompare(b)),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return res.json({
      success: true,
      states,
      totalStates: states.length,
      totalCities: states.reduce((total, state) => total + state.cities.length, 0),
    });
  } catch (error) {
    console.error("Public property locations error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load available property locations.",
    });
  }
});




router.get("/", async (req, res) => {
  try {
    const {
      state,
      city,
      lga,
      area,
      listingType,
      propertyType,
      type,
      minPrice,
      maxPrice,
      location,
      bedrooms,
      featured,
      q,
      page = "1",
      limit = "12",
    } = req.query;

    const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
    const pageSize = Math.min(
      50,
      Math.max(1, Number.parseInt(limit, 10) || 12)
    );
    const offset = (pageNumber - 1) * pageSize;

    const conditions = [
      `p."status" = 'PUBLISHED'::"PropertyStatus"`,
      `p."availabilityStatus" = 'AVAILABLE'::"PropertyAvailabilityStatus"`,
    ];

    const values = [];

    const addFilter = (sql, value) => {
      values.push(value);
      conditions.push(sql.replace("?", `$${values.length}`));
    };

    const naturalSearch =
      typeof q === "string" && q.trim()
        ? parseNaturalPropertySearch(q)
        : null;

    // LOCATION FILTERS
    if (typeof state === "string" && state.trim()) {
      addFilter(`p."state" ILIKE ?`, `%${state.trim()}%`);
    }

    if (typeof city === "string" && city.trim()) {
      addFilter(`p."city" ILIKE ?`, `%${city.trim()}%`);
    }

    if (typeof lga === "string" && lga.trim()) {
      addFilter(`p."address" ILIKE ?`, `%${lga.trim()}%`);
    }

    if (typeof area === "string" && area.trim()) {
      addFilter(`p."address" ILIKE ?`, `%${area.trim()}%`);
    }

    // EXPLICIT LOCATION FILTER
    if (typeof location === "string" && location.trim()) {
      const searchLocation = `%${location.trim()}%`;

      values.push(
        searchLocation,
        searchLocation,
        searchLocation,
        searchLocation
      );

      const locationParams = values.length - 3;

      conditions.push(`(
        p."city" ILIKE $${locationParams}
        OR p."state" ILIKE $${locationParams + 1}
        OR p."address" ILIKE $${locationParams + 2}
        OR p."country" ILIKE $${locationParams + 3}
      )`);
    } else if (
      naturalSearch?.location &&
      !city &&
      !state &&
      !lga &&
      !area
    ) {
      const searchLocation = `%${naturalSearch.location}%`;

      values.push(
        searchLocation,
        searchLocation,
        searchLocation,
        searchLocation
      );

      const locationParams = values.length - 3;

      conditions.push(`(
        p."city" ILIKE $${locationParams}
        OR p."state" ILIKE $${locationParams + 1}
        OR p."address" ILIKE $${locationParams + 2}
        OR p."country" ILIKE $${locationParams + 3}
      )`);
    }

    // LISTING TYPE
    const requestedListingType = listingType || naturalSearch?.listingType;

    if (requestedListingType) {
      const dbType =
        listingTypeMap[normalizeListingType(requestedListingType)];

      if (!dbType) {
        return res.status(400).json({
          success: false,
          message: "Invalid listing type.",
        });
      }

      addFilter(`p."listingType" = ?::"ListingType"`, dbType);
    }

    // PROPERTY TYPE
    const requestedPropertyType =
      propertyType || type || naturalSearch?.propertyType;

    if (requestedPropertyType) {
      const dbType =
        propertyTypeAliases[normalizePropertyType(requestedPropertyType)];

      if (!dbType) {
        return res.status(400).json({
          success: false,
          message: "Invalid property type.",
        });
      }

      addFilter(`p."type" = ?::"PropertyType"`, dbType);
    }

    // MINIMUM PRICE
    const requestedMinPrice =
      minPrice !== undefined && minPrice !== ""
        ? minPrice
        : naturalSearch?.minPrice;

    if (requestedMinPrice !== null && requestedMinPrice !== undefined) {
      const amount = Number(requestedMinPrice);

      if (!Number.isFinite(amount) || amount < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid minimum price.",
        });
      }

      addFilter(`p."price" >= ?`, amount);
    }

    // MAXIMUM PRICE
    const requestedMaxPrice =
      maxPrice !== undefined && maxPrice !== ""
        ? maxPrice
        : naturalSearch?.maxPrice;

    if (requestedMaxPrice !== null && requestedMaxPrice !== undefined) {
      const amount = Number(requestedMaxPrice);

      if (!Number.isFinite(amount) || amount < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid maximum price.",
        });
      }

      addFilter(`p."price" <= ?`, amount);
    }

    // PRICE VALIDATION
    if (
      requestedMinPrice !== null &&
      requestedMinPrice !== undefined &&
      requestedMaxPrice !== null &&
      requestedMaxPrice !== undefined &&
      Number(requestedMinPrice) > Number(requestedMaxPrice)
    ) {
      return res.status(400).json({
        success: false,
        message: "Minimum price cannot exceed maximum price.",
      });
    }

    // BEDROOMS
    const requestedBedrooms =
      bedrooms !== undefined && bedrooms !== ""
        ? bedrooms
        : naturalSearch?.bedrooms;

    if (
      requestedBedrooms !== null &&
      requestedBedrooms !== undefined &&
      requestedBedrooms !== ""
    ) {
      const count = Number(requestedBedrooms);

      if (!Number.isInteger(count) || count < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid bedroom count.",
        });
      }

      addFilter(`p."bedrooms" >= ?`, count);
    }

    // FEATURED
    if (featured === "true" || featured === "false") {
      addFilter(`p."featured" = ?`, featured === "true");
    }

    if (req.query.verified === "true") {
      conditions.push(`p."verified" = true`);
    }

    // REMAINING TEXT SEARCH
    if (typeof q === "string" && q.trim()) {
      const searchText = naturalSearch?.remainingQuery || "";

      if (searchText) {
        values.push(`%${searchText}%`);
        const searchParam = `$${values.length}`;

        conditions.push(`(
          p."title" ILIKE ${searchParam}
          OR p."description" ILIKE ${searchParam}
          OR p."city" ILIKE ${searchParam}
          OR p."state" ILIKE ${searchParam}
          OR p."address" ILIKE ${searchParam}
        )`);
      }
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    // COUNT
    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM public."Property" p
       ${whereClause}`,
      values
    );

    const total = countResult.rows[0].total;

    // FETCH PROPERTIES
    const listingValues = [...values, pageSize, offset];

    const result = await pool.query(
      `SELECT
         p."id",
         p."title",
         p."slug",
         p."description",
         p."type" AS "propertyType",
         p."listingType",
         p."status",
         p."price",
         p."currency",
         p."pricePeriod",
         p."priceNegotiable",
         p."isQuickSale",
         p."address",
         p."city",
         p."state",
         p."country",
         p."bedrooms",
         p."bathrooms",
         p."toilets",
         p."parkingSpaces",
         p."area" AS "size",
         p."areaUnit",
         p."furnished",
         p."yearBuilt",
         p."propertyCondition",
         p."amenities",
         p."featured",
         p."verified",
         p."verifiedAt",
         p."isNewHome",
         p."createdAt",
         p."publishedAt",

         (
           SELECT json_build_object(
             'id', c.id,
             'name', c.name,
             'slug', c.slug,
             'logoUrl',
               CASE
                 WHEN c."logoPath" IS NOT NULL
                 THEN '/api/companies/public/' || c.slug || '/logo'
                 ELSE NULL
               END
           )
           FROM public."CompanyPropertyAuthorization" a
           INNER JOIN public."Company" c ON c.id = a."companyId"
           WHERE a."propertyId" = p.id
             AND c.status = 'APPROVED'
             AND a.status = 'ACTIVE'
             AND a."authorizedAt" IS NOT NULL
             AND a."startsAt" IS NOT NULL
             AND a."startsAt" <= NOW()
             AND a."endsAt" IS NOT NULL
             AND a."endsAt" > NOW()
             AND a."revokedAt" IS NULL
             AND a."removedAt" IS NULL
             AND p."status" = 'PUBLISHED'::"PropertyStatus"
             AND p."availabilityStatus" = 'AVAILABLE'::"PropertyAvailabilityStatus"
             AND (
               (
                 a.source = 'DIRECT_OWNER'
                 AND a."representationAgreementId" IS NULL
                 AND a."authorizedByUserId" = p."ownerId"
               )
               OR
               (
                 a.source = 'AGENT_REPRESENTATION'
                 AND EXISTS (
                   SELECT 1
                   FROM public."RepresentationAgreement" ra
                   INNER JOIN public."AgentProfile" ap
                     ON ap.id = ra."agentProfileId"
                   INNER JOIN public."CompanyMember" cm
                     ON cm."companyId" = a."companyId"
                    AND cm."userId" = a."requestedByUserId"
                    AND cm.role = 'OWNER'
                   WHERE ra.id = a."representationAgreementId"
                     AND ra."propertyId" = p.id
                     AND ap.id = p."agentProfileId"
                     AND ap."userId" = a."requestedByUserId"
                     AND ap."isVerified" = TRUE
                     AND ap."verificationStatus" = 'VERIFIED'
                     AND ra.status = 'ACTIVE'
                     AND ra."revokedAt" IS NULL
                     AND ra."activatedAt" IS NOT NULL
                     AND ra."startsAt" IS NOT NULL
                     AND ra."startsAt" <= NOW()
                     AND ra."endsAt" IS NOT NULL
                     AND ra."endsAt" > NOW()
                     AND ra."ownerAcceptedVersion" = ra."termsVersion"
                     AND ra."agentAcceptedVersion" = ra."termsVersion"
                 )
               )
             )
           ORDER BY a."authorizedAt" DESC, a."createdAt" DESC
           LIMIT 1
         ) AS "authorizedCompany",

         COALESCE(
           (
             SELECT json_agg(
               json_build_object(
                 'id', pi."id",
                 'url', pi."url",
                 'publicId', pi."publicId",
                 'altText', pi."altText",
                 'position', pi."position"
               )
               ORDER BY pi."position" ASC
             )
             FROM public."PropertyImage" pi
             WHERE pi."propertyId" = p."id"
           ),
           '[]'::json
         ) AS "images"

       FROM public."Property" p
       ${whereClause}

       ORDER BY
         p."publishedAt" DESC NULLS LAST,
         p."createdAt" DESC

       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      listingValues
    );

    const properties = result.rows.map((property) => ({
      ...property,
      images: (property.images || []).map((image) => ({
        id: image.id,
        altText: image.altText,
        position: image.position,
        url: image.publicId
          ? getWatermarkedUrl(image.publicId, "image")
          : image.url,
      })),
    }));

    return res.status(200).json({
      success: true,
      properties,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
        hasNextPage: offset + result.rows.length < total,
      },
    });
  } catch (error) {
    console.error("Fetch properties error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch properties. Please try again.",
    });
  }
});

// ======================================================
// POST /api/properties
// CREATE A PROPERTY LISTING
// ======================================================

router.get("/my-properties", requireUserAuth, async (req, res) => {
  let myPropertiesSql = "";

  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to view your properties.",
      });
    }

    // Pagination
    const pageNumber = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const pageSize = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 12)
    );

    const offset = (pageNumber - 1) * pageSize;

    // Validate status filter
    const allowedStatuses = [
      "DRAFT",
      "PUBLISHED",
      "REJECTED",
      "ARCHIVED",
    ];

    const status =
      typeof req.query.status === "string"
        ? req.query.status.trim().toUpperCase()
        : null;

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid property status filter.",
      });
    }

    // Search term
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    // Build parameterized filters

    const values = [userId];

    // Owners can access their own properties.
    // Agents can also access properties covered by an active,
    // unrevoked, unexpired representation agreement.
    const accessCondition = `
      (
        p."ownerId" = $1

        OR EXISTS (
          SELECT 1
          FROM public."RepresentationAgreement" ra
          INNER JOIN public."AgentProfile" ap
            ON ap."id" = ra."agentProfileId"
          WHERE ra."propertyId" = p."id"
            AND ap."userId" = $1
            AND ap."id" = p."agentProfileId"
            AND ra."status" = 'ACTIVE'
            AND ra."revokedAt" IS NULL
            AND ra."endsAt" IS NOT NULL
            AND ra."endsAt" > NOW()
        )
      )
    `;

    const conditions = [accessCondition];


    if (status) {
      values.push(status);
      conditions.push(
        `p."status"::text = $${values.length}`
      );
    }

    if (search) {
      values.push(`%${search}%`);
      const searchPlaceholder = `$${values.length}`;

      conditions.push(`(
        p."title" ILIKE ${searchPlaceholder}
        OR p."address" ILIKE ${searchPlaceholder}
        OR p."city" ILIKE ${searchPlaceholder}
        OR p."state" ILIKE ${searchPlaceholder}
        OR p."country" ILIKE ${searchPlaceholder}
      )`);
    }

    const whereClause = conditions.join(" AND ");

    // Total matching properties for current search and status filter
    const countResult = await pool.query(
      `
      SELECT COUNT(*)::int AS total
      FROM public."Property" p
      WHERE ${whereClause}
      `,
      values
    );

    const total = countResult.rows[0]?.total || 0;

    // Overall status totals for this owner.
    // These are independent of the selected status and search.
    const statsResult = await pool.query(
      `
      SELECT
        COUNT(*)::int AS "all",
        COUNT(*) FILTER (
          WHERE p."status"::text = 'PUBLISHED'
        )::int AS "PUBLISHED",
        COUNT(*) FILTER (
          WHERE p."status"::text = 'DRAFT'
        )::int AS "DRAFT",
        COUNT(*) FILTER (
          WHERE p."status"::text = 'REJECTED'
        )::int AS "REJECTED",
        COUNT(*) FILTER (
          WHERE p."status"::text = 'ARCHIVED'
        )::int AS "ARCHIVED"
      FROM public."Property" p
WHERE ${accessCondition}
      `,
      [userId]
    );

    const stats = statsResult.rows[0] || {
      all: 0,
      PUBLISHED: 0,
      DRAFT: 0,
      REJECTED: 0,
      ARCHIVED: 0,
    };

    // Property list query
    myPropertiesSql = `
      SELECT
        p."id",
        p."title",
        p."slug",
        p."description",
        p."type" AS "propertyType",
        p."listingType",
        p."status",
        p."rejectionReason",
        p."rejectedAt",
        p."price",
        p."currency",
        p."pricePeriod",
        p."priceNegotiable",
        p."isQuickSale",
        p."address",
        p."city",
        p."state",
        p."country",
        p."bedrooms",
        p."bathrooms",
        p."toilets",
        p."parkingSpaces",
        p."area" AS "size",
        p."areaUnit",
        p."furnished",
        p."yearBuilt",
        p."propertyCondition",
        p."amenities",
        p."featured",
        p."verified",
        p."verifiedAt",
        p."isNewHome",
        p."agentProfileId",
        p."createdAt",
        p."updatedAt",
        p."publishedAt",
        EXISTS (
  SELECT 1
  FROM public."PropertyVirtualTour" pvt
  WHERE pvt."propertyId" = p."id"
    AND pvt."isEnabled" = TRUE
) AS "hasVirtualTour",

        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', pi."id",
                'url', pi."url",
                'publicId', pi."publicId",
                'altText', pi."altText",
                'position', pi."position"
              )
              ORDER BY pi."position" ASC, pi."createdAt" ASC
            )
            FROM public."PropertyImage" AS pi
            WHERE pi."propertyId" = p."id"
          ),
          '[]'::json
        ) AS "images",

        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', pv."id",
                'url', pv."url",
                'publicId', pv."publicId",
                'position', pv."position"
              )
              ORDER BY pv."position" ASC, pv."createdAt" ASC
            )
            FROM public."PropertyVideo" AS pv
            WHERE pv."propertyId" = p."id"
          ),
          '[]'::json
        ) AS "videos"

      FROM public."Property" p

      WHERE ${whereClause}

      ORDER BY p."createdAt" DESC

      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `;

    const result = await pool.query(
      myPropertiesSql,
      [...values, pageSize, offset]
    );

    // Preserve your existing media watermarking
    const properties = result.rows.map((property) => ({
      ...property,

      images: (property.images || []).map((image) => ({
        id: image.id,
        altText: image.altText,
        position: image.position,
        url: image.publicId
          ? getWatermarkedUrl(image.publicId, "image")
          : image.url,
      })),

      videos: (property.videos || []).map((video) => ({
        id: video.id,
        position: video.position,
        url: video.publicId
          ? getWatermarkedUrl(video.publicId, "video")
          : video.url,
      })),
    }));

    return res.status(200).json({
      success: true,
      message: "Your properties were retrieved successfully.",
      properties,

      // Overall totals for the logged-in owner
      stats: {
        all: Number(stats.all),
        PUBLISHED: Number(stats.PUBLISHED),
        DRAFT: Number(stats.DRAFT),
        REJECTED: Number(stats.REJECTED),
        ARCHIVED: Number(stats.ARCHIVED),
      },

      pagination: {
        page: pageNumber,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
        hasNextPage: offset + properties.length < total,
        hasPreviousPage: pageNumber > 1,
      },
    });
  } catch (error) {
    if (error.position && myPropertiesSql) {
      const position = Number(error.position);

      console.error(
        "SQL around error:",
        myPropertiesSql.slice(
          Math.max(0, position - 100),
          position + 100
        )
      );
    }

    console.error("Fetch my properties error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your properties. Please try again.",
    });
  }
});




router.post(
  "/ai-assist",
  requireUserAuth,
  aiAssistUpload.array("images", 4),
  async (req, res) => {
    try {
      let details;

      try {
        details = JSON.parse(req.body.details || "{}");
      } catch {
        return res.status(400).json({
          message: "Invalid property details supplied.",
        });
      }

      if (!details || typeof details !== "object" || Array.isArray(details)) {
        return res.status(400).json({
          message: "Property details must be an object.",
        });
      }

      const allowedFields = [
        "listingType", "title", "propertyType", "description",
        "price", "pricePeriod", "bedrooms", "bathrooms",
        "toilets", "parkingSpaces", "propertySize", "yearBuilt",
        "propertyCondition",
        "state", "city", "area", "postalCode", "address", "amenities",
      ];

      const safeDetails = {};

      for (const field of allowedFields) {
        if (details[field] !== undefined) {
          safeDetails[field] = details[field];
        }
      }

      const clean = (value) =>
        String(value ?? "").trim().slice(0, 500);

      const title = clean(safeDetails.title);
      const propertyType = clean(safeDetails.propertyType);
      const listingType = clean(safeDetails.listingType);
      const city = clean(safeDetails.city);
      const area = clean(safeDetails.area);
      const state = clean(safeDetails.state);
      const address = clean(safeDetails.address);
      const description = clean(safeDetails.description);

      if (!title && !propertyType) {
        return res.status(400).json({
          message: "Enter a property title or property type before requesting assistance.",
        });
      }

      const location = [area, city, state].filter(Boolean).join(", ");

      const specifications = [];

      if (safeDetails.bedrooms !== undefined && safeDetails.bedrooms !== "") {
        specifications.push(`${safeDetails.bedrooms} bedrooms`);
      }

      if (safeDetails.bathrooms !== undefined && safeDetails.bathrooms !== "") {
        specifications.push(`${safeDetails.bathrooms} bathrooms`);
      }

      if (safeDetails.toilets !== undefined && safeDetails.toilets !== "") {
        specifications.push(`${safeDetails.toilets} toilets`);
      }

      if (safeDetails.parkingSpaces !== undefined && safeDetails.parkingSpaces !== "") {
        specifications.push(`${safeDetails.parkingSpaces} parking spaces`);
      }

      if (safeDetails.propertySize) {
        specifications.push(`Property size: ${clean(safeDetails.propertySize)}`);
      }

      if (safeDetails.yearBuilt) {
        specifications.push(`Year built: ${clean(safeDetails.yearBuilt)}`);
      }

      const price = clean(safeDetails.price);
      const pricePeriod = clean(safeDetails.pricePeriod);

      const suggestedTitle =
        title ||
        [propertyType, location].filter(Boolean).join(" in ") ||
        "Property listing";

      const descriptionParts = [];

      descriptionParts.push(
        `${suggestedTitle} is available${listingType ? ` for ${listingType.toLowerCase()}` : ""}.`
      );

      if (location) {
        descriptionParts.push(`Location: ${location}.`);
      }

      if (address) {
        descriptionParts.push(`Address: ${address}.`);
      }

      if (specifications.length) {
        descriptionParts.push(
          `Property details include ${specifications.join(", ")}.`
        );
      }

      if (price) {
        descriptionParts.push(
          `Asking price: ${price}${pricePeriod ? ` (${pricePeriod})` : ""}.`
        );
      }

      if (description) {
        descriptionParts.push(`Additional information supplied: ${description}`);
      }

      descriptionParts.push(
        "Interested buyers or tenants are encouraged to contact the listing representative for further details and verification."
      );

      const missingInformation = [];

      if (!location) {
        missingInformation.push("Provide the property's city, area and state.");
      }

      if (!address) {
        missingInformation.push("Confirm the full property address.");
      }

      if (!price) {
        missingInformation.push("Provide the asking price.");
      }

      if (!safeDetails.bedrooms && !safeDetails.bathrooms &&
        !/land|plot/i.test(propertyType)) {
        missingInformation.push("Confirm the number of bedrooms and bathrooms, where applicable.");
      }

      if (!description) {
        missingInformation.push("Add more details about the property's condition, layout and features.");
      }

      missingInformation.push(
        "Verify ownership and available title documentation before publication."
      );

      missingInformation.push(
        "Confirm that all advertised facilities and amenities are actually available."
      );

      const suggestedAmenities = Array.isArray(safeDetails.amenities)
        ? safeDetails.amenities
          .filter((item) => typeof item === "string")
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 30)
        : [];

      const consistencyChecks = [];

      for (const field of ["bedrooms", "bathrooms", "toilets", "parkingSpaces"]) {
        const value = safeDetails[field];

        if (value !== undefined && value !== "") {
          const number = Number(value);

          if (!Number.isFinite(number) || number < 0) {
            consistencyChecks.push(
              `Please verify the supplied ${field} value.`
            );
          }
        }
      }

      if (safeDetails.yearBuilt) {
        const year = Number(safeDetails.yearBuilt);

        if (!Number.isInteger(year) || year < 1800 || year > new Date().getFullYear() + 2) {
          consistencyChecks.push("Please verify the property's year built.");
        }
      }

      if (!safeDetails.city || !safeDetails.state) {
        consistencyChecks.push(
          "The property location is incomplete. Verify the city and state."
        );
      }

      if ((req.files || []).length > 0) {
        consistencyChecks.push(
          "Photos were received, but this free assistant does not visually analyse images. Please verify that every photo represents this property."
        );
      }

      return res.json({
        message: "Property assistance suggestions generated successfully.",
        suggestions: {
          suggestedTitle,
          description: descriptionParts.join(" "),
          visibleFeatures: [],
          suggestedAmenities,
          missingInformation,
          consistencyChecks,
        },
      });
    } catch (error) {
      console.error("Property listing assistance error:", error.message);

      return res.status(500).json({
        message: "Unable to generate listing suggestions at this time.",
      });
    }
  }
);
router.post(
  "/",
  requireUserAuth,
  handlePropertyMediaUpload,
  async (req, res) => {
    let client;
    let transactionStarted = false;

    const uploadedImages = [];
    let uploadedVideo = null;
    let representationRequestId = null;

    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Please sign in before creating a listing.",
        });
      }

      const {
        listingType,
        title,
        propertyType,
        description,
        price,
        pricePeriod,
        bedrooms,
        bathrooms,
        toilets,
        parkingSpaces,
        propertySize,
        priceNegotiable,
        isQuickSale,
        areaUnit,
        yearBuilt,
        propertyCondition,
        furnished,
        state,
        city,
        address,
        amenities,

        // NEW: Owner representation details
        ownerEmail,
        ownerPhone,
        proposedCommission,
        representationMessage,
      } = req.body;

      // ==================================================
      // REQUIRED FIELD VALIDATION
      // ==================================================

      if (
        !title?.trim() ||
        !propertyType ||
        !description?.trim() ||
        price === undefined ||
        price === "" ||
        !propertyCondition?.trim() ||
        !state?.trim() ||
        !city?.trim() ||
        !address?.trim()
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Please provide the title, property type, description, price, property condition, state, city, and address.",
        });
      }

      // ==================================================
      // PRICE
      // ==================================================

      const numericPrice = Number(String(price).replace(/,/g, ""));

      if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid price greater than zero.",
        });
      }

      // ==================================================
      // ENUMS
      // ==================================================

      const dbListingType =
        listingTypeMap[normalizeListingType(listingType)];

      const dbPropertyType =
        propertyTypeAliases[normalizePropertyType(propertyType)];

      const normalizedPropertyCondition = String(propertyCondition || "")
        .trim()
        .toUpperCase();

      if (
        !dbListingType ||
        !dbPropertyType ||
        !["NEW", "OLD"].includes(normalizedPropertyCondition)
      ) {
        return res.status(400).json({
          success: false,
          message: "The selected listing type, property type, or property condition is invalid.",
        });
      }

      // ==================================================
      // NUMERIC FIELDS
      // ==================================================

      let numericBedrooms;
      let numericBathrooms;
      let numericToilets;
      let numericParkingSpaces;
      let numericArea;
      let numericYearBuilt;

      try {
        numericBedrooms = optionalNumber(bedrooms, "Bedrooms", {
          integer: true,
          min: 0,
        });

        numericBathrooms = optionalNumber(bathrooms, "Bathrooms", {
          integer: true,
          min: 0,
        });

        numericToilets = optionalNumber(toilets, "Toilets", {
          integer: true,
          min: 0,
        });

        numericParkingSpaces = optionalNumber(
          parkingSpaces,
          "Parking spaces",
          {
            integer: true,
            min: 0,
          }
        );

        numericArea = optionalNumber(propertySize, "Property size", {
          min: 0,
        });

        numericYearBuilt = optionalNumber(yearBuilt, "Year built", {
          integer: true,
          min: 1800,
          max: new Date().getFullYear() + 1,
        });
      } catch (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError.message,
        });
      }

      // ==================================================
      // AMENITIES
      // ==================================================

      let amenityList;

      try {
        amenityList = parseAmenities(amenities);
      } catch (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError.message,
        });
      }

      // ==================================================
      // FURNISHED
      // ==================================================

      let isFurnished;

      try {
        isFurnished = parseBoolean(furnished, "Furnished", false);
      } catch (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError.message,
        });
      }

      // ==================================================
      // PRICE PERIOD
      // ==================================================

      const normalizedPricePeriod =
        typeof pricePeriod === "string" && pricePeriod.trim()
          ? pricePeriod.trim()
          : null;

      // ==================================================
      // QUICK SALE / NEGOTIATION
      // ==================================================

      let isPriceNegotiable;
      let isQuickSaleListing;

      try {
        isPriceNegotiable = parseBoolean(
          priceNegotiable,
          "Price negotiable",
          false
        );

        isQuickSaleListing = parseBoolean(
          isQuickSale,
          "Quick Sale",
          false
        );
      } catch (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError.message,
        });
      }

      if (isQuickSaleListing && dbListingType !== "SALE") {
        return res.status(400).json({
          success: false,
          message: "Quick Sale is only available for properties listed for sale.",
        });
      }

      if (isQuickSaleListing && !isPriceNegotiable) {
        return res.status(400).json({
          success: false,
          message: "A Quick Sale listing must have a negotiable price.",
        });
      }

      // ==================================================
      // LISTING CREATOR / OWNERSHIP
      // ==================================================

      client = await pool.connect();

      const userResult = await client.query(
        `SELECT "id", "role"
         FROM public."User"
         WHERE "id" = $1
           AND "isActive" = TRUE
         LIMIT 1`,
        [userId]
      );

      if (userResult.rowCount === 0) {
        return res.status(403).json({
          success: false,
          message: "Your account is unavailable. Please contact support.",
        });
      }

      const userRole = userResult.rows[0].role;

      if (!["LANDLORD", "AGENT"].includes(userRole)) {
        return res.status(403).json({
          success: false,
          message: "Only landlords and agents can create property listings.",
        });
      }

      let agentProfileId = null;
      let propertyOwnerId = userId;

      let isOnBehalfOfOwner = false;
      let commission = null;
      let requestMessage = null;

      // ==================================================
      // AGENT PROFILE / OWNER IDENTIFICATION
      // ==================================================

      if (userRole === "AGENT") {
        const agentResult = await client.query(
          `SELECT
     "id",
     "isVerified"
   FROM public."AgentProfile"
   WHERE "userId" = $1
   LIMIT 1`,
          [userId]
        );

        if (agentResult.rowCount === 0) {
          return res.status(403).json({
            success: false,
            message:
              "Please complete your agent profile before creating a listing.",
          });
        }

        const agent = agentResult.rows[0];

        agentProfileId = agent.id;

        const normalizedOwnerEmail =
          typeof ownerEmail === "string"
            ? ownerEmail.trim().toLowerCase()
            : "";

        const normalizedOwnerPhone =
          typeof ownerPhone === "string"
            ? ownerPhone.trim().replace(/\D/g, "")
            : "";

        const hasOwnerIdentifier =
          Boolean(normalizedOwnerEmail) ||
          Boolean(normalizedOwnerPhone);

        // Agent's own property:
        // Leave ownerEmail and ownerPhone empty.
        //
        // Agent uploading for another owner:
        // Provide either ownerEmail or ownerPhone.

        if (hasOwnerIdentifier) {
          if (normalizedOwnerEmail && normalizedOwnerPhone) {
            return res.status(400).json({
              success: false,
              message:
                "Provide either the owner's email or phone number, not both.",
            });
          }

          // Only verified agents can upload for another owner.
          if (!agent.isVerified) {
            return res.status(403).json({
              success: false,
              message:
                "Your agent account must be verified before you can upload properties on behalf of owners.",
            });
          }

          let ownerResult;

          // Find owner by registered email.
          if (normalizedOwnerEmail) {
            ownerResult = await client.query(
              `SELECT "id", "role"
               FROM public."User"
               WHERE LOWER("email") = $1
                 AND "isActive" = TRUE
               LIMIT 1`,
              [normalizedOwnerEmail]
            );
          }

          // Find owner by registered phone number.
          else {
            if (normalizedOwnerPhone.length < 7) {
              return res.status(400).json({
                success: false,
                message: "Enter a valid registered owner phone number.",
              });
            }

            ownerResult = await client.query(
              `SELECT "id", "role"
               FROM public."User"
               WHERE REGEXP_REPLACE("phone", '[^0-9]', '', 'g') = $1
                 AND "isActive" = TRUE
               LIMIT 2`,
              [normalizedOwnerPhone]
            );

            if (ownerResult.rowCount > 1) {
              return res.status(409).json({
                success: false,
                message:
                  "This phone number matches multiple accounts. Please use the owner's registered email address.",
              });
            }
          }

          if (ownerResult.rowCount === 0) {
            return res.status(404).json({
              success: false,
              message:
                "We couldn't find an active TALPLACE owner account with those details.",
            });
          }

          const owner = ownerResult.rows[0];

          if (owner.id === userId) {
            return res.status(400).json({
              success: false,
              message:
                "Leave the owner details empty when uploading your own property.",
            });
          }

          if (owner.role !== "LANDLORD") {
            return res.status(400).json({
              success: false,
              message:
                "The account identified must be registered as a property owner.",
            });
          }

          // IMPORTANT:
          // The actual owner is the Property owner.
          // The agent is linked through agentProfileId.
          propertyOwnerId = owner.id;

          isOnBehalfOfOwner = true;

          // Validate proposed commission.
          commission = Number(proposedCommission);

          if (
            !Number.isFinite(commission) ||
            commission <= 0 ||
            commission > 100
          ) {
            return res.status(400).json({
              success: false,
              message:
                "Enter a proposed commission greater than 0 and up to 100%.",
            });
          }

          requestMessage =
            typeof representationMessage === "string"
              ? representationMessage.trim()
              : "";

          if (!requestMessage) {
            requestMessage =
              "I would like to represent you in marketing this property.";
          }

          if (requestMessage.length > 2000) {
            return res.status(400).json({
              success: false,
              message:
                "The representation message cannot exceed 2,000 characters.",
            });
          }
        }
      }

      // Release the authorization connection before external uploads.
      if (client) {
        client.release();
        client = null;
      }

      // ==================================================
      // CLOUDINARY UPLOADS
      // ==================================================

      // Upload property images and generate watermarked URLs.
      const imageFiles = req.files?.images || [];

      for (const file of imageFiles) {
        let privateResult = null;
        let publicResult = null;

        try {
          privateResult = await uploadPrivateImage(file);

          publicResult = await uploadPublicWatermarkedImage(file);

          uploadedImages.push({
            url: publicResult.secure_url,
            publicId: publicResult.public_id,
            privatePublicId: privateResult.public_id,
            privateFormat: privateResult.format,
          });
        } catch (error) {
          // Clean up either asset if the second upload fails.
          await Promise.allSettled([
            privateResult
              ? cloudinary.uploader.destroy(privateResult.public_id, {
                resource_type: "image",
                type: "authenticated",
              })
              : Promise.resolve(),

            publicResult
              ? cloudinary.uploader.destroy(publicResult.public_id, {
                resource_type: "image",
                type: "upload",
              })
              : Promise.resolve(),
          ]);

          throw error;
        }
      }

      // Upload original authenticated video and separate
      // permanently watermarked public video.
      const videoFile = req.files?.video?.[0] || null;

      if (videoFile) {
        let privateResult = null;
        let publicResult = null;

        try {
          // 1. Upload original video as authenticated asset.
          privateResult = await uploadBufferToCloudinary(
            videoFile.buffer,
            "video",
            {
              type: "authenticated",
              format: "mp4",
            }
          );

          // 2. Permanently embed watermark into separate video.
          const watermarkedBuffer = await createWatermarkedVideo(
            videoFile.buffer
          );

          // 3. Upload watermarked video as public asset.
          publicResult = await uploadBufferToCloudinary(
            watermarkedBuffer,
            "video",
            {
              type: "upload",
              format: "mp4",
            }
          );

          uploadedVideo = {
            url: publicResult.secure_url,
            publicId: publicResult.public_id,
            privatePublicId: privateResult.public_id,
          };
        } catch (error) {
          // Clean up either uploaded asset if another step fails.
          await Promise.allSettled([
            privateResult
              ? cloudinary.uploader.destroy(privateResult.public_id, {
                resource_type: "video",
                type: "authenticated",
              })
              : Promise.resolve(),

            publicResult
              ? cloudinary.uploader.destroy(publicResult.public_id, {
                resource_type: "video",
                type: "upload",
              })
              : Promise.resolve(),
          ]);

          throw error;
        }
      }

      // ==================================================
      // DUPLICATE PROPERTY CHECK
      // ==================================================

      // Acquire a fresh connection after external uploads finish.
      client = await pool.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      // Serialize submissions for the same normalized location.
      await client.query(
        `SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))`,
        [
          `${normalizeDuplicateText(state)}|${normalizeDuplicateText(city)}`,
          normalizeDuplicateText(address),
        ]
      );

      const duplicateProperty = await findSimilarPropertyDuplicate(client, {
        title,
        address,
        city,
        state,
        propertyType: dbPropertyType,
        listingType: dbListingType,
        bedrooms: numericBedrooms,
        bathrooms: numericBathrooms,
        area: numericArea,
        imageBuffers: (req.files?.images || []).map((file) => file.buffer),
      });

      if (duplicateProperty) {
        const duplicateError = new Error(
          "This property appears to have already been listed. Please check the existing advert before submitting."
        );
        duplicateError.code = "DUPLICATE_PROPERTY";
        duplicateError.duplicateProperty = duplicateProperty;
        throw duplicateError;
      }

      // ==================================================
      // PROPERTY DETAILS
      // ==================================================

      const propertyId = randomUUID();

      const slugBase = title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "property";

      const slug = `${slugBase}-${propertyId.slice(0, 8)}`;

      const normalizedAreaUnit =
        typeof areaUnit === "string" && areaUnit.trim()
          ? areaUnit.trim()
          : "sqm";

      // ==================================================
      // DATABASE TRANSACTION
      // Transaction includes duplicate checking and property/media inserts.

      // ==================================================
      // CREATE PROPERTY
      // ==================================================

      await client.query(
        `INSERT INTO public."Property" (
          "id",
          "title",
          "slug",
          "description",
          "type",
          "listingType",
          "status",
          "price",
          "currency",
          "pricePeriod",
          "address",
          "city",
          "state",
          "country",
          "bedrooms",
          "bathrooms",
          "toilets",
          "parkingSpaces",
          "area",
          "areaUnit",
          "furnished",
          "yearBuilt",
          "propertyCondition",
          "amenities",
          "ownerId",
          "agentProfileId",
          "priceNegotiable",
          "isQuickSale",
          "createdAt",
          "updatedAt"
        ) VALUES (
          $1, $2, $3, $4,
          $5::"PropertyType",
          $6::"ListingType",
          'DRAFT'::"PropertyStatus",
          $7, 'NGN', $8,
          $9, $10, $11, 'Nigeria',
          $12, $13, $14, $15,
          $16, $17, $18, $19, $20,
          $21, $22, $23, $24, $25,
          NOW(), NOW()
        )`,
        [
          propertyId,
          title.trim(),
          slug,
          description.trim(),
          dbPropertyType,
          dbListingType,
          numericPrice,
          normalizedPricePeriod,
          address.trim(),
          city.trim(),
          state.trim(),
          numericBedrooms,
          numericBathrooms,
          numericToilets,
          numericParkingSpaces,
          numericArea,
          normalizedAreaUnit,
          isFurnished,
          numericYearBuilt,
          normalizedPropertyCondition,
          amenityList,
          propertyOwnerId,
          agentProfileId,
          isPriceNegotiable,
          isQuickSaleListing,
        ]
      );

      // ==================================================
      // CREATE REPRESENTATION REQUEST FOR OWNER
      // ==================================================

      if (isOnBehalfOfOwner) {
        representationRequestId = randomUUID();

        await client.query(
          `INSERT INTO public."RepresentationRequest" (
            "id",
            "propertyId",
            "agentProfileId",
            "proposedCommission",
            "message",
            "status",
            "createdAt",
            "updatedAt"
          ) VALUES (
            $1,
            $2,
            $3,
            $4,
            $5,
            'PENDING'::"RepresentationRequestStatus",
            NOW(),
            NOW()
          )`,
          [
            representationRequestId,
            propertyId,
            agentProfileId,
            commission,
            requestMessage,
          ]
        );
      }

      // ==================================================
      // SAVE IMAGE RECORDS
      // ==================================================

      for (const [index, image] of uploadedImages.entries()) {
        await client.query(
          `INSERT INTO public."PropertyImage" (
    "id",
    "propertyId",
    "url",
    "publicId",
    "privatePublicId",
    "privateFormat",
    "altText",
    "position",
    "createdAt"
  ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
          [
            randomUUID(),
            propertyId,
            image.url,
            image.publicId,
            image.privatePublicId,
            image.privateFormat,
            title.trim(),
            index,
          ]
        );
      }

      // ==================================================
      // SAVE VIDEO RECORD
      // ==================================================

      if (uploadedVideo) {
        if (uploadedVideo) {
          await client.query(
            `INSERT INTO public."PropertyVideo" (
      "id",
      "propertyId",
      "url",
      "publicId",
      "privatePublicId",
      "privateFormat",
      "position",
      "createdAt"
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
            [
              randomUUID(),
              propertyId,
              uploadedVideo.url,
              uploadedVideo.publicId,
              uploadedVideo.privatePublicId,
              uploadedVideo.privateFormat,
              0,
            ]
          );
        }
      }

      // ==================================================
      // COMMIT TRANSACTION
      // ==================================================

      await client.query("COMMIT");
      transactionStarted = false;

      // ==================================================
      // SUCCESS RESPONSE
      // ==================================================

      return res.status(201).json({
        success: true,

        message: isOnBehalfOfOwner
          ? "Your property listing has been created and a representation request has been sent to the owner."
          : "Your property listing has been submitted for review.",

        property: {
          id: propertyId,

          // Ownership and representation details
          ownerId: propertyOwnerId,
          agentProfileId,
          representationRequestId,
          representationStatus: isOnBehalfOfOwner ? "PENDING" : null,

          title: title.trim(),
          slug,
          listingType: dbListingType,
          propertyType: dbPropertyType,
          status: "DRAFT",
          price: numericPrice,
          currency: "NGN",
          pricePeriod: normalizedPricePeriod,
          priceNegotiable: isPriceNegotiable,
          isQuickSale: isQuickSaleListing,
          bedrooms: numericBedrooms,
          bathrooms: numericBathrooms,
          toilets: numericToilets,
          parkingSpaces: numericParkingSpaces,
          size: numericArea,
          areaUnit: normalizedAreaUnit,
          furnished: isFurnished,
          yearBuilt: numericYearBuilt,
          propertyCondition: normalizedPropertyCondition,
          amenities: amenityList,
          featured: false,
          verified: false,
          isNewHome: false,

          images: uploadedImages.map((image, index) => ({
            url: image.url,
            position: index,
          })),

          videos: uploadedVideo
            ? [
              {
                url: uploadedVideo.url,
                position: 0,
              },
            ]
            : [],
        },
      });
    } catch (error) {
      if (transactionStarted && client) {
        await client.query("ROLLBACK").catch(() => { });
      }

      // Remove uploaded Cloudinary assets if database operation fails.
      await Promise.allSettled([
        deleteCloudinaryImages(uploadedImages),
        deleteCloudinaryVideo(uploadedVideo),
      ]);

      if (error.code === "DUPLICATE_PROPERTY") {
        return res.status(409).json({
          success: false,
          code: "DUPLICATE_PROPERTY",
          message: error.message,
          duplicateProperty: error.duplicateProperty,
        });
      }
      console.error("Create property error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to create the listing. Please try again.",
      });
    } finally {
      if (client) {
        client.release();
      }
    }
  }
);




// ======================================================
// PROPERTY MANAGEMENT AUTHORIZATION
// ======================================================

async function canManageProperty(client, property, userId) {
  // The actual owner can always manage their own property.
  if (property.ownerId === userId) {
    return true;
  }

  // An assigned agent needs verified status and a valid agreement.
  if (!property.agentProfileId) {
    return false;
  }

  const result = await client.query(
    `
    SELECT 1
    FROM public."AgentProfile" ap
    INNER JOIN public."RepresentationAgreement" ra
      ON ra."agentProfileId" = ap."id"
    WHERE ap."userId" = $1
      AND ap."id" = $2
      AND ap."isVerified" = TRUE
      AND ap."verificationStatus" = 'VERIFIED'
      AND ra."propertyId" = $3
      AND ra."status" = 'ACTIVE'
      AND ra."revokedAt" IS NULL
      AND ra."activatedAt" IS NOT NULL
      AND ra."startsAt" IS NOT NULL
      AND ra."startsAt" <= NOW()
      AND (ra."endsAt" IS NULL OR ra."endsAt" > NOW())
      AND ra."ownerAcceptedVersion" = ra."termsVersion"
      AND ra."agentAcceptedVersion" = ra."termsVersion"
    LIMIT 1
    `,
    [userId, property.agentProfileId, property.id]
  );

  return result.rowCount > 0;
}



// ======================================================
// MATTERPORT VIRTUAL TOUR HELPERS
// ======================================================

const TOUR_PIN_EXPIRY_HOURS = 48;
const TOUR_SESSION_MINUTES = 60;
const TOUR_PIN_SECRET = process.env.TOUR_PIN_SECRET;

function getTourHash(value) {
  if (!TOUR_PIN_SECRET) {
    throw new Error("TOUR_PIN_SECRET is not configured.");
  }

  return createHmac("sha256", TOUR_PIN_SECRET)
    .update(String(value))
    .digest("hex");
}

function generateTourPin() {
  return String(randomInt(100000, 1000000));
}

function generateTourSessionToken() {
  return randomBytes(32).toString("hex");
}

function validateMatterportUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }

  try {
    const parsed = new URL(value.trim());

    if (parsed.protocol !== "https:") {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();

    return (
      hostname === "my.matterport.com" ||
      hostname === "matterport.com" ||
      hostname.endsWith(".matterport.com")
    );
  } catch {
    return false;
  }
}

function getBearerToken(req) {
  const authorization = req.headers.authorization || "";

  if (!authorization.startsWith("Bearer ")) {
    return null;
  }

  return authorization.slice(7).trim() || null;
}


router.get(
  "/:id/private-media/:mediaType/:mediaId",
  requireUserAuth,
  async (req, res) => {
    let client;

    try {
      const userId = req.user?.id;
      const { id: propertyId, mediaType, mediaId } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Please sign in to access this media.",
        });
      }

      // Only allow the two supported media types.
      if (!["image", "video"].includes(mediaType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid media type.",
        });
      }

      const isImage = mediaType === "image";
      const tableName = isImage ? "PropertyImage" : "PropertyVideo";
      const resourceType = isImage ? "image" : "video";

      client = await pool.connect();

      // Lock the property while checking authorization.
      // This coordinates with property-management and revocation operations.
      await client.query("BEGIN");

      const propertyResult = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        FOR UPDATE
        `,
        [propertyId]
      );

      if (propertyResult.rowCount === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      }

      const property = propertyResult.rows[0];

      // Owner or currently authorized agent only.
      const authorized = await canManageProperty(
        client,
        property,
        userId
      );

      if (!authorized) {
        await client.query("ROLLBACK");

        return res.status(403).json({
          success: false,
          message:
            "You are not authorized to access this property's original media.",
        });
      }

      // Retrieve the requested private media record.
      const mediaResult = await client.query(
        `
  SELECT
    COALESCE(
      (
        SELECT json_agg(
          json_build_object(
            'id', pi."id",
            'url', pi."url",
            'publicId', pi."publicId",
            'altText', pi."altText",
            'position', pi."position"
          )
          ORDER BY pi."position" ASC, pi."createdAt" ASC
        )
        FROM public."PropertyImage" pi
        WHERE pi."propertyId" = $1
      ),
      '[]'::json
    ) AS images,

    COALESCE(
      (
        SELECT json_agg(
          json_build_object(
            'id', pv."id",
            'url', pv."url",
            'publicId', pv."publicId",
            'position', pv."position"
          )
          ORDER BY pv."position" ASC, pv."createdAt" ASC
        )
        FROM public."PropertyVideo" pv
        WHERE pv."propertyId" = $1
      ),
      '[]'::json
    ) AS videos,

    (
      SELECT json_build_object(
        'id', owner."id",
        'name', owner."name",
        'email', owner."email",
        'phone', owner."phone",
        'image', owner."image"
      )
      FROM public."User" owner
      WHERE owner."id" = $2
    ) AS owner
  `,
        [id, property.ownerId]
      );

      if (mediaResult.rowCount === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Property media not found.",
        });
      }

      const media = mediaResult.rows[0];

      if (!media.privatePublicId) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "The original private media is unavailable.",
        });
      }

      let privateFormat = media.privateFormat;

      // Backward compatibility for files uploaded before
      // privateFormat was added to the database.
      if (!privateFormat) {
        const cloudinaryResource = await cloudinary.api.resource(
          media.privatePublicId,
          {
            resource_type: resourceType,
            type: "authenticated",
          }
        );

        privateFormat = cloudinaryResource.format;

        if (!privateFormat) {
          await client.query("ROLLBACK");

          return res.status(500).json({
            success: false,
            message:
              "Unable to determine the original media format.",
          });
        }

        await client.query(
          `
          UPDATE public."${tableName}"
          SET "privateFormat" = $1
          WHERE "id" = $2
            AND "propertyId" = $3
          `,
          [privateFormat, mediaId, propertyId]
        );
      }

      // Generate a five-minute signed download URL.
      const expiresAt = Math.floor(Date.now() / 1000) + 300;

      const signedUrl = cloudinary.utils.private_download_url(
        media.privatePublicId,
        privateFormat,
        {
          resource_type: resourceType,
          type: "authenticated",
          expires_at: expiresAt,
        }
      );

      await client.query("COMMIT");

      // Do not allow browsers or proxies to cache this response.
      res.set({
        "Cache-Control": "private, no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      });

      return res.redirect(302, signedUrl);
    } catch (error) {
      if (client) {
        await client.query("ROLLBACK").catch(() => { });
      }

      console.error("Private property media access error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to access the original property media.",
      });
    } finally {
      if (client) {
        client.release();
      }
    }
  }
);



// ======================================================
// PUT /api/properties/:id
// UPDATE PROPERTY
// ======================================================

router.put(
  "/:id",
  requireUserAuth,
  handlePropertyMediaUpload,
  async (req, res) => {
    let client;
    let transactionStarted = false;

    const uploadedImages = [];
    let uploadedVideo = null;

    let removedImages = [];
    let removedVideo = null;

    try {
      const userId = req.user?.id;
      const propertyId = req.params.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Please sign in before updating a property.",
        });
      }

      const {
        listingType,
        title,
        propertyType,
        description,
        price,
        pricePeriod,
        bedrooms,
        bathrooms,
        toilets,
        parkingSpaces,
        propertySize,
        priceNegotiable,
        isQuickSale,
        areaUnit,
        yearBuilt,
        propertyCondition,
        furnished,
        state,
        city,
        address,
        amenities,
        keepImageIds,
        removeVideo,
      } = req.body;

      // --------------------------------------------------
      // REQUIRED FIELD VALIDATION
      // --------------------------------------------------

      if (
        !title?.trim() ||
        !propertyType ||
        !description?.trim() ||
        price === undefined ||
        price === "" ||
        !listingType ||
        !propertyCondition?.trim() ||
        !state?.trim() ||
        !city?.trim() ||
        !address?.trim()
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Please provide the title, listing type, property type, description, price, property condition, state, city, and address.",
        });
      }

      // --------------------------------------------------
      // PRICE
      // --------------------------------------------------

      const numericPrice = Number(String(price).replace(/,/g, ""));

      if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid price greater than zero.",
        });
      }

      // --------------------------------------------------
      // ENUMS
      // --------------------------------------------------

      const dbListingType =
        listingTypeMap[normalizeListingType(listingType)];

      const dbPropertyType =
        propertyTypeAliases[normalizePropertyType(propertyType)];

      const normalizedPropertyCondition = String(propertyCondition || "")
        .trim()
        .toUpperCase();

      if (
        !dbListingType ||
        !dbPropertyType ||
        !["NEW", "OLD"].includes(normalizedPropertyCondition)
      ) {
        return res.status(400).json({
          success: false,
          message: "The selected listing type, property type, or property condition is invalid.",
        });
      }

      // --------------------------------------------------
      // NUMERIC FIELDS
      // --------------------------------------------------

      let numericBedrooms;
      let numericBathrooms;
      let numericToilets;
      let numericParkingSpaces;
      let numericArea;
      let numericYearBuilt;

      try {
        numericBedrooms = optionalNumber(bedrooms, "Bedrooms", {
          integer: true,
          min: 0,
        });

        numericBathrooms = optionalNumber(bathrooms, "Bathrooms", {
          integer: true,
          min: 0,
        });

        numericToilets = optionalNumber(toilets, "Toilets", {
          integer: true,
          min: 0,
        });

        numericParkingSpaces = optionalNumber(
          parkingSpaces,
          "Parking spaces",
          {
            integer: true,
            min: 0,
          }
        );

        numericArea = optionalNumber(propertySize, "Property size", {
          min: 0,
        });

        numericYearBuilt = optionalNumber(yearBuilt, "Year built", {
          integer: true,
          min: 1800,
          max: new Date().getFullYear() + 1,
        });
      } catch (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError.message,
        });
      }

      // --------------------------------------------------
      // AMENITIES
      // --------------------------------------------------

      let amenityList;

      try {
        amenityList = parseAmenities(amenities);
      } catch (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError.message,
        });
      }

      // --------------------------------------------------
      // BOOLEAN FIELDS
      // --------------------------------------------------

      let isFurnished;
      let isPriceNegotiable;
      let isQuickSaleListing;
      let shouldRemoveVideo;

      try {
        isFurnished = parseBoolean(furnished, "Furnished", false);

        isPriceNegotiable = parseBoolean(
          priceNegotiable,
          "Price negotiable",
          false
        );

        isQuickSaleListing = parseBoolean(
          isQuickSale,
          "Quick Sale",
          false
        );

        shouldRemoveVideo = parseBoolean(
          removeVideo,
          "Remove video",
          false
        );
      } catch (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError.message,
        });
      }

      if (isQuickSaleListing && dbListingType !== "SALE") {
        return res.status(400).json({
          success: false,
          message:
            "Quick Sale is only available for properties listed for sale.",
        });
      }

      if (isQuickSaleListing && !isPriceNegotiable) {
        return res.status(400).json({
          success: false,
          message:
            "A Quick Sale listing must have a negotiable price.",
        });
      }

      const normalizedPricePeriod =
        typeof pricePeriod === "string" && pricePeriod.trim()
          ? pricePeriod.trim()
          : null;

      const normalizedAreaUnit =
        typeof areaUnit === "string" && areaUnit.trim()
          ? areaUnit.trim()
          : "sqm";

      // --------------------------------------------------
      // EXISTING IMAGE IDS TO KEEP
      // --------------------------------------------------

      let imageIdsToKeep = null;

      if (keepImageIds !== undefined) {
        try {
          imageIdsToKeep =
            typeof keepImageIds === "string"
              ? JSON.parse(keepImageIds)
              : keepImageIds;
        } catch {
          return res.status(400).json({
            success: false,
            message: "The selected property images are invalid.",
          });
        }

        if (
          !Array.isArray(imageIdsToKeep) ||
          !imageIdsToKeep.every(
            (imageId) => typeof imageId === "string"
          )
        ) {
          return res.status(400).json({
            success: false,
            message: "The selected property images are invalid.",
          });
        }

        imageIdsToKeep = [...new Set(imageIdsToKeep)];
      }

      // --------------------------------------------------
      // START DATABASE TRANSACTION
      // --------------------------------------------------

      client = await pool.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      // Find and lock the property.
      // Do not filter by ownerId here because an authorized
      // agent may also manage this property.
      const propertyResult = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        FOR UPDATE
        `,
        [propertyId]
      );

      if (propertyResult.rowCount === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      }

      let existingProperty = propertyResult.rows[0];

      // --------------------------------------------------
      // CHECK OWNER / AGENT AUTHORIZATION
      // --------------------------------------------------

      const hasManagementAccess = await canManageProperty(
        client,
        existingProperty,
        userId
      );

      if (!hasManagementAccess) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(403).json({
          success: false,
          message:
            "You are not authorized to manage this property. An active owner authorization is required.",
        });
      }

      // --------------------------------------------------
      // GET EXISTING MEDIA
      // --------------------------------------------------

      const existingImagesResult = await client.query(
        `
        SELECT
          "id",
          "publicId",
          "privatePublicId",
          "url",
          "altText",
          "position"
        FROM public."PropertyImage"
        WHERE "propertyId" = $1
        ORDER BY "position" ASC, "createdAt" ASC
        FOR UPDATE
        `,
        [propertyId]
      );

      const existingVideosResult = await client.query(
        `
        SELECT
  "id",
  "publicId",
  "privatePublicId",
  "url",
  "position"
FROM public."PropertyVideo"
        WHERE "propertyId" = $1
        ORDER BY "position" ASC, "createdAt" ASC
        FOR UPDATE
        `,
        [propertyId]
      );

      let existingImages = existingImagesResult.rows;
      let existingVideos = existingVideosResult.rows;

      let retainedImages =
        imageIdsToKeep === null
          ? existingImages
          : existingImages.filter((image) =>
            imageIdsToKeep.includes(image.id)
          );

      if (
        imageIdsToKeep !== null &&
        retainedImages.length !== imageIdsToKeep.length
      ) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(400).json({
          success: false,
          message:
            "One or more selected images do not belong to this property.",
        });
      }

      // Snapshot property and media before releasing database locks.
      const propertyUpdatedAtSnapshot = new Date(
        existingProperty.updatedAt
      ).getTime();

      const imageSnapshot = JSON.stringify(
        existingImages.map(({ id, url, publicId, privatePublicId, position, altText }) => ({
          id, url, publicId, privatePublicId, position, altText,
        }))
      );

      const videoSnapshot = JSON.stringify(
        existingVideos.map(({ id, url, publicId, privatePublicId, position }) => ({
          id, url, publicId, privatePublicId, position,
        }))
      );

      // Release the database connection before external media uploads.
      await client.query("COMMIT");
      transactionStarted = false;
      client.release();
      client = null;
      // PRIVATE ORIGINAL + PUBLIC WATERMARKED IMAGE UPLOAD
      // --------------------------------------------------

      const imageFiles = req.files?.images || [];

      for (const file of imageFiles) {
        let privateImage = null;

        try {
          privateImage = await uploadPrivateImage(file);

          const publicImage =
            await uploadPublicWatermarkedImage(file);

          uploadedImages.push({
            url: publicImage.secure_url,
            publicId: publicImage.public_id,
            privatePublicId: privateImage.public_id,
          });
        } catch (error) {
          if (privateImage?.public_id) {
            await cloudinary.uploader
              .destroy(privateImage.public_id, {
                resource_type: "image",
                type: "authenticated",
              })
              .catch(() => { });
          }

          throw error;
        }
      }

      // --------------------------------------------------
      // EXISTING VIDEO HANDLING
      // --------------------------------------------------

      // --------------------------------------------------
      // EXISTING VIDEO HANDLING
      // --------------------------------------------------

      const videoFile = req.files?.video?.[0] || null;


      if (videoFile) {
        let privateResult = null;
        let publicResult = null;

        try {
          // 1. Upload the original video as an authenticated asset.
          privateResult = await uploadBufferToCloudinary(
            videoFile.buffer,
            "video",
            {
              type: "authenticated",
              format: "mp4",
            }
          );

          // 2. Generate a permanently watermarked version.
          const watermarkedBuffer = await createWatermarkedVideo(
            videoFile.buffer
          );

          // 3. Upload the watermarked video publicly.
          publicResult = await uploadBufferToCloudinary(
            watermarkedBuffer,
            "video",
            {
              type: "upload",
              format: "mp4",
            }
          );

          uploadedVideo = {
            url: publicResult.secure_url,
            publicId: publicResult.public_id,
            privatePublicId: privateResult.public_id,
            privateFormat: privateResult.format || "mp4",
          };


        } catch (error) {
          await Promise.allSettled([
            privateResult
              ? cloudinary.uploader.destroy(privateResult.public_id, {
                resource_type: "video",
                type: "authenticated",
              })
              : Promise.resolve(),

            publicResult
              ? cloudinary.uploader.destroy(publicResult.public_id, {
                resource_type: "video",
                type: "upload",
              })
              : Promise.resolve(),
          ]);

          throw error;
        }
      } else if (shouldRemoveVideo) {

      }

      // --------------------------------------------------
      // --------------------------------------------------
      // REACQUIRE CONNECTION AND REVALIDATE
      // --------------------------------------------------

      client = await pool.connect();
      await client.query("BEGIN");
      transactionStarted = true;

      const refreshedPropertyResult = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        FOR UPDATE
        `,
        [propertyId]
      );

      if (refreshedPropertyResult.rowCount === 0) {
        const error = new Error("This property no longer exists.");
        error.code = "PROPERTY_NOT_FOUND";
        throw error;
      }

      existingProperty = refreshedPropertyResult.rows[0];

      const refreshedAccess = await canManageProperty(
        client,
        existingProperty,
        userId
      );

      if (!refreshedAccess) {
        const error = new Error(
          "Your authorization to manage this property has changed. Please refresh and try again."
        );
        error.code = "PROPERTY_ACCESS_REVOKED";
        throw error;
      }

      if (
        new Date(existingProperty.updatedAt).getTime() !==
        propertyUpdatedAtSnapshot
      ) {
        const error = new Error(
          "This property was changed while your media was uploading. Please refresh and try again."
        );
        error.code = "PROPERTY_CHANGED";
        throw error;
      }

      const refreshedImagesResult = await client.query(
        `
        SELECT
          "id", "publicId", "privatePublicId", "url", "altText", "position"
        FROM public."PropertyImage"
        WHERE "propertyId" = $1
        ORDER BY "position" ASC, "createdAt" ASC
        FOR UPDATE
        `,
        [propertyId]
      );

      const refreshedVideosResult = await client.query(
        `
        SELECT
          "id", "publicId", "privatePublicId", "url", "position"
        FROM public."PropertyVideo"
        WHERE "propertyId" = $1
        ORDER BY "position" ASC, "createdAt" ASC
        FOR UPDATE
        `,
        [propertyId]
      );

      existingImages = refreshedImagesResult.rows;
      existingVideos = refreshedVideosResult.rows;

      const currentImageSnapshot = JSON.stringify(
        existingImages.map(({ id, url, publicId, privatePublicId, position, altText }) => ({
          id, url, publicId, privatePublicId, position, altText,
        }))
      );

      const currentVideoSnapshot = JSON.stringify(
        existingVideos.map(({ id, url, publicId, privatePublicId, position }) => ({
          id, url, publicId, privatePublicId, position,
        }))
      );

      if (
        currentImageSnapshot !== imageSnapshot ||
        currentVideoSnapshot !== videoSnapshot
      ) {
        const error = new Error(
          "The property's media changed while your files were uploading. Please refresh and try again."
        );
        error.code = "PROPERTY_CHANGED";
        throw error;
      }

      retainedImages =
        imageIdsToKeep === null
          ? existingImages
          : existingImages.filter((image) =>
            imageIdsToKeep.includes(image.id)
          );

      if (
        imageIdsToKeep !== null &&
        retainedImages.length !== imageIdsToKeep.length
      ) {
        const error = new Error(
          "One or more selected images are no longer available. Please refresh and try again."
        );
        error.code = "PROPERTY_CHANGED";
        throw error;
      }

      removedImages = existingImages.filter(
        (image) =>
          !retainedImages.some((kept) => kept.id === image.id)
      );

      const refreshedExistingVideo = existingVideos[0] || null;

      if (videoFile || shouldRemoveVideo) {
        removedVideo = refreshedExistingVideo;
      }

      // --------------------------------------------------
      // DUPLICATE PROPERTY CHECK
      // --------------------------------------------------

      await client.query(
        `SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))`,
        [
          `${normalizeDuplicateText(state)}|${normalizeDuplicateText(city)}`,
          normalizeDuplicateText(address),
        ]
      );

      const duplicateProperty = await findSimilarPropertyDuplicate(client, {
        title,
        address,
        city,
        state,
        propertyType: dbPropertyType,
        listingType: dbListingType,
        bedrooms: numericBedrooms,
        bathrooms: numericBathrooms,
        area: numericArea,
        excludePropertyId: propertyId,
        imageBuffers: (req.files?.images || []).map((file) => file.buffer),
        imageUrls: retainedImages.map((image) => image.url),
      });

      if (duplicateProperty) {
        const duplicateError = new Error(
          "This property appears to match another existing advert. Please review the existing listing before saving your changes."
        );
        duplicateError.code = "DUPLICATE_PROPERTY";
        duplicateError.duplicateProperty = duplicateProperty;
        throw duplicateError;
      }
      // UPDATE PROPERTY STATUS
      // --------------------------------------------------

      let updatedStatus = existingProperty.status;
      let clearRejection = false;

      if (
        existingProperty.status === "PUBLISHED" ||
        existingProperty.status === "REJECTED"
      ) {
        updatedStatus = "DRAFT";
      }

      if (existingProperty.status === "REJECTED") {
        clearRejection = true;
      }

      // --------------------------------------------------
      // UPDATE PROPERTY DETAILS
      // --------------------------------------------------

      await client.query(
        `
        UPDATE public."Property"
        SET
          "title" = $1,
          "description" = $2,
          "type" = $3::"PropertyType",
          "listingType" = $4::"ListingType",
          "status" = $5::"PropertyStatus",
          "price" = $6,
          "pricePeriod" = $7,
          "address" = $8,
          "city" = $9,
          "state" = $10,
          "bedrooms" = $11,
          "bathrooms" = $12,
          "toilets" = $13,
          "parkingSpaces" = $14,
          "area" = $15,
          "areaUnit" = $16,
          "furnished" = $17,
          "yearBuilt" = $18,
          "propertyCondition" = $19,
          "amenities" = $20,
          "priceNegotiable" = $21,
          "isQuickSale" = $22,
          "rejectionReason" = CASE
            WHEN $23 THEN NULL
            ELSE "rejectionReason"
          END,
          "rejectedAt" = CASE
            WHEN $23 THEN NULL
            ELSE "rejectedAt"
          END,
          "updatedAt" = NOW()
        WHERE "id" = $24
        `,
        [
          title.trim(),
          description.trim(),
          dbPropertyType,
          dbListingType,
          updatedStatus,
          numericPrice,
          normalizedPricePeriod,
          address.trim(),
          city.trim(),
          state.trim(),
          numericBedrooms,
          numericBathrooms,
          numericToilets,
          numericParkingSpaces,
          numericArea,
          normalizedAreaUnit,
          isFurnished,
          numericYearBuilt,
          normalizedPropertyCondition,
          amenityList,
          isPriceNegotiable,
          isQuickSaleListing,
          clearRejection,
          propertyId,
        ]
      );

      // --------------------------------------------------
      // REMOVE UNWANTED IMAGE RECORDS
      // --------------------------------------------------

      if (removedImages.length > 0) {
        await client.query(
          `
          DELETE FROM public."PropertyImage"
          WHERE "propertyId" = $1
            AND "id" = ANY($2::text[])
          `,
          [propertyId, removedImages.map((image) => image.id)]
        );
      }

      // --------------------------------------------------
      // REORDER RETAINED IMAGES
      // --------------------------------------------------

      for (const [index, image] of retainedImages.entries()) {
        await client.query(
          `
          UPDATE public."PropertyImage"
          SET "position" = $1
          WHERE "id" = $2
            AND "propertyId" = $3
          `,
          [index, image.id, propertyId]
        );
      }

      // --------------------------------------------------
      // INSERT NEW IMAGES
      // --------------------------------------------------

      for (const [index, image] of uploadedImages.entries()) {
        await client.query(
          `
    INSERT INTO public."PropertyImage" (
      "id",
      "propertyId",
      "url",
      "publicId",
      "privatePublicId",
      "privateFormat",
      "altText",
      "position",
      "createdAt"
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
    `,
          [
            randomUUID(),
            propertyId,
            image.url,
            image.publicId,
            image.privatePublicId,
            image.privateFormat,
            title.trim(),
            retainedImages.length + index,
          ]
        );
      }


      // --------------------------------------------------
      // REPLACE OR REMOVE VIDEO
      // --------------------------------------------------

      if (uploadedVideo || shouldRemoveVideo) {
        // Remove the previous video record.
        await client.query(
          `
          DELETE FROM public."PropertyVideo"
          WHERE "propertyId" = $1
          `,
          [propertyId]
        );
      }

      // Insert a new video only when one was actually uploaded.
      if (uploadedVideo) {
        await client.query(
          `
    INSERT INTO public."PropertyVideo" (
      "id",
      "propertyId",
      "url",
      "publicId",
      "privatePublicId",
      "privateFormat",
      "position",
      "createdAt"
    )
    VALUES ($1, $2, $3, $4, $5, $6, 0, NOW())
    `,
          [
            randomUUID(),
            propertyId,
            uploadedVideo.url,
            uploadedVideo.publicId,
            uploadedVideo.privatePublicId,
            uploadedVideo.privateFormat,
          ]
        );
      }


      // --------------------------------------------------
      // COMMIT
      // --------------------------------------------------

      await client.query("COMMIT");
      transactionStarted = false;

      // Delete old Cloudinary files only after DB commit.
      await Promise.allSettled([
        deleteCloudinaryImages(removedImages),
        removedVideo
          ? deleteCloudinaryVideo(removedVideo)
          : Promise.resolve(),
      ]);

      return res.status(200).json({
        success: true,
        message:
          updatedStatus === "DRAFT"
            ? "Your property has been updated and is awaiting review."
            : "Your property has been updated successfully.",
        property: {
          id: propertyId,
          title: title.trim(),
          listingType: dbListingType,
          propertyType: dbPropertyType,
          status: updatedStatus,
          price: numericPrice,
        },
      });
    } catch (error) {
      if (transactionStarted && client) {
        await client.query("ROLLBACK").catch(() => { });
      }

      // Clean up newly uploaded files if the update fails.
      await Promise.allSettled([
        deleteCloudinaryImages(uploadedImages),
        deleteCloudinaryVideo(uploadedVideo),
      ]);

      if (
        error.code === "PROPERTY_CHANGED" ||
        error.code === "PROPERTY_NOT_FOUND" ||
        error.code === "PROPERTY_ACCESS_REVOKED"
      ) {
        const status =
          error.code === "PROPERTY_NOT_FOUND" ? 404 :
            error.code === "PROPERTY_ACCESS_REVOKED" ? 403 : 409;

        return res.status(status).json({
          success: false,
          code: error.code,
          message: error.message,
        });
      }

      if (error.code === "DUPLICATE_PROPERTY") {
        return res.status(409).json({
          success: false,
          code: "DUPLICATE_PROPERTY",
          message: error.message,
          duplicateProperty: error.duplicateProperty,
        });
      }
      console.error("Update property error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update this property. Please try again.",
      });
    } finally {
      if (client) {
        client.release();
      }
    }
  }
);


// ======================================================
// GET /api/properties/:id/edit
// FETCH PROPERTY FOR EDIT FORM
// ======================================================
router.get("/:id/edit", requireUserAuth, async (req, res) => {
  let client;

  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to edit this property.",
      });
    }

    client = await pool.connect();

    // --------------------------------------------------
    // FETCH PROPERTY
    // --------------------------------------------------

    const propertyResult = await client.query(
      `
      SELECT *
      FROM public."Property"
      WHERE "id" = $1
      LIMIT 1
      `,
      [id]
    );

    if (propertyResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Property not found.",
      });
    }

    const property = propertyResult.rows[0];

    // --------------------------------------------------
    // CHECK OWNER / AGENT AUTHORIZATION
    // --------------------------------------------------

    const hasManagementAccess = await canManageProperty(
      client,
      property,
      userId
    );

    if (!hasManagementAccess) {
      return res.status(403).json({
        success: false,
        message:
          "You are not authorized to edit this property. An active owner authorization is required.",
      });
    }

    // --------------------------------------------------
    // FETCH PROPERTY IMAGES AND VIDEOS
    // --------------------------------------------------

    const mediaResult = await client.query(
      `
      SELECT
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', pi."id",
                'url', pi."url",
                'publicId', pi."publicId",
                'altText', pi."altText",
                'position', pi."position"
              )
              ORDER BY pi."position" ASC, pi."createdAt" ASC
            )
            FROM public."PropertyImage" pi
            WHERE pi."propertyId" = $1
          ),
          '[]'::json
        ) AS images,

        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', pv."id",
                'url', pv."url",
                'publicId', pv."publicId",
                'position', pv."position"
              )
              ORDER BY pv."position" ASC, pv."createdAt" ASC
            )
            FROM public."PropertyVideo" pv
            WHERE pv."propertyId" = $1
          ),
          '[]'::json
        ) AS videos
      `,
      [id]
    );

    // --------------------------------------------------
    // PROCESS PROPERTY IMAGES
    // --------------------------------------------------

    property.images = (mediaResult.rows[0].images || []).map((image) => ({
      ...image,
      url: image.publicId
        ? getWatermarkedUrl(image.publicId, "image")
        : image.url,
    }));

    // --------------------------------------------------
    // PROCESS PROPERTY VIDEOS
    // --------------------------------------------------

    property.videos = (mediaResult.rows[0].videos || []).map((video) => ({
      ...video,
      url: video.publicId
        ? getWatermarkedUrl(video.publicId, "video")
        : video.url,
    }));

    // --------------------------------------------------
    // RETURN PROPERTY DETAILS
    // --------------------------------------------------

    return res.status(200).json({
      success: true,
      message: "Property details retrieved successfully.",
      property,
    });

  } catch (error) {
    console.error("Fetch property for editing error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve this property for editing.",
    });

  } finally {
    if (client) {
      client.release();
    }
  }
});



// ======================================================
// DELETE /api/properties/:id
// ARCHIVE PROPERTY
// Owner or authorized agent only
// ======================================================

router.delete("/:id", requireUserAuth, async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const userId = req.user?.id;
    const propertyId = req.params.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please sign in before archiving a property.",
      });
    }

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    // --------------------------------------------------
    // FIND AND LOCK PROPERTY
    // --------------------------------------------------

    const propertyResult = await client.query(
      `
      SELECT *
      FROM public."Property"
      WHERE "id" = $1
      FOR UPDATE
      `,
      [propertyId]
    );

    if (propertyResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Property not found.",
      });
    }

    const property = propertyResult.rows[0];

    // --------------------------------------------------
    // CHECK OWNER / AGENT AUTHORIZATION
    // --------------------------------------------------

    const hasManagementAccess = await canManageProperty(
      client,
      property,
      userId
    );

    if (!hasManagementAccess) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(403).json({
        success: false,
        message:
          "You are not authorized to archive this property. An active owner authorization is required.",
      });
    }

    // --------------------------------------------------
    // CHECK CURRENT STATUS
    // --------------------------------------------------

    if (property.status === "ARCHIVED") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "This property has already been archived.",
      });
    }

    // --------------------------------------------------
    // ARCHIVE PROPERTY
    // --------------------------------------------------

    await client.query(
      `
      UPDATE public."Property"
      SET
        "status" = 'ARCHIVED'::"PropertyStatus",
        "updatedAt" = NOW()
      WHERE "id" = $1
      `,
      [propertyId]
    );

    // --------------------------------------------------
    // COMMIT
    // --------------------------------------------------

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(200).json({
      success: true,
      message: "Property archived successfully.",
      property: {
        id: propertyId,
        title: property.title,
        status: "ARCHIVED",
      },
    });
  } catch (error) {
    if (transactionStarted && client) {
      await client.query("ROLLBACK").catch(() => { });
    }

    console.error("Archive property error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to archive this property. Please try again.",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
});





// OWNER-ONLY PROPERTY AVAILABILITY
router.patch("/:id/availability", requireUserAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { availabilityStatus } = req.body || {};

    const allowedStatuses = [
      "AVAILABLE",
      "RENTED",
      "SOLD",
      "UNAVAILABLE",
    ];

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please sign in.",
      });
    }

    if (!allowedStatuses.includes(availabilityStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid property availability status.",
      });
    }

    const result = await pool.query(
      `
      UPDATE public."Property"
      SET
        "availabilityStatus" = $1::"PropertyAvailabilityStatus",
        "availabilityUpdatedAt" = CASE
          WHEN "availabilityStatus"
            IS DISTINCT FROM $1::"PropertyAvailabilityStatus"
          THEN NOW()
          ELSE "availabilityUpdatedAt"
        END
      WHERE "id" = $2
        AND "ownerId" = $3
      RETURNING
        "id",
        "availabilityStatus"::text AS "availabilityStatus",
        "availabilityUpdatedAt"
      `,
      [availabilityStatus, id, userId]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Property not found or you are not its owner.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Property availability updated.",
      property: result.rows[0],
    });
  } catch (error) {
    console.error("Update property availability error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update property availability.",
    });
  }
});


// GET SINGLE PROPERTY BY ID

router.get("/my-listings", requireUserAuth, async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to view your listings.",
      });
    }

    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
    const offset = (page - 1) * limit;

    const allowedStatuses = [
      "PUBLISHED",
      "DRAFT",
      "REJECTED",
      "ARCHIVED",
      "PENDING_REVIEW",
    ];

    const status =
      typeof req.query.status === "string"
        ? req.query.status.trim().toUpperCase()
        : null;

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid listing status filter.",
      });
    }

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    const unifiedSql = `
      WITH unified AS (
        SELECT
          p."id"::text AS "id",
          p."id"::text AS "propertyId",
          p."title",
          p."slug",
          p."listingType"::text AS "listingType",
          p."status"::text AS "status",
          p."price",
          p."currency"::text AS "currency",
          p."pricePeriod"::text AS "pricePeriod",
          p."address",
          p."city",
          p."state",
          p."country",
          p."bedrooms",
          p."bathrooms",
          p."area",
          p."areaUnit"::text AS "areaUnit",
          p."rejectionReason",
          p."createdAt",
          p."updatedAt",
          p."publishedAt",
          p."availabilityStatus"::text AS "availabilityStatus",
          (p."ownerId" = $1) AS "isOwner",
          'OWNER_PROPERTY'::text AS "sourceType",
          COALESCE((
            SELECT json_agg(json_build_object(
              'id', pi."id",
              'url', pi."url",
              'publicId', pi."publicId",
              'altText', pi."altText",
              'position', pi."position"
            ) ORDER BY pi."position" ASC, pi."createdAt" ASC)
            FROM public."PropertyImage" pi
            WHERE pi."propertyId" = p."id"
          ), '[]'::json) AS "images",
          COALESCE((
            SELECT json_agg(json_build_object(
              'id', pv."id",
              'url', pv."url",
              'publicId', pv."publicId",
              'position', pv."position"
            ) ORDER BY pv."position" ASC, pv."createdAt" ASC)
            FROM public."PropertyVideo" pv
            WHERE pv."propertyId" = p."id"
          ), '[]'::json) AS "videos"
        FROM public."Property" p
        WHERE
          (
            p."ownerId" = $1
            OR EXISTS (
              SELECT 1
              FROM public."RepresentationAgreement" ra
              INNER JOIN public."AgentProfile" ap
                ON ap."id" = ra."agentProfileId"
              WHERE ra."propertyId" = p."id"
                AND ap."userId" = $1
                AND ap."id" = p."agentProfileId"
                AND ra."status" = 'ACTIVE'
                AND ra."revokedAt" IS NULL
                AND ra."endsAt" IS NOT NULL
                AND ra."endsAt" > NOW()
            )
          )

        UNION ALL

        SELECT
          r."id"::text AS "id",
          r."propertyId"::text AS "propertyId",
          r."title",
          r."slug",
          r."listingType"::text AS "listingType",
          r."status"::text AS "status",
          r."price",
          r."currency"::text AS "currency",
          r."pricePeriod"::text AS "pricePeriod",
          r."address",
          r."city",
          r."state",
          r."country",
          r."bedrooms",
          r."bathrooms",
          r."area",
          r."areaUnit"::text AS "areaUnit",
          r."rejectionReason",
          r."createdAt",
          r."updatedAt",
          r."publishedAt",
          NULL::text AS "availabilityStatus",
          FALSE AS "isOwner",
          'AGENT_REPOST'::text AS "sourceType",
          COALESCE((
            SELECT json_agg(json_build_object(
              'id', m."id",
              'url', m."url",
              'altText', m."altText",
              'position', m."position",
              'mediaType', m."mediaType"
            ) ORDER BY m."position" ASC, m."createdAt" ASC)
            FROM public."AgentPropertyRepostMedia" m
            WHERE m."repostId" = r."id"
          ), '[]'::json) AS "images",
          '[]'::json AS "videos"
        FROM public."AgentPropertyRepost" r
        INNER JOIN public."AgentProfile" ap
          ON ap."id" = r."agentProfileId"
        INNER JOIN public."RepresentationAgreement" ra
          ON ra."id" = r."agreementId"
          AND ra."propertyId" = r."propertyId"
          AND ra."agentProfileId" = r."agentProfileId"
        WHERE
          ap."userId" = $1
          AND ap."isVerified" = TRUE
          AND ap."verificationStatus" = 'VERIFIED'
          AND ra."status" = 'ACTIVE'
          AND ra."revokedAt" IS NULL
          AND ra."activatedAt" IS NOT NULL
          AND ra."startsAt" IS NOT NULL
          AND ra."startsAt" <= NOW()
          AND (ra."endsAt" IS NULL OR ra."endsAt" > NOW())
          AND ra."ownerAcceptedVersion" = ra."termsVersion"
          AND ra."agentAcceptedVersion" = ra."termsVersion"
      ),
      normalized AS (
        SELECT
          unified.*,
          CASE
            WHEN unified."sourceType" = 'AGENT_REPOST'
              AND unified."status" = 'APPROVED'
            THEN 'PUBLISHED'
            ELSE unified."status"
          END AS "displayStatus"
        FROM unified
      )
    `;

    const filters = [];
    const values = [userId];

    if (status) {
      values.push(status);
      filters.push(`"displayStatus" = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      filters.push(`(
        "title" ILIKE $${values.length}
        OR "address" ILIKE $${values.length}
        OR "city" ILIKE $${values.length}
        OR "state" ILIKE $${values.length}
        OR "country" ILIKE $${values.length}
      )`);
    }

    const filteredWhere = filters.length
      ? `WHERE ${filters.join(" AND ")}`
      : "";

    const [countResult, statsResult, listingResult] = await Promise.all([
      pool.query(
        `${unifiedSql}
         SELECT COUNT(*)::int AS total
         FROM normalized
         ${filteredWhere}`,
        values
      ),
      pool.query(
        `${unifiedSql}
         SELECT
           COUNT(*)::int AS "all",
           COUNT(*) FILTER (WHERE "displayStatus" = 'PUBLISHED')::int AS "PUBLISHED",
           COUNT(*) FILTER (WHERE "displayStatus" = 'DRAFT')::int AS "DRAFT",
           COUNT(*) FILTER (WHERE "displayStatus" = 'REJECTED')::int AS "REJECTED",
           COUNT(*) FILTER (WHERE "displayStatus" = 'ARCHIVED')::int AS "ARCHIVED",
           COUNT(*) FILTER (WHERE "displayStatus" = 'PENDING_REVIEW')::int AS "PENDING_REVIEW"
         FROM normalized`,
        [userId]
      ),
      pool.query(
        `${unifiedSql}
         SELECT *
         FROM normalized
         ${filteredWhere}
         ORDER BY "updatedAt" DESC NULLS LAST, "createdAt" DESC
         LIMIT $${values.length + 1}
         OFFSET $${values.length + 2}`,
        [...values, limit, offset]
      ),
    ]);

    console.table(
  listingResult.rows.map((listing) => ({
    id: listing.id,
    title: listing.title,
    sourceType: listing.sourceType,
    isOwner: listing.isOwner,
  }))
);

    const total = Number(countResult.rows[0]?.total || 0);

    const listings = listingResult.rows.map((listing) => {
      const isRepost = listing.sourceType === "AGENT_REPOST";

      return {
        ...listing,
        displayStatus: listing.displayStatus,
        images: (listing.images || []).map((media) => ({
          ...media,
          url:
            !isRepost && media.publicId
              ? getWatermarkedUrl(media.publicId, "image")
              : media.url,
        })),
        videos: (listing.videos || []).map((video) => ({
          id: video.id,
          position: video.position,
          url: video.publicId
            ? getWatermarkedUrl(video.publicId, "video")
            : video.url,
        })),
      };
    });

    const rawStats = statsResult.rows[0] || {};

    return res.status(200).json({
      success: true,
      listings,
      stats: {
        all: Number(rawStats.all || 0),
        PUBLISHED: Number(rawStats.PUBLISHED || 0),
        DRAFT: Number(rawStats.DRAFT || 0),
        REJECTED: Number(rawStats.REJECTED || 0),
        ARCHIVED: Number(rawStats.ARCHIVED || 0),
        PENDING_REVIEW: Number(rawStats.PENDING_REVIEW || 0),
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: offset + listings.length < total,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Load unified My Listings error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load your listings.",
    });
  }
});


router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Property ID is required.",
      });
    }

    const dbCheck = await pool.query(`
  SELECT
    current_database() AS database_name,
    current_schema() AS schema_name,
    to_regclass('public."PropertyVirtualTour"') AS tour_table
`);

    console.log("BACKEND DATABASE CHECK:", dbCheck.rows[0]);

    const result = await pool.query(
      `
      SELECT
        p.*,

        (
  SELECT EXISTS (
    SELECT 1
    FROM public."PropertyVirtualTour" pvt
    WHERE pvt."propertyId" = p."id"
      AND pvt."isEnabled" = TRUE
  )
) AS "hasVirtualTour",
        (
          SELECT json_build_object(
            'id', c.id,
            'name', c.name,
            'slug', c.slug,
            'logoUrl', CASE WHEN c."logoPath" IS NOT NULL THEN '/api/companies/public/' || c.slug || '/logo' ELSE NULL END
          )
          FROM public."CompanyPropertyAuthorization" a
          INNER JOIN public."Company" c ON c.id = a."companyId"
          WHERE a."propertyId" = p.id
            AND c.status = 'APPROVED'
            AND a.status = 'ACTIVE'
            AND a."authorizedAt" IS NOT NULL
            AND a."startsAt" IS NOT NULL AND a."startsAt" <= NOW()
            AND a."endsAt" IS NOT NULL AND a."endsAt" > NOW()
            AND a."revokedAt" IS NULL
            AND a."removedAt" IS NULL
            AND p."status" = 'PUBLISHED'::"PropertyStatus"
            AND p."availabilityStatus" = 'AVAILABLE'::"PropertyAvailabilityStatus"
            AND (
              (a.source = 'DIRECT_OWNER' AND a."representationAgreementId" IS NULL AND a."authorizedByUserId" = p."ownerId")
              OR
              (
                a.source = 'AGENT_REPRESENTATION'
                AND EXISTS (
                  SELECT 1
                  FROM public."RepresentationAgreement" ra
                  INNER JOIN public."AgentProfile" ap ON ap.id = ra."agentProfileId"
                  INNER JOIN public."CompanyMember" cm
                    ON cm."companyId" = a."companyId"
                   AND cm."userId" = a."requestedByUserId"
                   AND cm.role = 'OWNER'
                  WHERE ra.id = a."representationAgreementId"
                    AND ra."propertyId" = p.id
                    AND ap.id = p."agentProfileId"
                    AND ap."userId" = a."requestedByUserId"
                    AND ap."isVerified" = TRUE
                    AND ap."verificationStatus" = 'VERIFIED'
                    AND ra.status = 'ACTIVE'
                    AND ra."revokedAt" IS NULL
                    AND ra."activatedAt" IS NOT NULL
                    AND ra."startsAt" IS NOT NULL AND ra."startsAt" <= NOW()
                    AND ra."endsAt" IS NOT NULL AND ra."endsAt" > NOW()
                    AND ra."ownerAcceptedVersion" = ra."termsVersion"
                    AND ra."agentAcceptedVersion" = ra."termsVersion"
                )
              )
            )
          ORDER BY a."authorizedAt" DESC, a."createdAt" DESC
          LIMIT 1
        ) AS "authorizedCompany",


        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', pi."id",
                'url', pi."url",
                'publicId', pi."publicId",
                'altText', pi."altText",
                'position', pi."position"
              )
              ORDER BY pi."position" ASC, pi."createdAt" ASC
            )
            FROM "PropertyImage" pi
            WHERE pi."propertyId" = p."id"
          ),
          '[]'::json
        ) AS images,

        COALESCE(
  (
    SELECT json_agg(
      json_build_object(
        'id', pv."id",
        'url', pv."url",
        'publicId', pv."publicId",
        'position', pv."position"
      )
      ORDER BY pv."position" ASC, pv."createdAt" ASC
    )
    FROM public."PropertyVideo" pv
    WHERE pv."propertyId" = p."id"
  ),
  '[]'::json
) AS videos,

      json_build_object(
  'id', owner."id",
  'name', owner."name",
  'email', owner."email",
  'phone', owner."phone",
  'image', owner."image"
) AS owner,

        CASE
          WHEN agent."id" IS NOT NULL THEN
            json_build_object(
              'id', agent."id",
              'agencyName', agent."agencyName",
              'bio', agent."bio",
              'isVerified', agent."isVerified",
              'user', json_build_object(
                'id', agentUser."id",
                'name', agentUser."name",
                'email', agentUser."email",
                'phone', agentUser."phone",
                'image', agentUser."image"
              )
            )
          ELSE NULL
        END AS agent

      FROM "Property" p

      INNER JOIN "User" owner
        ON owner."id" = p."ownerId"

      LEFT JOIN "AgentProfile" agent
        ON agent."id" = p."agentProfileId"

      LEFT JOIN "User" agentUser
        ON agentUser."id" = agent."userId"

     WHERE
  (p."id" = $1 OR p."slug" = $1)
  AND (
    (
      p."status" = 'PUBLISHED'::"PropertyStatus"
      AND p."availabilityStatus" = 'AVAILABLE'::"PropertyAvailabilityStatus"
    )

    OR (
      $2::text IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public."AgentProfile" ap

        INNER JOIN public."RepresentationAgreement" ra
          ON ra."agentProfileId" = ap."id"

        WHERE
          ap."userId" = $2
          AND ra."propertyId" = p."id"
          AND ap."id" = p."agentProfileId"
          AND ra."status" = 'ACTIVE'
          AND ra."revokedAt" IS NULL
          AND ra."endsAt" IS NOT NULL
          AND ra."endsAt" > NOW()
      )
    )
  )

      LIMIT 1
      `,
      [id, req.user?.id || null]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Property not found or is not available.",
      });
    }

    const property = result.rows[0];

    property.images = (property.images || []).map((image) => ({
      id: image.id,
      altText: image.altText,
      position: image.position,
      url: image.publicId
        ? getWatermarkedUrl(image.publicId, "image")
        : image.url,
    }));

    property.videos = (property.videos || []).map((video) => ({
      id: video.id,
      position: video.position,
      url: video.publicId
        ? getWatermarkedUrl(video.publicId, "video")
        : video.url,
    }));

    return res.status(200).json({
      success: true,
      message: "Property retrieved successfully.",
      data: property,
    });
  } catch (error) {
    console.error("GET SINGLE PROPERTY ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve property details.",
    });
  }
});


// ======================================================
// MATTERPORT VIRTUAL TOUR MANAGEMENT
// All management routes require owner/agent authorization.
// ======================================================


// ------------------------------------------------------
// SAVE OR UPDATE A PROPERTY'S MATTERPORT TOUR
// PUT /api/properties/:id/virtual-tour
// ------------------------------------------------------

router.put(
  "/:id/virtual-tour",
  requireUserAuth,
  async (req, res) => {
    let client;

    try {
      const userId = req.user?.id;
      const propertyId = req.params.id;
      const { matterportUrl, isEnabled = true } = req.body || {};

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Please sign in.",
        });
      }

      if (typeof isEnabled !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "Invalid virtual-tour status.",
        });
      }

      if (isEnabled && !validateMatterportUrl(matterportUrl)) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid HTTPS Matterport tour URL.",
        });
      }

      client = await pool.connect();
      await client.query("BEGIN");

      const propertyResult = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        FOR UPDATE
        `,
        [propertyId]
      );

      if (!propertyResult.rowCount) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      }

      const property = propertyResult.rows[0];

      const authorized = await canManageProperty(
        client,
        property,
        userId
      );

      if (!authorized) {
        await client.query("ROLLBACK");

        return res.status(403).json({
          success: false,
          message: "You are not authorized to manage this property's virtual tour.",
        });
      }

      const existingResult = await client.query(
        `
        SELECT "id", "matterportUrl", "isEnabled"
        FROM public."PropertyVirtualTour"
        WHERE "propertyId" = $1
        FOR UPDATE
        `,
        [propertyId]
      );

      const existing = existingResult.rows[0] || null;

      // Preserve the existing URL when disabling a tour.
      const finalUrl = isEnabled
        ? matterportUrl.trim()
        : existing?.matterportUrl || matterportUrl?.trim() || null;

      if (!finalUrl) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message: "A Matterport URL is required.",
        });
      }

      const tourId = existing?.id || randomUUID();

      await client.query(
        `
        INSERT INTO public."PropertyVirtualTour" (
          "id",
          "propertyId",
          "matterportUrl",
          "isEnabled",
          "createdByUserId",
          "createdAt",
          "updatedAt"
        )
        VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
        ON CONFLICT ("propertyId")
        DO UPDATE SET
          "matterportUrl" = EXCLUDED."matterportUrl",
          "isEnabled" = EXCLUDED."isEnabled",
          "updatedAt" = NOW()
        `,
        [
          tourId,
          propertyId,
          finalUrl,
          isEnabled,
          userId,
        ]
      );

      const urlChanged =
        existing && existing.matterportUrl !== finalUrl;

      const tourDisabled = !isEnabled;

      // Invalidate outstanding access if the tour changes or is disabled.
      if (urlChanged || tourDisabled) {
        await client.query(
          `
          UPDATE public."PropertyTourSession"
          SET "revokedAt" = NOW()
          WHERE "propertyId" = $1
            AND "revokedAt" IS NULL
          `,
          [propertyId]
        );

        await client.query(
          `
          UPDATE public."PropertyTourPin"
          SET "revokedAt" = NOW()
          WHERE "propertyId" = $1
            AND "redeemedAt" IS NULL
            AND "revokedAt" IS NULL
          `,
          [propertyId]
        );
      }

      await client.query("COMMIT");

      return res.status(200).json({
        success: true,
        message: isEnabled
          ? "Matterport virtual tour saved successfully."
          : "Virtual tour disabled successfully.",
        tour: {
          propertyId,
          isEnabled,
        },
      });
    } catch (error) {
      if (client) {
        await client.query("ROLLBACK").catch(() => { });
      }

      console.error("Save Matterport tour error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to save the virtual tour.",
      });
    } finally {
      if (client) client.release();
    }
  }
);


// ------------------------------------------------------
// GENERATE A SINGLE-USE PROPERTY PIN
// POST /api/properties/:id/virtual-tour/pins
// ------------------------------------------------------

router.post(
  "/:id/virtual-tour/pins",
  requireUserAuth,
  async (req, res) => {
    let client;

    try {
      const userId = req.user?.id;
      const propertyId = req.params.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Please sign in.",
        });
      }

      if (!TOUR_PIN_SECRET) {
        throw new Error("TOUR_PIN_SECRET is not configured.");
      }

      client = await pool.connect();
      await client.query("BEGIN");

      const propertyResult = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        FOR UPDATE
        `,
        [propertyId]
      );

      if (!propertyResult.rowCount) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      }

      const property = propertyResult.rows[0];

      const authorized = await canManageProperty(
        client,
        property,
        userId
      );

      if (!authorized) {
        await client.query("ROLLBACK");

        return res.status(403).json({
          success: false,
          message: "You are not authorized to generate a PIN for this property.",
        });
      }

      const tourResult = await client.query(
        `
        SELECT "id"
        FROM public."PropertyVirtualTour"
        WHERE "propertyId" = $1
          AND "isEnabled" = TRUE
        LIMIT 1
        `,
        [propertyId]
      );

      if (!tourResult.rowCount) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message: "Configure and enable the Matterport tour before generating a PIN.",
        });
      }

      const pin = generateTourPin();
      const pinHash = getTourHash(`${propertyId}:${pin}`);
      const pinId = randomUUID();

      await client.query(
        `
        INSERT INTO public."PropertyTourPin" (
          "id",
          "propertyId",
          "pinHash",
          "createdByUserId",
          "createdAt",
          "expiresAt"
        )
        VALUES (
          $1,
          $2,
          $3,
          $4,
          NOW(),
          NOW() + INTERVAL '48 hours'
        )
        `,
        [pinId, propertyId, pinHash, userId]
      );

      await client.query("COMMIT");

      return res.status(201).json({
        success: true,
        message: "Virtual-tour PIN generated successfully.",
        pin: {
          id: pinId,
          code: pin,
          expiresInHours: TOUR_PIN_EXPIRY_HOURS,
        },
      });
    } catch (error) {
      if (client) {
        await client.query("ROLLBACK").catch(() => { });
      }

      console.error("Generate tour PIN error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to generate a virtual-tour PIN.",
      });
    } finally {
      if (client) client.release();
    }
  }
);


// ------------------------------------------------------

// ------------------------------------------------------
// GET NATIVE PANORAMA SCENES FOR EDITING
// GET /api/properties/:id/virtual-tour/scenes
// ------------------------------------------------------

router.get(
  "/:id/virtual-tour/scenes/:sceneId/image",
  requireUserAuth,
  async (req, res) => {
    let client;

    try {
      const userId = req.user?.id;
      const propertyId = req.params.id;
      const sceneId = req.params.sceneId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Authentication is required.",
        });
      }

      client = await pool.connect();

      const propertyResult = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        LIMIT 1
        `,
        [propertyId]
      );

      if (!propertyResult.rowCount) {
        return res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      }

      const authorized = await canManageProperty(
        client,
        propertyResult.rows[0],
        userId
      );

      if (!authorized) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to manage this property's virtual tour.",
        });
      }

      const tourResult = await client.query(
        `
        SELECT "tourManifest"
        FROM public."PropertyVirtualTour"
        WHERE "propertyId" = $1
        LIMIT 1
        `,
        [propertyId]
      );

      if (!tourResult.rowCount) {
        return res.status(404).json({
          success: false,
          message: "Virtual tour not found.",
        });
      }

      const rawManifest = tourResult.rows[0].tourManifest;
      const manifest =
        typeof rawManifest === "string"
          ? JSON.parse(rawManifest)
          : rawManifest;

      if (
        manifest?.type !== "PANORAMA" ||
        !Array.isArray(manifest.scenes)
      ) {
        return res.status(400).json({
          success: false,
          message: "This property does not have a native panorama tour.",
        });
      }

      const scene = manifest.scenes.find(
        (item) => item?.id === sceneId
      );

      if (!scene) {
        return res.status(404).json({
          success: false,
          message: "Panorama scene not found.",
        });
      }

      const publicId = scene.image?.publicId;
      const format = String(scene.image?.format || "").toLowerCase();

      if (
        typeof publicId !== "string" ||
        !publicId ||
        !["jpg", "jpeg", "png", "webp"].includes(format)
      ) {
        return res.status(404).json({
          success: false,
          message: "Panorama image is unavailable.",
        });
      }

      const expiresAt = Math.floor(Date.now() / 1000) + 300;

      const signedUrl = cloudinary.utils.private_download_url(
        publicId,
        format,
        {
          resource_type: "image",
          type: "authenticated",
          expires_at: expiresAt,
        }
      );

      const imageResponse = await fetch(signedUrl);

      if (!imageResponse.ok) {
        console.error(
          "Panorama preview image retrieval failed:",
          imageResponse.status
        );

        return res.status(502).json({
          success: false,
          message: "Unable to retrieve the panorama image.",
        });
      }

      const imageBuffer = Buffer.from(
        await imageResponse.arrayBuffer()
      );

      res.set({
        "Content-Type":
          imageResponse.headers.get("content-type") ||
          `image/${format === "jpg" ? "jpeg" : format}`,
        "Content-Length": String(imageBuffer.length),
        "Cache-Control": "private, no-store",
        Pragma: "no-cache",
        "X-Content-Type-Options": "nosniff",
      });

      return res.status(200).send(imageBuffer);
    } catch (error) {
      console.error("Get panorama preview image error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load the panorama preview.",
      });
    } finally {
      if (client) client.release();
    }
  }
);
router.get(
  "/:id/virtual-tour/scenes",
  requireUserAuth,
  async (req, res) => {
    let client;

    try {
      const userId = req.user?.id;
      const propertyId = req.params.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Authentication is required.",
        });
      }

      client = await pool.connect();

      const propertyResult = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        LIMIT 1
        `,
        [propertyId]
      );

      if (!propertyResult.rowCount) {
        return res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      }

      const authorized = await canManageProperty(
        client,
        propertyResult.rows[0],
        userId
      );

      if (!authorized) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to manage this property's virtual tour.",
        });
      }

      const tourResult = await client.query(
        `
        SELECT
          "tourManifest",
          "isEnabled"
        FROM public."PropertyVirtualTour"
        WHERE "propertyId" = $1
        LIMIT 1
        `,
        [propertyId]
      );

      if (!tourResult.rowCount) {
        return res.status(404).json({
          success: false,
          message: "No virtual tour has been uploaded for this property.",
        });
      }

      const tour = tourResult.rows[0];

      const manifest =
        typeof tour.tourManifest === "string"
          ? JSON.parse(tour.tourManifest)
          : tour.tourManifest;

      if (
        manifest?.type !== "PANORAMA" ||
        !Array.isArray(manifest.scenes)
      ) {
        return res.status(400).json({
          success: false,
          message: "This property does not have a native 360 panorama tour.",
        });
      }

      const scenes = manifest.scenes.map((scene) => ({
        id: scene.id,
        title: scene.title,
        width: scene.width,
        height: scene.height,
        initialView: {
          yaw: Number(scene.initialView?.yaw) || 0,
          pitch: Number(scene.initialView?.pitch) || 0,
          hfov: Number(scene.initialView?.hfov) || 100,
        },
        hotspots: Array.isArray(scene.hotspots)
          ? scene.hotspots
              .filter((hotspot) => hotspot?.type === "scene")
              .map((hotspot) => ({
                id: hotspot.id,
                targetSceneId: hotspot.targetSceneId || hotspot.sceneId,
                text: hotspot.text || "",
                yaw: Number(hotspot.yaw) || 0,
                pitch: Number(hotspot.pitch) || 0,
              }))
          : [],
      }));

      const sceneIds = scenes.map((scene) => scene.id);
      const validSceneIds = new Set(sceneIds);
      const savedSceneOrder = Array.isArray(manifest.sceneOrder)
        ? manifest.sceneOrder.filter(
            (id, index, order) =>
              validSceneIds.has(id) && order.indexOf(id) === index
          )
        : [];
      const sceneOrder = [
        ...savedSceneOrder,
        ...sceneIds.filter((id) => !savedSceneOrder.includes(id)),
      ];
      const startSceneId = validSceneIds.has(manifest.startSceneId)
        ? manifest.startSceneId
        : sceneOrder[0] || null;
      res.set({
        "Cache-Control": "private, no-store",
        Pragma: "no-cache",
      });

      return res.json({
        success: true,
        tour: {
          propertyId,
          type: "PANORAMA",
          isEnabled: tour.isEnabled === true,

          startSceneId,
          sceneOrder,
          scenes,
        },
      });
    } catch (error) {
      console.error("Get panorama scenes error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to retrieve panorama scenes.",
      });
    } finally {
      if (client) client.release();
    }
  }
);
// LIST PIN HISTORY
// GET /api/properties/:id/virtual-tour/pins
// ------------------------------------------------------

router.get(
  "/:id/virtual-tour/pins",
  requireUserAuth,
  async (req, res) => {
    let client;

    try {
      const userId = req.user?.id;
      const propertyId = req.params.id;

      client = await pool.connect();

      const propertyResult = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        LIMIT 1
        `,
        [propertyId]
      );

      if (!propertyResult.rowCount) {
        return res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      }

      const authorized = await canManageProperty(
        client,
        propertyResult.rows[0],
        userId
      );

      if (!authorized) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to view this property's PIN history.",
        });
      }

      const result = await client.query(
        `
        SELECT
          "id",
          "createdAt",
          "expiresAt",
          "redeemedAt",
          "revokedAt",
          CASE
            WHEN "revokedAt" IS NOT NULL THEN 'REVOKED'
            WHEN "redeemedAt" IS NOT NULL THEN 'USED'
            WHEN "expiresAt" <= NOW() THEN 'EXPIRED'
            ELSE 'ACTIVE'
          END AS "status"
        FROM public."PropertyTourPin"
        WHERE "propertyId" = $1
        ORDER BY "createdAt" DESC
        LIMIT 50
        `,
        [propertyId]
      );

      return res.json({
        success: true,
        pins: result.rows,
      });
    } catch (error) {
      console.error("List tour PINs error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to retrieve PIN history.",
      });
    } finally {
      if (client) client.release();
    }
  }
);


// ------------------------------------------------------
// REVOKE AN UNUSED PIN
// DELETE /api/properties/:id/virtual-tour/pins/:pinId
// ------------------------------------------------------

router.delete(
  "/:id/virtual-tour/pins/:pinId",
  requireUserAuth,
  async (req, res) => {
    let client;

    try {
      const userId = req.user?.id;
      const { id: propertyId, pinId } = req.params;

      client = await pool.connect();
      await client.query("BEGIN");

      const propertyResult = await client.query(
        `
        SELECT *
        FROM public."Property"
        WHERE "id" = $1
        FOR UPDATE
        `,
        [propertyId]
      );

      if (!propertyResult.rowCount) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      }

      const authorized = await canManageProperty(
        client,
        propertyResult.rows[0],
        userId
      );

      if (!authorized) {
        await client.query("ROLLBACK");

        return res.status(403).json({
          success: false,
          message: "You are not authorized to revoke this PIN.",
        });
      }

      const result = await client.query(
        `
        UPDATE public."PropertyTourPin"
        SET "revokedAt" = NOW()
        WHERE "id" = $1
          AND "propertyId" = $2
          AND "redeemedAt" IS NULL
          AND "revokedAt" IS NULL
        RETURNING "id"
        `,
        [pinId, propertyId]
      );

      if (!result.rowCount) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Unused PIN not found. It may already have been used, expired, or revoked.",
        });
      }

      await client.query("COMMIT");

      return res.json({
        success: true,
        message: "PIN revoked successfully.",
      });
    } catch (error) {
      if (client) {
        await client.query("ROLLBACK").catch(() => { });
      }

      console.error("Revoke tour PIN error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to revoke this PIN.",
      });
    } finally {
      if (client) client.release();
    }
  }
);



// ------------------------------------------------------
// BASIC FAILED-ATTEMPT LIMITER
// ------------------------------------------------------

// This is process-local. For a multi-instance production deployment,
// replace it with a shared Redis-backed rate limiter.
const tourPinAttempts = new Map();

function checkTourPinRateLimit(key) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxAttempts = 5;

  let record = tourPinAttempts.get(key);

  if (!record || now - record.startedAt > windowMs) {
    record = {
      startedAt: now,
      attempts: 0,
    };
  }

  if (record.attempts >= maxAttempts) {
    tourPinAttempts.set(key, record);
    return false;
  }

  record.attempts += 1;
  tourPinAttempts.set(key, record);

  return true;
}


// ------------------------------------------------------
// REDEEM A PROPERTY PIN
// POST /api/properties/:id/virtual-tour/redeem
// ------------------------------------------------------

router.post(
  "/:id/virtual-tour/redeem",
  async (req, res) => {
    let client;

    try {
      const propertyId = req.params.id;
      const pin = String(req.body?.pin || "").trim();

      if (!/^\d{6}$/.test(pin)) {
        return res.status(400).json({
          success: false,
          message: "Enter the six-digit virtual-tour PIN.",
        });
      }

      if (!TOUR_PIN_SECRET) {
        throw new Error("TOUR_PIN_SECRET is not configured.");
      }

      const ip =
        req.ip ||
        req.headers["x-forwarded-for"] ||
        "unknown";

      const rateKey = `${propertyId}:${ip}`;

      if (!checkTourPinRateLimit(rateKey)) {
        return res.status(429).json({
          success: false,
          message: "Too many incorrect attempts. Please try again in 15 minutes.",
        });
      }

      const pinHash = getTourHash(`${propertyId}:${pin}`);

      client = await pool.connect();
      await client.query("BEGIN");

      // Confirm that this property has an enabled tour.
      const tourResult = await client.query(
        `
        SELECT "matterportUrl", "tourStorageKey", "tourManifest"
        FROM public."PropertyVirtualTour"
        WHERE "propertyId" = $1
          AND "isEnabled" = TRUE
        LIMIT 1
        `,
        [propertyId]
      );

      if (!tourResult.rowCount) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "This property does not currently have an available virtual tour.",
        });
      }

      // Lock the matching PIN row. This makes redemption single-use,
      // including when two visitors submit it simultaneously.
      const pinResult = await client.query(
        `
        SELECT "id"
        FROM public."PropertyTourPin"
        WHERE "propertyId" = $1
          AND "pinHash" = $2
          AND "redeemedAt" IS NULL
          AND "revokedAt" IS NULL
          AND "expiresAt" > NOW()
        FOR UPDATE
        `,
        [propertyId, pinHash]
      );

      if (!pinResult.rowCount) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message: "This PIN is invalid, expired, or has already been used.",
        });
      }

      const pinId = pinResult.rows[0].id;

      // Re-check the tour after acquiring the PIN lock.
      const currentTourResult = await client.query(
        `
        SELECT "matterportUrl", "tourStorageKey", "tourManifest"
        FROM public."PropertyVirtualTour"
        WHERE "propertyId" = $1
          AND "isEnabled" = TRUE
        LIMIT 1
        `,
        [propertyId]
      );

      if (!currentTourResult.rowCount) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message: "This virtual tour is currently unavailable.",
        });
      }

      const sessionToken = generateTourSessionToken();
      const tokenHash = getTourHash(sessionToken);
      const sessionId = randomUUID();

      await client.query(
        `
        UPDATE public."PropertyTourPin"
        SET "redeemedAt" = NOW()
        WHERE "id" = $1
          AND "redeemedAt" IS NULL
        `,
        [pinId]
      );

      await client.query(
        `
        INSERT INTO public."PropertyTourSession" (
          "id",
          "propertyId",
          "pinId",
          "tokenHash",
          "createdAt",
          "expiresAt"
        )
        VALUES (
          $1,
          $2,
          $3,
          $4,
          NOW(),
          NOW() + INTERVAL '60 minutes'
        )
        `,
        [
          sessionId,
          propertyId,
          pinId,
          tokenHash,
        ]
      );

      await client.query("COMMIT");

      // Do not cache the session or Matterport URL.
      res.set({
        "Cache-Control": "private, no-store",
        Pragma: "no-cache",
      });

      return res.status(200).json({
        success: true,
        message: "PIN accepted. Your virtual tour is now available.",
        session: {
          token: sessionToken,
          expiresInMinutes: TOUR_SESSION_MINUTES,
          tourType: (() => {
            const manifest = currentTourResult.rows[0].tourManifest;
            const parsedManifest =
              typeof manifest === "string" ? JSON.parse(manifest) : manifest;

            if (parsedManifest?.type === "PANORAMA") return "PANORAMA";

            return currentTourResult.rows[0].tourStorageKey
              ? "MARZIPANO"
              : "MATTERPORT";
          })(),
          matterportUrl: currentTourResult.rows[0].matterportUrl,
        },
      });
    } catch (error) {
      if (client) {
        await client.query("ROLLBACK").catch(() => { });
      }

      console.error("Redeem virtual-tour PIN error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to verify this PIN. Please try again.",
      });
    } finally {
      if (client) client.release();
    }
  }
);


// ------------------------------------------------------
// VALIDATE AN ACTIVE TOUR SESSION
// GET /api/properties/:id/virtual-tour/session
// Authorization: Bearer <session token>
// ------------------------------------------------------

router.get(
  "/:id/virtual-tour/session",
  async (req, res) => {
    try {
      const propertyId = req.params.id;
      const token = getBearerToken(req);

      if (!token || token.length > 256) {
        return res.status(401).json({
          success: false,
          message: "A valid virtual-tour session is required.",
        });
      }

      if (!TOUR_PIN_SECRET) {
        throw new Error("TOUR_PIN_SECRET is not configured.");
      }

      const tokenHash = getTourHash(token);

      const result = await pool.query(
        `
        SELECT
          s."expiresAt",
          t."matterportUrl"
        FROM public."PropertyTourSession" s
        INNER JOIN public."PropertyVirtualTour" t
          ON t."propertyId" = s."propertyId"
        WHERE s."propertyId" = $1
          AND s."tokenHash" = $2
          AND s."revokedAt" IS NULL
          AND s."expiresAt" > NOW()
          AND t."isEnabled" = TRUE
        LIMIT 1
        `,
        [propertyId, tokenHash]
      );

      if (!result.rowCount) {
        return res.status(401).json({
          success: false,
          message: "Your virtual-tour session has expired or is no longer valid.",
        });
      }

      res.set({
        "Cache-Control": "private, no-store",
        Pragma: "no-cache",
      });

      return res.json({
        success: true,
        matterportUrl: result.rows[0].matterportUrl,
        expiresAt: result.rows[0].expiresAt,
      });
    } catch (error) {
      console.error("Validate virtual-tour session error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to validate your virtual-tour session.",
      });
    }
  }
);


module.exports = router;
