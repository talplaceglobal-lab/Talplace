const express = require("express");
const multer = require("multer");
const { randomUUID } = require("crypto");
const pool = require("../db/pool.cjs");
const cloudinary = require("../config/cloudinary.cjs");
const requireUserAuth = require("../middleware/requireUserAuth.cjs");
const sharp = require("sharp");
const ffmpeg = require("ffmpeg-static");
const { spawn } = require("child_process");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");

const router = express.Router();

// ======================================================
// AGENT REPOST MEDIA UPLOAD CONFIGURATION
// ======================================================

const REPOST_IMAGE_MAX_SIZE = 10 * 1024 * 1024;
const REPOST_VIDEO_MAX_SIZE = 100 * 1024 * 1024;

const repostMediaStorage = {
  _handleFile(req, file, cb) {
    const maxSize =
      file.fieldname === "images"
        ? REPOST_IMAGE_MAX_SIZE
        : file.fieldname === "video"
          ? REPOST_VIDEO_MAX_SIZE
          : 0;

    if (!maxSize) {
      return cb(new Error("Unsupported media field."));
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

    file.stream.once("error", (error) => {
      finish(error);
    });

    file.stream.once("end", () => {
      if (exceededLimit || file.stream.truncated) {
        return finish(
          new multer.MulterError("LIMIT_FILE_SIZE", file.fieldname)
        );
      }

      const buffer = Buffer.concat(chunks, size);

      finish(null, {
        buffer,
        size,
      });
    });
  },

  _removeFile(req, file, cb) {
    delete file.buffer;
    delete file.size;
    cb(null);
  },
};

const repostMediaUpload = multer({
  storage: repostMediaStorage,
  limits: {
    fileSize: REPOST_VIDEO_MAX_SIZE,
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
          ? "Only video files are allowed."
          : "Only JPEG, PNG, or WebP images are allowed."
      )
    );
  },
});

const handleRepostMediaUpload = (req, res, next) => {
  repostMediaUpload.fields([
    { name: "images", maxCount: 20 },
    { name: "video", maxCount: 1 },
  ])(req, res, (error) => {
    if (error) {
      const isTooLarge = error.code === "LIMIT_FILE_SIZE";

      const message = isTooLarge
        ? error.field === "images"
          ? "Each repost image must not exceed 10 MB."
          : "The repost video must not exceed 100 MB."
        : error.message || "Unable to process the uploaded media.";

      return res.status(isTooLarge ? 413 : 400).json({
        success: false,
        message,
      });
    }

    return next();
  });
};

const LOGO_PUBLIC_ID = process.env.CLOUDINARY_LOGO_PUBLIC_ID;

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
        throw new Error("Unable to retrieve the TALPLACE watermark.");
      }

      return Buffer.from(await response.arrayBuffer());
    })().catch((error) => {
      watermarkBufferPromise = null;
      throw error;
    });
  }

  return watermarkBufferPromise;
}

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

  if (!LOGO_PUBLIC_ID) {
    throw new Error("CLOUDINARY_LOGO_PUBLIC_ID is missing.");
  }

  const tempDir = await fs.mkdtemp(
    path.join(os.tmpdir(), "talplace-repost-video-")
  );

  const inputPath = path.join(tempDir, "original.mp4");
  const logoPath = path.join(tempDir, "watermark.png");
  const outputPath = path.join(tempDir, "watermarked.mp4");

  try {
    await fs.writeFile(inputPath, videoBuffer);

    const logoUrl = cloudinary.url(LOGO_PUBLIC_ID, {
      secure: true,
      resource_type: "image",
      type: "upload",
      format: "png",
    });

    const response = await fetch(logoUrl);

    if (!response.ok) {
      throw new Error("Unable to retrieve the TALPLACE watermark.");
    }

    await fs.writeFile(
      logoPath,
      Buffer.from(await response.arrayBuffer())
    );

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

function uploadRepostBuffer(buffer, resourceType, options = {}) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "talplace/agent-reposts",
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

async function deleteRepostCloudinaryAsset(
  publicId,
  resourceType,
  type
) {
  if (!publicId) return;

  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      type,
    });
  } catch (error) {
    console.error("Repost Cloudinary cleanup failed:", error.message);
  }
}

const PROPERTY_TYPES = [
  "HOUSE",
  "APARTMENT",
  "DUPLEX",
  "LAND",
  "COMMERCIAL",
  "OFFICE",
  "OTHER",
];

const LISTING_TYPES = ["SALE", "RENT", "SHORT_LET"];

function slugify(value) {
  return String(value || "property")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "property";
}

function parseAmenities(value) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return [];

  let amenities = value;

  if (typeof value === "string") {
    try {
      amenities = JSON.parse(value);
    } catch {
      throw new Error("Amenities must be a valid list.");
    }
  }

  if (!Array.isArray(amenities)) {
    throw new Error("Amenities must be a list.");
  }

  return [
    ...new Set(
      amenities
        .filter((item) => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ];
}

function requireAgent(req, res, next) {
  if (req.user?.role !== "AGENT") {
    return res.status(403).json({
      success: false,
      message: "Only verified agents can manage property reposts.",
    });
  }

  next();
}

/**
 * Finds a currently valid agreement belonging to this verified agent.
 * All repost operations use this same eligibility check.
 */
async function getAuthorizedProperty(propertyId, userId) {
  const result = await pool.query(
    `
    SELECT
      p.*,
      ap."id" AS "authorizedAgentProfileId",
      ra."id" AS "authorizedAgreementId"
    FROM public."Property" p
    INNER JOIN public."RepresentationAgreement" ra
      ON ra."propertyId" = p."id"
    INNER JOIN public."AgentProfile" ap
      ON ap."id" = ra."agentProfileId"
    WHERE p."id" = $1
      AND ap."userId" = $2
      AND ap."isVerified" = TRUE
      AND ap."verificationStatus" = 'VERIFIED'
      AND ra."status" = 'ACTIVE'
      AND ra."revokedAt" IS NULL
      AND ra."activatedAt" IS NOT NULL
      AND ra."startsAt" IS NOT NULL
      AND ra."startsAt" <= NOW()
      AND (
        ra."endsAt" IS NULL
        OR ra."endsAt" > NOW()
      )
      AND ra."ownerAcceptedVersion" = ra."termsVersion"
      AND ra."agentAcceptedVersion" = ra."termsVersion"
    ORDER BY ra."activatedAt" DESC
    LIMIT 1
    `,
    [propertyId, userId]
  );

  return result.rows[0] || null;
}

/**
 * Confirms that a repost belongs to this agent and that
 * its original representation agreement is still valid.
 */
async function getAgentRepost(repostId, userId) {
  const result = await pool.query(
    `
    SELECT
      r.*,
      ap."userId" AS "agentUserId",
      p."availabilityStatus"::text AS "originalAvailabilityStatus"
    FROM public."AgentPropertyRepost" r
    INNER JOIN public."Property" p
      ON p."id" = r."propertyId"
    INNER JOIN public."AgentProfile" ap
      ON ap."id" = r."agentProfileId"
    INNER JOIN public."RepresentationAgreement" ra
      ON ra."id" = r."agreementId"
      AND ra."propertyId" = r."propertyId"
      AND ra."agentProfileId" = r."agentProfileId"
    WHERE r."id" = $1
      AND ap."userId" = $2
      AND ap."isVerified" = TRUE
      AND ap."verificationStatus" = 'VERIFIED'
      AND ra."status" = 'ACTIVE'
      AND ra."revokedAt" IS NULL
      AND ra."activatedAt" IS NOT NULL
      AND ra."startsAt" IS NOT NULL
      AND ra."startsAt" <= NOW()
      AND (
        ra."endsAt" IS NULL
        OR ra."endsAt" > NOW()
      )
      AND ra."ownerAcceptedVersion" = ra."termsVersion"
      AND ra."agentAcceptedVersion" = ra."termsVersion"
    LIMIT 1
    `,
    [repostId, userId]
  );

  return result.rows[0] || null;
}

// ======================================================
// LOAD AN AUTHORIZED OWNER PROPERTY
// ======================================================

router.get(
  "/authorized/:propertyId",
  requireUserAuth,
  requireAgent,
  async (req, res) => {
    try {
      const property = await getAuthorizedProperty(
        req.params.propertyId,
        req.user.id
      );

      if (!property) {
        return res.status(403).json({
          success: false,
          message:
            "This property does not have a currently valid representation agreement for your verified agent account.",
        });
      }

      const [imagesResult, videosResult] = await Promise.all([
        pool.query(
          `
          SELECT
            "id",
            "url",
            "altText",
            "position"
          FROM public."PropertyImage"
          WHERE "propertyId" = $1
          ORDER BY "position" ASC, "createdAt" ASC
          `,
          [property.id]
        ),

        pool.query(
          `
          SELECT
            "id",
            "url",
            "position"
          FROM public."PropertyVideo"
          WHERE "propertyId" = $1
          ORDER BY "position" ASC, "createdAt" ASC
          `,
          [property.id]
        ),
      ]);

      return res.json({
        success: true,
        property: {
          id: property.id,
          title: property.title,
          description: property.description,
          type: property.type,
          listingType: property.listingType,
          price: property.price,
          currency: property.currency,
          address: property.address,
          city: property.city,
          state: property.state,
          country: property.country,
          bedrooms: property.bedrooms,
          bathrooms: property.bathrooms,
          toilets: property.toilets,
          parkingSpaces: property.parkingSpaces,
          area: property.area,
          areaUnit: property.areaUnit,
          furnished: property.furnished,
          pricePeriod: property.pricePeriod,
          yearBuilt: property.yearBuilt,
          amenities: property.amenities || [],
          priceNegotiable: property.priceNegotiable,
          isQuickSale: property.isQuickSale,
          images: imagesResult.rows,
          videos: videosResult.rows,
        },
        agreementId: property.authorizedAgreementId,
      });
    } catch (error) {
      console.error("Load authorized repost property error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load the authorized property.",
      });
    }
  }
);

// ======================================================
// CREATE A SEPARATE DRAFT FROM AN AUTHORIZED PROPERTY
// ======================================================

router.post(
  "/from-property/:propertyId",
  requireUserAuth,
  requireAgent,
  async (req, res) => {
    try {
      const property = await getAuthorizedProperty(
        req.params.propertyId,
        req.user.id
      );

      if (!property) {
        return res.status(403).json({
          success: false,
          message:
            "You need a currently active owner-approved agreement to create this repost.",
        });
      }

      if (property.availabilityStatus !== "AVAILABLE") {
        return res.status(409).json({
          success: false,
          message:
            "This property is no longer available for marketing, so a new agent repost cannot be created.",
        });
      }

      // Reuse an existing editable draft for this property/agreement.
      const existingDraft = await pool.query(
        `
        SELECT *
        FROM public."AgentPropertyRepost"
        WHERE "propertyId" = $1
          AND "agentProfileId" = $2
          AND "agreementId" = $3
          AND "status" IN ('DRAFT', 'REJECTED')
        ORDER BY "updatedAt" DESC
        LIMIT 1
        `,
        [
          property.id,
          property.authorizedAgentProfileId,
          property.authorizedAgreementId,
        ]
      );

      if (existingDraft.rowCount) {
        return res.json({
          success: true,
          message: "Your existing repost draft has been loaded.",
          repost: existingDraft.rows[0],
          existing: true,
        });
      }

      const repostId = randomUUID();
      const slug =
        `${slugify(property.title)}-${randomUUID().slice(0, 8)}`;

      const result = await pool.query(
        `
        INSERT INTO public."AgentPropertyRepost" (
          "id",
          "propertyId",
          "agentProfileId",
          "agreementId",
          "title",
          "slug",
          "description",
          "type",
          "listingType",
          "price",
          "currency",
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
          "pricePeriod",
          "yearBuilt",
          "amenities",
          "priceNegotiable",
          "isQuickSale",
          "status",
          "createdAt",
          "updatedAt"
        )
        VALUES (
          $1, $2, $3, $4,
          $5, $6, $7, $8, $9, $10,
          $11, $12, $13, $14, $15,
          $16, $17, $18, $19, $20,
          $21, $22, $23, $24, $25,
          $26, $27, 'DRAFT', NOW(), NOW()
        )
        RETURNING *
        `,
        [
          repostId,
          property.id,
          property.authorizedAgentProfileId,
          property.authorizedAgreementId,
          property.title,
          slug,
          property.description,
          property.type,
          property.listingType,
          property.price,
          property.currency,
          property.address,
          property.city,
          property.state,
          property.country,
          property.bedrooms,
          property.bathrooms,
          property.toilets,
          property.parkingSpaces,
          property.area,
          property.areaUnit,
          property.furnished,
          property.pricePeriod,
          property.yearBuilt,
          property.amenities || [],
          property.priceNegotiable,
          property.isQuickSale,
        ]
      );

      return res.status(201).json({
        success: true,
        message:
          "A separate agent repost draft has been created. The owner's original listing has not been changed.",
        repost: result.rows[0],
        existing: false,
      });
    } catch (error) {
      console.error("Create agent repost draft error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to create the repost draft.",
      });
    }
  }
);

// ======================================================

// ======================================================
// PUBLIC APPROVED AGENT REPOSTS
// ======================================================

// PUBLIC REPOST LIST
router.get("/public", async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 12)
    );
    const offset = (page - 1) * limit;

    const locationConditions = [];
    const locationValues = [];

    const requestedState =
      typeof req.query.state === "string" ? req.query.state.trim() : "";
    const requestedCity =
      typeof req.query.city === "string" ? req.query.city.trim() : "";

    if (requestedState) {
      locationValues.push(`%${requestedState}%`);
      locationConditions.push(
        `COALESCE(NULLIF(BTRIM(r."state"), ''), p."state") ILIKE $${locationValues.length}`
      );
    }

    if (requestedCity) {
      locationValues.push(`%${requestedCity}%`);
      locationConditions.push(
        `COALESCE(NULLIF(BTRIM(r."city"), ''), p."city") ILIKE $${locationValues.length}`
      );
    }

    const locationWhere = locationConditions.length
      ? `AND ${locationConditions.join(" AND ")}`
      : "";

    const countResult = await pool.query(
      `
      SELECT COUNT(*)::int AS total
      FROM public."AgentPropertyRepost" r
      INNER JOIN public."Property" p
        ON p."id" = r."propertyId"
        AND p."availabilityStatus" = 'AVAILABLE'::"PropertyAvailabilityStatus"
      WHERE r."status" = 'APPROVED'::"AgentPropertyRepostStatus"
        AND r."publishedAt" IS NOT NULL
        ${locationWhere}
      `,
      locationValues
    );

    const result = await pool.query(
      `
      SELECT
        r."id",
        r."slug",
        r."title",
        r."description",
        r."type"::text AS "type",
        r."listingType"::text AS "listingType",
        r."price",
        r."currency",
        r."address",
        COALESCE(NULLIF(BTRIM(r."city"), ''), p."city") AS "city",
        COALESCE(NULLIF(BTRIM(r."state"), ''), p."state") AS "state",
        COALESCE(NULLIF(BTRIM(r."country"), ''), p."country") AS "country",
        r."bedrooms",
        r."bathrooms",
        r."toilets",
        r."parkingSpaces",
        r."area",
        r."areaUnit",
        r."furnished",
        r."pricePeriod",
        r."yearBuilt",
        r."amenities",
        r."priceNegotiable",
        r."isQuickSale",
        r."publishedAt",
        r."createdAt",
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', m."id",
                'mediaType', m."mediaType",
                'url', m."url",
                'altText', m."altText",
                'position', m."position"
              )
              ORDER BY m."position" ASC, m."createdAt" ASC
            )
            FROM public."AgentPropertyRepostMedia" m
            WHERE m."repostId" = r."id"
          ),
          '[]'::json
        ) AS "media"
      FROM public."AgentPropertyRepost" r
      INNER JOIN public."Property" p
        ON p."id" = r."propertyId"
        AND p."availabilityStatus" = 'AVAILABLE'::"PropertyAvailabilityStatus"
      WHERE r."status" = 'APPROVED'::"AgentPropertyRepostStatus"
        AND r."publishedAt" IS NOT NULL
        ${locationWhere}
      ORDER BY r."publishedAt" DESC, r."createdAt" DESC
      LIMIT $${locationValues.length + 1}
      OFFSET $${locationValues.length + 2}
      `,
      [...locationValues, limit, offset]
    );
    const total = countResult.rows[0]?.total || 0;

    return res.json({
      success: true,
      reposts: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: offset + result.rows.length < total,
      },
    });
  } catch (error) {
    console.error("Public agent repost list error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load approved agent reposts.",
    });
  }
});

// PUBLIC REPOST DETAILS
router.get("/public/:id", async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        r."id",
        r."slug",
        r."title",
        r."description",
        r."type"::text AS "type",
        r."listingType"::text AS "listingType",
        r."price",
        r."currency",
        r."address",
        r."city",
        r."state",
        r."country",
        r."bedrooms",
        r."bathrooms",
        r."toilets",
        r."parkingSpaces",
        r."area",
        r."areaUnit",
        r."furnished",
        r."pricePeriod",
        r."yearBuilt",
        r."amenities",
        r."priceNegotiable",
        r."isQuickSale",
        r."publishedAt",
        r."createdAt",
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', m."id",
                'mediaType', m."mediaType",
                'url', m."url",
                'altText', m."altText",
                'position', m."position"
              )
              ORDER BY m."position" ASC, m."createdAt" ASC
            )
            FROM public."AgentPropertyRepostMedia" m
            WHERE m."repostId" = r."id"
          ),
          '[]'::json
        ) AS "media"
      FROM public."AgentPropertyRepost" r
      INNER JOIN public."Property" p
        ON p."id" = r."propertyId"
        AND p."availabilityStatus" = 'AVAILABLE'::"PropertyAvailabilityStatus"
      WHERE r."id" = $1
        AND r."status" = 'APPROVED'::"AgentPropertyRepostStatus"
        AND r."publishedAt" IS NOT NULL
      LIMIT 1
      `,
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Approved repost not found.",
      });
    }

    return res.json({
      success: true,
      repost: result.rows[0],
    });
  } catch (error) {
    console.error("Public agent repost details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load this approved repost.",
    });
  }
});


// ======================================================
// LOAD THE LOGGED-IN AGENT'S OWN REPOSTS
// GET /api/agent-reposts/mine
// ======================================================

router.get(
  "/mine",
  requireUserAuth,
  requireAgent,
  async (req, res) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Please sign in to view your reposts.",
        });
      }

      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
      const limit = Math.min(
        50,
        Math.max(1, Number.parseInt(req.query.limit, 10) || 12)
      );
      const offset = (page - 1) * limit;

      const allowedStatuses = [
        "DRAFT",
        "PENDING_REVIEW",
        "APPROVED",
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
          message: "Invalid repost status filter.",
        });
      }

      const search =
        typeof req.query.search === "string"
          ? req.query.search.trim()
          : "";

      const values = [userId];

      const conditions = [
        `ap."userId" = $1`,
        `ap."isVerified" = TRUE`,
        `ap."verificationStatus" = 'VERIFIED'`,
        `ra."status" = 'ACTIVE'`,
        `ra."revokedAt" IS NULL`,
        `ra."activatedAt" IS NOT NULL`,
        `ra."startsAt" IS NOT NULL`,
        `ra."startsAt" <= NOW()`,
        `(ra."endsAt" IS NULL OR ra."endsAt" > NOW())`,
        `ra."ownerAcceptedVersion" = ra."termsVersion"`,
        `ra."agentAcceptedVersion" = ra."termsVersion"`,
      ];

      if (status) {
        values.push(status);
        conditions.push(`r."status"::text = $${values.length}`);
      }

      if (search) {
        values.push(`%${search}%`);
        const placeholder = `$${values.length}`;

        conditions.push(`(
          r."title" ILIKE ${placeholder}
          OR r."address" ILIKE ${placeholder}
          OR r."city" ILIKE ${placeholder}
          OR r."state" ILIKE ${placeholder}
        )`);
      }

      const whereClause = conditions.join(" AND ");

      const countResult = await pool.query(
        `
        SELECT COUNT(*)::int AS total
        FROM public."AgentPropertyRepost" r
        INNER JOIN public."AgentProfile" ap
          ON ap."id" = r."agentProfileId"
        INNER JOIN public."RepresentationAgreement" ra
          ON ra."id" = r."agreementId"
          AND ra."propertyId" = r."propertyId"
          AND ra."agentProfileId" = r."agentProfileId"
        WHERE ${whereClause}
        `,
        values
      );

      const statsResult = await pool.query(
        `
        SELECT
          COUNT(*)::int AS "all",
          COUNT(*) FILTER (WHERE r."status" = 'APPROVED')::int AS "APPROVED",
          COUNT(*) FILTER (WHERE r."status" = 'DRAFT')::int AS "DRAFT",
          COUNT(*) FILTER (WHERE r."status" = 'PENDING_REVIEW')::int AS "PENDING_REVIEW",
          COUNT(*) FILTER (WHERE r."status" = 'REJECTED')::int AS "REJECTED",
          COUNT(*) FILTER (WHERE r."status" = 'ARCHIVED')::int AS "ARCHIVED"
        FROM public."AgentPropertyRepost" r
        INNER JOIN public."AgentProfile" ap
          ON ap."id" = r."agentProfileId"
        INNER JOIN public."RepresentationAgreement" ra
          ON ra."id" = r."agreementId"
          AND ra."propertyId" = r."propertyId"
          AND ra."agentProfileId" = r."agentProfileId"
        WHERE ${conditions.slice(0, 11).join(" AND ")}
        `,
        [userId]
      );

      const result = await pool.query(
        `
        SELECT
          r."id",
          r."propertyId",
          r."agentProfileId",
          r."agreementId",
          r."title",
          r."slug",
          r."description",
          r."type" AS "propertyType",
          r."listingType",
          r."price",
          r."currency",
          r."address",
          r."city",
          r."state",
          r."country",
          r."bedrooms",
          r."bathrooms",
          r."toilets",
          r."parkingSpaces",
          r."area",
          r."areaUnit",
          r."furnished",
          r."pricePeriod",
          r."amenities",
          r."status",
          r."rejectionReason",
          r."publishedAt",
          r."createdAt",
          r."updatedAt",
          'AGENT_REPOST' AS "sourceType",
          COALESCE(
            (
              SELECT json_agg(
                json_build_object(
                  'id', m."id",
                  'mediaType', m."mediaType",
                  'url', m."url",
                  'altText', m."altText",
                  'position', m."position"
                )
                ORDER BY m."position" ASC, m."createdAt" ASC
              )
              FROM public."AgentPropertyRepostMedia" m
              WHERE m."repostId" = r."id"
            ),
            '[]'::json
          ) AS "images"
        FROM public."AgentPropertyRepost" r
        INNER JOIN public."AgentProfile" ap
          ON ap."id" = r."agentProfileId"
        INNER JOIN public."RepresentationAgreement" ra
          ON ra."id" = r."agreementId"
          AND ra."propertyId" = r."propertyId"
          AND ra."agentProfileId" = r."agentProfileId"
        WHERE ${whereClause}
        ORDER BY r."updatedAt" DESC
        LIMIT $${values.length + 1}
        OFFSET $${values.length + 2}
        `,
        [...values, limit, offset]
      );

      return res.json({
        success: true,
        reposts: result.rows,
        stats: statsResult.rows[0] || {},
        pagination: {
          page,
          limit,
          total: Number(countResult.rows[0]?.total || 0),
          totalPages: Math.ceil(
            Number(countResult.rows[0]?.total || 0) / limit
          ),
          hasNextPage:
            offset + result.rows.length <
            Number(countResult.rows[0]?.total || 0),
          hasPreviousPage: page > 1,
        },
      });
    } catch (error) {
      console.error("Load agent's own reposts error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load your agent reposts.",
      });
    }
  }
);
// LOAD ONE AGENT REPOST DRAFT
// ======================================================

router.get(
  "/:id",
  requireUserAuth,
  requireAgent,
  async (req, res) => {
    try {
      const repost = await getAgentRepost(req.params.id, req.user.id);

      if (!repost) {
        return res.status(404).json({
          success: false,
          message:
            "Repost not found, or its representation authorization is no longer active.",
        });
      }

      const mediaResult = await pool.query(
        `
        SELECT
          "id",
          "mediaType",
          "url",
          "altText",
          "position"
        FROM public."AgentPropertyRepostMedia"
        WHERE "repostId" = $1
        ORDER BY "position" ASC, "createdAt" ASC
        `,
        [repost.id]
      );

      return res.json({
        success: true,
        repost: {
          ...repost,
          media: mediaResult.rows,
        },
      });
    } catch (error) {
      console.error("Load agent repost error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load this repost.",
      });
    }
  }
);

// ======================================================
// UPDATE THE AGENT'S SEPARATE DRAFT
// ======================================================

router.put(
  "/:id",
  requireUserAuth,
  requireAgent,
  async (req, res) => {
    try {
      const repost = await getAgentRepost(req.params.id, req.user.id);

      if (!repost) {
        return res.status(404).json({
          success: false,
          message: "Repost not found or authorization is no longer active.",
        });
      }

      if (repost.originalAvailabilityStatus !== "AVAILABLE") {
        return res.status(409).json({
          success: false,
          message:
            "The original property is no longer available. You can view this repost, but cannot edit or continue marketing it.",
        });
      }

      if (!["DRAFT", "REJECTED"].includes(repost.status)) {
        return res.status(409).json({
          success: false,
          message:
            "Only draft or rejected reposts can be edited. A submitted repost cannot be changed while it is under review.",
        });
      }

      const body = req.body || {};
      const field = (name) =>
        Object.prototype.hasOwnProperty.call(body, name)
          ? body[name]
          : repost[name];

      const title = String(field("title") || "").trim();
      const description = String(field("description") || "").trim();
      const type = field("type");
      const listingType = field("listingType");
      const price = Number(field("price"));
      const address = String(field("address") || "").trim();
      const city = String(field("city") || "").trim();
      const state = String(field("state") || "").trim();
      const country = String(field("country") || "").trim();

      if (
        !title ||
        !description ||
        !address ||
        !city ||
        !state ||
        !country
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Title, description, address, city, state and country are required.",
        });
      }

      if (!PROPERTY_TYPES.includes(type)) {
        return res.status(400).json({
          success: false,
          message: "Select a valid property type.",
        });
      }

      if (!LISTING_TYPES.includes(listingType)) {
        return res.status(400).json({
          success: false,
          message: "Select a valid listing type.",
        });
      }

      if (!Number.isFinite(price) || price <= 0) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid property price.",
        });
      }

      const amenities = parseAmenities(field("amenities"));
      const nextSlug =
        title === repost.title
          ? repost.slug
          : `${slugify(title)}-${randomUUID().slice(0, 8)}`;

      const result = await pool.query(
        `
        UPDATE public."AgentPropertyRepost"
        SET
          "title" = $1,
          "slug" = $2,
          "description" = $3,
          "type" = $4,
          "listingType" = $5,
          "price" = $6,
          "currency" = $7,
          "address" = $8,
          "city" = $9,
          "state" = $10,
          "country" = $11,
          "bedrooms" = $12,
          "bathrooms" = $13,
          "toilets" = $14,
          "parkingSpaces" = $15,
          "area" = $16,
          "areaUnit" = $17,
          "furnished" = $18,
          "pricePeriod" = $19,
          "yearBuilt" = $20,
          "amenities" = $21,
          "priceNegotiable" = $22,
          "isQuickSale" = $23,
          "status" = 'DRAFT',
          "submittedAt" = NULL,
          "reviewedAt" = NULL,
          "reviewedById" = NULL,
          "rejectionReason" = NULL,
          "publishedAt" = NULL,
          "updatedAt" = NOW()
        WHERE "id" = $24
        RETURNING *
        `,
        [
          title,
          nextSlug,
          description,
          type,
          listingType,
          price,
          field("currency"),
          address,
          city,
          state,
          country,
          field("bedrooms"),
          field("bathrooms"),
          field("toilets"),
          field("parkingSpaces"),
          field("area"),
          field("areaUnit"),
          field("furnished"),
          field("pricePeriod"),
          field("yearBuilt"),
          amenities === undefined ? repost.amenities : amenities,
          field("priceNegotiable"),
          field("isQuickSale"),
          repost.id,
        ]
      );

      return res.json({
        success: true,
        message: "Your separate agent repost draft has been saved.",
        repost: result.rows[0],
      });
    } catch (error) {
      console.error("Update agent repost error:", error);

      return res.status(400).json({
        success: false,
        message: error.message || "Unable to save this repost.",
      });
    }
  }
);

// ======================================================
// SUBMIT THE REPOST FOR ADMIN REVIEW
// ======================================================

router.post(
  "/:id/submit",
  requireUserAuth,
  requireAgent,
  async (req, res) => {
    try {
      const repost = await getAgentRepost(req.params.id, req.user.id);

      if (!repost) {
        return res.status(404).json({
          success: false,
          message: "Repost not found or authorization is no longer active.",
        });
      }

      if (repost.originalAvailabilityStatus !== "AVAILABLE") {
        return res.status(409).json({
          success: false,
          message:
            "The original property is no longer available. You can view this repost, but cannot edit or continue marketing it.",
        });
      }

      if (!["DRAFT", "REJECTED"].includes(repost.status)) {
        return res.status(409).json({
          success: false,
          message: "This repost cannot be submitted in its current status.",
        });
      }

      const mediaResult = await pool.query(
        `
        SELECT COUNT(*)::INTEGER AS "mediaCount"
        FROM public."AgentPropertyRepostMedia"
        WHERE "repostId" = $1
          AND "mediaType" = 'IMAGE'
        `,
        [repost.id]
      );

      if (mediaResult.rows[0].mediaCount < 1) {
        return res.status(400).json({
          success: false,
          message:
            "Upload at least one image to your repost before submitting it for review.",
        });
      }

      const result = await pool.query(
        `
        UPDATE public."AgentPropertyRepost"
        SET
          "status" = 'PENDING_REVIEW',
          "submittedAt" = NOW(),
          "reviewedAt" = NULL,
          "reviewedById" = NULL,
          "rejectionReason" = NULL,
          "publishedAt" = NULL,
          "updatedAt" = NOW()
        WHERE "id" = $1
        RETURNING *
        `,
        [repost.id]
      );

      return res.json({
        success: true,
        message: "Your repost has been submitted for admin review.",
        repost: result.rows[0],
      });
    } catch (error) {
      console.error("Submit agent repost error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to submit this repost for review.",
      });
    }
  }
);


// ======================================================
// UPLOAD MEDIA TO THE AGENT'S SEPARATE REPOST
// ======================================================

router.post(
  "/:id/media",
  requireUserAuth,
  requireAgent,
  handleRepostMediaUpload,
  async (req, res) => {
    const uploadedAssets = [];

    try {
      const repost = await getAgentRepost(req.params.id, req.user.id);

      if (!repost) {
        return res.status(404).json({
          success: false,
          message: "Repost not found or authorization is no longer active.",
        });
      }

      if (repost.originalAvailabilityStatus !== "AVAILABLE") {
        return res.status(409).json({
          success: false,
          message:
            "The original property is no longer available. You can view this repost, but cannot edit or continue marketing it.",
        });
      }

      if (!["DRAFT", "REJECTED"].includes(repost.status)) {
        return res.status(409).json({
          success: false,
          message: "Media can only be changed on a draft or rejected repost.",
        });
      }

      const images = req.files?.images || [];
      const videos = req.files?.video || [];

      if (!images.length && !videos.length) {
        return res.status(400).json({
          success: false,
          message: "Select at least one image or video to upload.",
        });
      }

      const existingResult = await pool.query(
        `
        SELECT
          COUNT(*) FILTER (
            WHERE "mediaType" = 'IMAGE'
          )::INTEGER AS "imageCount",
          COUNT(*) FILTER (
            WHERE "mediaType" = 'VIDEO'
          )::INTEGER AS "videoCount",
          COALESCE(MAX("position"), -1)::INTEGER AS "maxPosition"
        FROM public."AgentPropertyRepostMedia"
        WHERE "repostId" = $1
        `,
        [repost.id]
      );

      const existing = existingResult.rows[0];

      if (existing.imageCount + images.length > 20) {
        return res.status(400).json({
          success: false,
          message: "A repost can contain a maximum of 20 images.",
        });
      }

      if (existing.videoCount + videos.length > 1) {
        return res.status(400).json({
          success: false,
          message: "A repost can contain a maximum of one video.",
        });
      }

      const mediaRecords = [];
      let position = existing.maxPosition + 1;

      // Upload images as separate private originals and public watermarked copies.
      for (const file of images) {
        const privateAsset = await uploadRepostBuffer(
          file.buffer,
          "image",
          { type: "authenticated" }
        );

        uploadedAssets.push({
          publicId: privateAsset.public_id,
          resourceType: "image",
          type: "authenticated",
        });

        const watermarkedBuffer = await createWatermarkedImage(file.buffer);

        const publicAsset = await uploadRepostBuffer(
          watermarkedBuffer,
          "image",
          {
            type: "upload",
            format: "jpg",
          }
        );

        uploadedAssets.push({
          publicId: publicAsset.public_id,
          resourceType: "image",
          type: "upload",
        });

        mediaRecords.push({
          mediaType: "IMAGE",
          url: publicAsset.secure_url || publicAsset.url,
          publicId: publicAsset.public_id,
          privatePublicId: privateAsset.public_id,
          privateFormat: privateAsset.format || null,
          altText: file.originalname || null,
          position: position++,
        });
      }

      // Upload an optional video as a private original and public watermarked copy.
      for (const file of videos) {
        const privateAsset = await uploadRepostBuffer(
          file.buffer,
          "video",
          { type: "authenticated" }
        );

        uploadedAssets.push({
          publicId: privateAsset.public_id,
          resourceType: "video",
          type: "authenticated",
        });

        const watermarkedBuffer = await createWatermarkedVideo(file.buffer);

        const publicAsset = await uploadRepostBuffer(
          watermarkedBuffer,
          "video",
          {
            type: "upload",
            format: "mp4",
          }
        );

        uploadedAssets.push({
          publicId: publicAsset.public_id,
          resourceType: "video",
          type: "upload",
        });

        mediaRecords.push({
          mediaType: "VIDEO",
          url: publicAsset.secure_url || publicAsset.url,
          publicId: publicAsset.public_id,
          privatePublicId: privateAsset.public_id,
          privateFormat: privateAsset.format || null,
          altText: file.originalname || null,
          position: position++,
        });
      }

      // Insert the new media records together.
      const client = await pool.connect();

      try {
        await client.query("BEGIN");

        // Recheck that the repost is still editable before saving media.
        const statusResult = await client.query(
          `
          SELECT "status"
          FROM public."AgentPropertyRepost"
          WHERE "id" = $1
          FOR UPDATE
          `,
          [repost.id]
        );

        const currentStatus = statusResult.rows[0]?.status;

        if (!["DRAFT", "REJECTED"].includes(currentStatus)) {
          throw new Error(
            "This repost is no longer editable. Please reload it."
          );
        }

        for (const media of mediaRecords) {
          await client.query(
            `
            INSERT INTO public."AgentPropertyRepostMedia" (
              "id",
              "repostId",
              "mediaType",
              "url",
              "publicId",
              "privatePublicId",
              "privateFormat",
              "altText",
              "position",
              "createdAt"
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
            `,
            [
              randomUUID(),
              repost.id,
              media.mediaType,
              media.url,
              media.publicId,
              media.privatePublicId,
              media.privateFormat,
              media.altText,
              media.position,
            ]
          );
        }

        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }

      return res.status(201).json({
        success: true,
        message: "Repost media uploaded successfully.",
        media: mediaRecords.map((media) => ({
          mediaType: media.mediaType,
          url: media.url,
          altText: media.altText,
          position: media.position,
        })),
      });
    } catch (error) {
      // Remove newly uploaded Cloudinary assets if the database save fails.
      await Promise.allSettled(
        uploadedAssets.map((asset) =>
          deleteRepostCloudinaryAsset(
            asset.publicId,
            asset.resourceType,
            asset.type
          )
        )
      );

      console.error("Agent repost media upload error:", error);

      return res.status(400).json({
        success: false,
        message: error.message || "Unable to upload repost media.",
      });
    }
  }
);


// ======================================================
// SECURE DOWNLOAD OF THE AGENT'S PRIVATE REPOST ORIGINAL
// ======================================================

router.get(
  "/:id/media/:mediaId/download",
  requireUserAuth,
  requireAgent,
  async (req, res) => {
    try {
      // Confirm ownership and that the representation agreement is still active.
      const repost = await getAgentRepost(req.params.id, req.user.id);

      if (!repost) {
        return res.status(403).json({
          success: false,
          message:
            "You no longer have an active authorization to download this repost media.",
        });
      }

      const mediaResult = await pool.query(
        `
        SELECT
          "id",
          "mediaType",
          "privatePublicId",
          "privateFormat"
        FROM public."AgentPropertyRepostMedia"
        WHERE "id" = $1
          AND "repostId" = $2
        LIMIT 1
        `,
        [req.params.mediaId, repost.id]
      );

      const media = mediaResult.rows[0];

      if (!media || !media.privatePublicId) {
        return res.status(404).json({
          success: false,
          message: "The original media file was not found.",
        });
      }

      if (!media.privateFormat) {
        return res.status(409).json({
          success: false,
          message:
            "The original media format is unavailable. Please contact support.",
        });
      }

      const resourceType =
        media.mediaType === "VIDEO" ? "video" : "image";

      // Generate a temporary authenticated Cloudinary download URL.
      const downloadUrl = cloudinary.utils.private_download_url(
        media.privatePublicId,
        media.privateFormat,
        {
          resource_type: resourceType,
          type: "authenticated",
          attachment: true,
          expires_at: Math.floor(Date.now() / 1000) + 300,
        }
      );

      res.setHeader("Cache-Control", "no-store, private");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("X-Content-Type-Options", "nosniff");

      return res.redirect(302, downloadUrl);
    } catch (error) {
      console.error("Agent repost original download error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to download this original media file.",
      });
    }
  }
);

// ======================================================
// DELETE MEDIA FROM THE AGENT'S SEPARATE REPOST
// ======================================================

router.delete(
  "/:id/media/:mediaId",
  requireUserAuth,
  requireAgent,
  async (req, res) => {
    try {
      const repost = await getAgentRepost(req.params.id, req.user.id);

      if (!repost) {
        return res.status(404).json({
          success: false,
          message: "Repost not found or authorization is no longer active.",
        });
      }

      if (repost.originalAvailabilityStatus !== "AVAILABLE") {
        return res.status(409).json({
          success: false,
          message:
            "The original property is no longer available. You can view this repost, but cannot edit or continue marketing it.",
        });
      }

      if (!["DRAFT", "REJECTED"].includes(repost.status)) {
        return res.status(409).json({
          success: false,
          message: "Media can only be removed from a draft or rejected repost.",
        });
      }

      const result = await pool.query(
        `
        DELETE FROM public."AgentPropertyRepostMedia"
        WHERE "id" = $1
          AND "repostId" = $2
        RETURNING
          "mediaType",
          "publicId",
          "privatePublicId"
        `,
        [req.params.mediaId, repost.id]
      );

      if (!result.rowCount) {
        return res.status(404).json({
          success: false,
          message: "Repost media was not found.",
        });
      }

      const media = result.rows[0];
      const resourceType =
        media.mediaType === "VIDEO" ? "video" : "image";

      await Promise.all([
        deleteRepostCloudinaryAsset(
          media.publicId,
          resourceType,
          "upload"
        ),
        deleteRepostCloudinaryAsset(
          media.privatePublicId,
          resourceType,
          "authenticated"
        ),
      ]);

      return res.json({
        success: true,
        message: "Media removed from your repost.",
      });
    } catch (error) {
      console.error("Delete agent repost media error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to remove this repost media.",
      });
    }
  }
);




// ======================================================
// SECURE DOWNLOAD OF AN AGENT'S PRIVATE REPOST MEDIA
// ======================================================

router.get(
  "/:id/media/:mediaId/download",
  requireUserAuth,
  requireAgent,
  async (req, res) => {
    try {
      // Verify the agent still has a valid agreement.
      const repost = await getAgentRepost(
        req.params.id,
        req.user.id
      );

      if (!repost) {
        return res.status(403).json({
          success: false,
          message:
            "You no longer have valid authorization to access this repost.",
        });
      }

      // Retrieve private Cloudinary details only on the server.
      const mediaResult = await pool.query(
        `
        SELECT
          "mediaType",
          "privatePublicId",
          "privateFormat"
        FROM public."AgentPropertyRepostMedia"
        WHERE "id" = $1
          AND "repostId" = $2
        LIMIT 1
        `,
        [req.params.mediaId, repost.id]
      );

      const media = mediaResult.rows[0];

      if (!media || !media.privatePublicId) {
        return res.status(404).json({
          success: false,
          message: "Private original media was not found.",
        });
      }

      const resourceType =
        media.mediaType === "VIDEO" ? "video" : "image";

      const format = media.privateFormat || (
        resourceType === "video" ? "mp4" : "jpg"
      );

      // Generate a temporary signed download URL.
      const expiresAt = Math.floor(Date.now() / 1000) + 300;

      const downloadUrl =
        cloudinary.utils.private_download_url(
          media.privatePublicId,
          format,
          {
            resource_type: resourceType,
            type: "authenticated",
            attachment: true,
            expires_at: expiresAt,
          }
        );

      res.set({
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        Pragma: "no-cache",
        Expires: "0",
      });

      return res.redirect(302, downloadUrl);
    } catch (error) {
      console.error("Agent repost original download error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to download the original media.",
      });
    }
  }
);

module.exports = router;
