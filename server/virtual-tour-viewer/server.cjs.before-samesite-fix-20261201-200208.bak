
require("dotenv").config({
  path: require("path").resolve(__dirname, "../../.env.local"),
});

const express = require("express");
const path = require("path");
const crypto = require("crypto");
const mime = require("mime-types");
const { Readable } = require("stream");

const pool = require("../db/pool.cjs");
const cloudinary = require("../config/cloudinary.cjs");

const app = express();

const PORT = process.env.PORT || process.env.TOUR_VIEWER_PORT || 5001;
const TOUR_PIN_SECRET = process.env.TOUR_PIN_SECRET;

// =====================================================
// SECURITY SETTINGS
// =====================================================

app.disable("x-powered-by");

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

// Allow requests from the TALPLACE frontend.
const allowedOrigins = [
  process.env.FRONTEND_URL,
  "http://localhost:3000",
  "http://127.0.0.1:3000",
].filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Vary", "Origin");
  }

  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Authorization, Content-Type"
    );
    return res.status(204).end();
  }

  next();
});

// =====================================================
// HASH AND COOKIE HELPERS
// =====================================================

function getTourHash(value) {
  if (!TOUR_PIN_SECRET) {
    throw new Error("TOUR_PIN_SECRET is not configured.");
  }

  return crypto
    .createHmac("sha256", TOUR_PIN_SECRET)
    .update(value)
    .digest("hex");
}

function getTourCookie(req) {
  const cookieHeader = req.headers.cookie || "";

  const cookie = cookieHeader
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith("talplace_tour_session="));

  if (!cookie) return null;

  try {
    return decodeURIComponent(
      cookie.substring("talplace_tour_session=".length)
    );
  } catch {
    return null;
  }
}

function isSafeAssetPath(filePath) {
  if (
    !filePath ||
    filePath.includes("\\") ||
    filePath.includes("\0") ||
    filePath.startsWith("/")
  ) {
    return false;
  }

  const segments = filePath.split("/");

  return !segments.some(
    (segment) =>
      !segment ||
      segment === "." ||
      segment === ".."
  );
}

// =====================================================
// ACTIVE TOUR SESSION VALIDATION
// =====================================================

async function requireActiveTourSession(req, res, next) {
  try {
    const propertyId = req.params.propertyId;
    const token = getTourCookie(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Tour session required.",
      });
    }

    const tokenHash = getTourHash(token);

    const result = await pool.query(
      `
      SELECT
        s."id",
        s."propertyId",
        s."expiresAt",
        v."tourStorageKey",
        v."tourManifest",
        v."tourEntryFile",
        v."isEnabled"
      FROM public."PropertyTourSession" s
      INNER JOIN public."PropertyVirtualTour" v
        ON v."propertyId" = s."propertyId"
      WHERE s."propertyId" = $1
        AND s."tokenHash" = $2
        AND s."revokedAt" IS NULL
        AND s."expiresAt" > NOW()
        AND v."isEnabled" = TRUE
        AND v."tourStorageKey" IS NOT NULL
      LIMIT 1
      `,
      [propertyId, tokenHash]
    );

    if (!result.rows.length) {
      return res.status(403).json({
        success: false,
        message: "Tour session is invalid or has expired.",
      });
    }

    req.tourSession = result.rows[0];

    next();
  } catch (error) {
    console.error("Tour session validation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to validate tour session.",
    });
  }
}

// =====================================================
// HEALTH CHECK
// =====================================================

app.get("/health", (req, res) => {
  res.json({
    success: true,
    service: "TALPLACE Virtual Tour Viewer",
  });
});

// =====================================================
// EXCHANGE BEARER TOKEN FOR HTTPONLY COOKIE
// =====================================================

app.post("/session/:propertyId", async (req, res) => {
  try {
    const propertyId = req.params.propertyId;
    const authorization = req.headers.authorization || "";

    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Tour session token is required.",
      });
    }

    const tokenHash = getTourHash(token);

    const result = await pool.query(
      `
      SELECT s."expiresAt"
      FROM public."PropertyTourSession" s
      INNER JOIN public."PropertyVirtualTour" v
        ON v."propertyId" = s."propertyId"
      WHERE s."propertyId" = $1
        AND s."tokenHash" = $2
        AND s."revokedAt" IS NULL
        AND s."expiresAt" > NOW()
        AND v."isEnabled" = TRUE
        AND v."tourStorageKey" IS NOT NULL
      LIMIT 1
      `,
      [propertyId, tokenHash]
    );

    if (!result.rows.length) {
      return res.status(403).json({
        success: false,
        message: "Tour session is invalid or expired.",
      });
    }

    const expiresAt = new Date(result.rows[0].expiresAt);
    const remainingMs = expiresAt.getTime() - Date.now();

    res.cookie("talplace_tour_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: `/tour/${encodeURIComponent(propertyId)}`,
      maxAge: remainingMs,
    });

    return res.json({
      success: true,
      message: "Tour session established.",
    });
  } catch (error) {
    console.error("Tour session exchange error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to establish tour session.",
    });
  }
});

// =====================================================
// PROTECTED MARZIPANO FILE DELIVERY
// =====================================================


// =====================================================
// NATIVE PANORAMA VIEWER ASSETS
// =====================================================

app.use(
  "/assets/pannellum",
  express.static(
    path.join(__dirname, "../../node_modules/pannellum/build"),
    {
      index: false,
      fallthrough: false,
      maxAge: "1d",
    }
  )
);

// =====================================================
// PROTECTED NATIVE PANORAMA MANIFEST
// GET /tour/:propertyId/panorama/manifest
// =====================================================

app.get(
  "/tour/:propertyId/panorama/manifest",
  requireActiveTourSession,
  (req, res) => {
    try {
      const session = req.tourSession;
      const manifest =
        typeof session.tourManifest === "string"
          ? JSON.parse(session.tourManifest)
          : session.tourManifest;

      if (
        manifest?.type !== "PANORAMA" ||
        !Array.isArray(manifest.scenes) ||
        manifest.scenes.length === 0
      ) {
        return res.status(404).json({
          success: false,
          message: "Native panorama tour not found.",
        });
      }

      const scenes = manifest.scenes.map((scene) => ({
        id: scene.id,
        title: scene.title,
        width: scene.width,
        height: scene.height,
        initialView: scene.initialView,
        hotspots: Array.isArray(scene.hotspots)
          ? scene.hotspots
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

      res.setHeader("Cache-Control", "private, no-store");

      return res.json({
        success: true,
        startSceneId,
        sceneOrder,
        scenes,
      });
    } catch (error) {
      console.error("Panorama manifest error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load panorama manifest.",
      });
    }
  }
);

// =====================================================
// PROTECTED NATIVE PANORAMA IMAGE DELIVERY
// GET /tour/:propertyId/panorama/image/:sceneId
// =====================================================

app.get(
  "/tour/:propertyId/panorama/image/:sceneId",
  requireActiveTourSession,
  async (req, res) => {
    try {
      const session = req.tourSession;
      const manifest =
        typeof session.tourManifest === "string"
          ? JSON.parse(session.tourManifest)
          : session.tourManifest;

      if (manifest?.type !== "PANORAMA" || !Array.isArray(manifest.scenes)) {
        return res.status(404).send("Panorama tour not found.");
      }

      const scene = manifest.scenes.find(
        (item) => item.id === req.params.sceneId
      );

      const asset = scene?.image;

      if (!asset?.publicId || asset.resourceType !== "image") {
        return res.status(404).send("Panorama image not found.");
      }

      const downloadUrl = cloudinary.utils.private_download_url(
        asset.publicId,
        asset.format || null,
        {
          resource_type: "image",
          type: "authenticated",
          expires_at: Math.floor(Date.now() / 1000) + 300,
        }
      );

      const upstream = await fetch(downloadUrl);

      if (!upstream.ok || !upstream.body) {
        console.error(
          "Cloudinary panorama request failed:",
          upstream.status,
          req.params.sceneId
        );

        return res.status(502).send("Unable to load panorama image.");
      }

      res.setHeader(
        "Content-Type",
        mime.lookup(`panorama.${asset.format || "jpg"}`) ||
          "application/octet-stream"
      );
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("Content-Disposition", "inline");

      if (req.method === "HEAD") {
        await upstream.body.cancel();
        return res.status(200).end();
      }

      Readable.fromWeb(upstream.body).pipe(res);
    } catch (error) {
      console.error("Protected panorama image error:", error);

      if (!res.headersSent) {
        return res.status(500).send("Unable to deliver panorama image.");
      }

      res.destroy(error);
    }
  }
);

// =====================================================
// PROTECTED NATIVE PANORAMA VIEWER
// GET /tour/:propertyId/panorama/
// =====================================================

app.get(
  "/tour/:propertyId/panorama/",
  requireActiveTourSession,
  (req, res) => {
    const propertyId = JSON.stringify(req.params.propertyId).replace(
      /</g,
      "\\u003c"
    );

    res.setHeader("Cache-Control", "private, no-store");
    res.type("html");

    return res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex,nofollow">
  <meta name="theme-color" content="#080d19">

  <title>TALPLACE | Virtual Experience</title>

  <link rel="stylesheet" href="/assets/pannellum/pannellum.css">

  <style>
    :root {
      --bg: #080d19;
      --panel: rgba(13, 22, 40, .88);
      --panel-light: rgba(25, 38, 62, .82);
      --cyan: #38d9ff;
      --blue: #477bff;
      --purple: #9b72ff;
      --green: #36e5a0;
      --text: #f4f7ff;
      --muted: #91a1bd;
      --border: rgba(147, 176, 225, .17);
    }

    * {
      box-sizing: border-box;
    }

    html, body {
      width: 100%;
      height: 100%;
      margin: 0;
      overflow: hidden;
      background: var(--bg);
      color: var(--text);
      font-family: Inter, "Segoe UI", Arial, sans-serif;
    }

    button, select {
      font: inherit;
    }

    button {
      color: inherit;
    }

    #panorama {
      position: absolute;
      inset: 0;
      z-index: 1;
      background: #080d19;
    }

    /* Hide default Pannellum controls */
    .pnlm-controls-container {
      display: none !important;
    }

    /* OVERLAY */

    .viewer-overlay {
      position: absolute;
      inset: 0;
      z-index: 5;
      pointer-events: none;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 20px;
    }

    .viewer-overlay > * {
      pointer-events: auto;
    }

    /* TOP HUD */

    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;
      padding: 13px 18px;
      border: 1px solid var(--border);
      border-radius: 18px;
      background: var(--panel);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      box-shadow: 0 12px 40px rgba(0,0,0,.2);
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .brand-logo {
      width: 43px;
      height: 43px;
      display: grid;
      place-items: center;
      border-radius: 13px;
      background: linear-gradient(135deg, var(--cyan), var(--blue), var(--purple));
      color: white;
      font-size: 21px;
      font-weight: 900;
      box-shadow: 0 0 25px rgba(56,217,255,.3);
    }

    .brand-name {
      font-size: 17px;
      font-weight: 900;
      letter-spacing: 2px;
    }

    .brand-subtitle {
      display: block;
      margin-top: 3px;
      color: var(--muted);
      font-size: 9px;
      letter-spacing: 2px;
    }

    .tour-live {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 9px 13px;
      border: 1px solid rgba(54,229,160,.2);
      border-radius: 30px;
      background: rgba(54,229,160,.08);
      color: var(--green);
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.5px;
    }

    .live-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--green);
      box-shadow: 0 0 12px var(--green);
      animation: pulse 1.8s infinite;
    }

    @keyframes pulse {
      50% { opacity: .35; }
    }

    .top-actions {
      display: flex;
      align-items: center;
      gap: 9px;
    }

    .icon-button {
      width: 42px;
      height: 42px;
      display: grid;
      place-items: center;
      border: 1px solid var(--border);
      border-radius: 12px;
      background: rgba(255,255,255,.045);
      color: white;
      cursor: pointer;
      font-size: 18px;
      transition: .2s ease;
    }

    .icon-button:hover {
      border-color: var(--cyan);
      background: rgba(56,217,255,.13);
      transform: translateY(-2px);
    }

    /* ROOM INFO */

    .room-info {
      position: absolute;
      top: 105px;
      left: 20px;
      width: min(290px, calc(100vw - 40px));
      padding: 19px;
      border: 1px solid var(--border);
      border-radius: 17px;
      background: var(--panel);
      backdrop-filter: blur(18px);
      box-shadow: 0 15px 40px rgba(0,0,0,.2);
    }

    .eyebrow {
      margin-bottom: 9px;
      color: var(--cyan);
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 2px;
      text-transform: uppercase;
    }

    .room-title {
      margin: 0;
      font-size: 23px;
      font-weight: 800;
      letter-spacing: -.5px;
    }

    .room-description {
      margin-top: 8px;
      color: var(--muted);
      font-size: 12px;
      line-height: 1.6;
    }

    .room-progress {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 17px;
      color: var(--muted);
      font-size: 10px;
    }

    .progress-track {
      height: 4px;
      margin-top: 9px;
      overflow: hidden;
      border-radius: 10px;
      background: rgba(255,255,255,.1);
    }

    .progress-fill {
      width: 0;
      height: 100%;
      border-radius: 10px;
      background: linear-gradient(90deg, var(--cyan), var(--purple));
      transition: width .35s ease;
    }

    /* ROOM SELECTOR */

    .room-panel {
      position: absolute;
      top: 105px;
      right: 20px;
      width: 230px;
      padding: 17px;
      border: 1px solid var(--border);
      border-radius: 17px;
      background: var(--panel);
      backdrop-filter: blur(18px);
    }

    .panel-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }

    .panel-heading strong {
      font-size: 12px;
      letter-spacing: .5px;
    }

    .scene-count {
      color: var(--cyan);
      font-size: 10px;
      font-weight: 800;
    }

    #room-selector {
      width: 100%;
      padding: 12px;
      border: 1px solid var(--border);
      border-radius: 11px;
      outline: none;
      background: #131f36;
      color: white;
      font-size: 12px;
      cursor: pointer;
    }

    #room-selector:focus {
      border-color: var(--cyan);
    }

    #room-selector option {
      background: #131f36;
      color: white;
    }

    .room-tip {
      margin-top: 12px;
      color: var(--muted);
      font-size: 10px;
      line-height: 1.6;
    }

    /* BOTTOM CONSOLE */

    .console {
      position: absolute;
      bottom: 20px;
      left: 50%;
      width: min(540px, calc(100vw - 30px));
      transform: translateX(-50%);
      padding: 15px 19px 12px;
      border: 1px solid rgba(110,170,255,.25);
      border-radius: 22px;
      background: rgba(9, 17, 33, .92);
      backdrop-filter: blur(24px);
      -webkit-backdrop-filter: blur(24px);
      box-shadow:
        0 15px 55px rgba(0,0,0,.4),
        0 0 35px rgba(56,217,255,.06);
    }

    .console-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }

    .console-heading strong {
      font-size: 10px;
      letter-spacing: 2px;
    }

    .console-heading span {
      color: var(--muted);
      font-size: 9px;
    }

    .console-main {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 20px;
    }

    /* DIRECTIONAL PAD */

    .dpad {
      display: grid;
      grid-template-columns: repeat(3, 43px);
      grid-template-rows: repeat(2, 40px);
      gap: 5px;
    }

    .control-button {
      display: grid;
      place-items: center;
      border: 1px solid var(--border);
      border-radius: 11px;
      background: linear-gradient(145deg, #1b2b48, #111d33);
      color: white;
      font-size: 19px;
      cursor: pointer;
      transition: .2s ease;
      user-select: none;
      touch-action: manipulation;
    }

    .control-button:hover:not(:disabled) {
      border-color: var(--cyan);
      background: rgba(56,217,255,.17);
      box-shadow: 0 0 18px rgba(56,217,255,.12);
      transform: scale(1.06);
    }

    .control-button:active:not(:disabled) {
      transform: scale(.94);
    }

    .control-button:disabled {
      opacity: .25;
      cursor: not-allowed;
    }

    #look-up {
      grid-column: 2;
      grid-row: 1;
    }

    #turn-left {
      grid-column: 1;
      grid-row: 2;
    }

    #look-down {
      grid-column: 2;
      grid-row: 2;
    }

    #turn-right {
      grid-column: 3;
      grid-row: 2;
    }

    /* ACTION BUTTONS */

    .action-controls {
      display: flex;
      align-items: center;
      gap: 9px;
    }

    .action-button {
      min-width: 76px;
      height: 79px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 8px;
      border: 1px solid var(--border);
      border-radius: 14px;
      background: rgba(255,255,255,.04);
      color: white;
      font-size: 20px;
      cursor: pointer;
      transition: .2s ease;
    }

    .action-button span {
      color: var(--muted);
      font-size: 9px;
      font-weight: 700;
      letter-spacing: .5px;
    }

    .action-button:hover:not(:disabled) {
      border-color: var(--purple);
      background: rgba(155,114,255,.15);
    }

    .action-button:disabled {
      opacity: .25;
      cursor: not-allowed;
    }

    .action-button.primary {
      border-color: rgba(56,217,255,.4);
      background: linear-gradient(145deg, #1766b8, #4644bd);
      box-shadow: 0 0 20px rgba(56,217,255,.13);
    }

    .action-button.primary span {
      color: white;
    }

    .console-footer {
      display: flex;
      justify-content: center;
      gap: 15px;
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--border);
      color: var(--muted);
      font-size: 9px;
    }

    .console-footer b {
      color: var(--cyan);
    }

    /* LOADING */

    #tour-status {
      position: absolute;
      inset: 0;
      z-index: 30;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 16px;
      padding: 25px;
      background: #080d19;
      color: white;
      text-align: center;
    }

    .loader-logo {
      width: 64px;
      height: 64px;
      display: grid;
      place-items: center;
      border-radius: 20px;
      background: linear-gradient(135deg, var(--cyan), var(--blue), var(--purple));
      font-size: 30px;
      font-weight: 900;
      box-shadow: 0 0 45px rgba(56,217,255,.3);
      animation: float 2s ease-in-out infinite;
    }

    @keyframes float {
      50% { transform: translateY(-8px); }
    }

    .loader-ring {
      width: 25px;
      height: 25px;
      border: 3px solid rgba(255,255,255,.12);
      border-top-color: var(--cyan);
      border-radius: 50%;
      animation: spin .8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .status-message {
      max-width: 350px;
      color: var(--muted);
      font-size: 12px;
      line-height: 1.6;
    }

    .error-message {
      color: #ff8c9d;
    }

    /* HIDE LOADING UI; showError() can still display the status overlay. */
    #tour-status {
      display: none;
    }

    #panorama .pnlm-load-box {
      display: none !important;
    }

    /* HOTSPOTS */

    .pnlm-hotspot-base {
      border-radius: 50% !important;
      border: 2px solid white !important;
      box-shadow: 0 0 18px rgba(56,217,255,.8) !important;
    }

    .pnlm-scene {
      background: linear-gradient(135deg, #267fff, #9b72ff) !important;
    }

    /* RESPONSIVE */

    @media (max-width: 760px) {
      .viewer-overlay {
        padding: 10px;
      }

      .topbar {
        padding: 9px 11px;
        border-radius: 14px;
      }

      .brand-logo {
        width: 35px;
        height: 35px;
        font-size: 17px;
      }

      .brand-name {
        font-size: 13px;
      }

      .brand-subtitle {
        font-size: 7px;
      }

      .tour-live {
        padding: 7px 9px;
        font-size: 8px;
      }

      .icon-button {
        width: 36px;
        height: 36px;
      }

      .room-info {
        top: 75px;
        left: 10px;
        width: 180px;
        padding: 12px;
      }

      .room-title {
        font-size: 17px;
      }

      .room-description {
        font-size: 10px;
      }

      .room-progress {
        margin-top: 10px;
      }

      .room-panel {
        top: 75px;
        right: 10px;
        width: 165px;
        padding: 11px;
      }

      .panel-heading strong {
        font-size: 10px;
      }

      #room-selector {
        padding: 9px;
        font-size: 10px;
      }

      .room-tip {
        font-size: 9px;
      }

      .console {
        bottom: 10px;
        padding: 12px 9px 9px;
        border-radius: 17px;
      }

      .console-main {
        gap: 12px;
      }

      .dpad {
        grid-template-columns: repeat(3, 36px);
        grid-template-rows: repeat(2, 34px);
        gap: 4px;
      }

      .control-button {
        font-size: 16px;
        border-radius: 9px;
      }

      .action-controls {
        gap: 5px;
      }

      .action-button {
        min-width: 57px;
        height: 72px;
        font-size: 17px;
      }

      .action-button span {
        font-size: 8px;
      }

      .console-footer {
        gap: 9px;
        font-size: 8px;
      }
    }

    @media (max-width: 390px) {
      .brand-subtitle {
        display: none;
      }

      .room-info {
        width: 145px;
      }

      .room-panel {
        width: 145px;
      }

      .room-description,
      .room-tip {
        display: none;
      }

      .action-button {
        min-width: 49px;
      }

      .console-main {
        gap: 7px;
      }
    }

    @media (max-height: 500px) {
      .room-info,
      .room-panel {
        top: 75px;
      }

      .console {
        bottom: 5px;
        padding: 7px;
      }

      .action-button {
        height: 58px;
      }

      .dpad {
        grid-template-rows: repeat(2, 29px);
      }

      .console-footer {
        display: none;
      }
    }

    /* TALPLACE STREET VIEW-INSPIRED INTERFACE */
    .viewer-overlay {
      padding: 14px 16px;
    }

    .topbar {
      padding: 10px 14px;
      border-radius: 14px;
      background: rgba(255, 255, 255, .94);
      border: 1px solid rgba(20, 35, 55, .10);
      box-shadow: 0 3px 18px rgba(0, 0, 0, .13);
      color: #182433;
      backdrop-filter: blur(14px);
    }

    .brand-name {
      color: #182433;
    }

    .brand-subtitle {
      color: #64748b;
    }

    .tour-live {
      color: #475569;
    }

    .icon-button {
      color: #334155;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      border-radius: 50%;
    }

    .icon-button:hover {
      background: #e2e8f0;
      color: #0f172a;
    }

    .room-info,
    .room-panel {
      top: 88px;
      padding: 14px;
      border-radius: 13px;
      background: rgba(255, 255, 255, .95);
      color: #182433;
      border: 1px solid rgba(20, 35, 55, .10);
      box-shadow: 0 3px 18px rgba(0, 0, 0, .14);
      backdrop-filter: blur(14px);
    }

    .room-info {
      left: 16px;
      width: min(255px, calc(100vw - 32px));
    }

    .room-panel {
      right: 16px;
      width: 215px;
    }

    .eyebrow,
    .room-progress,
    .panel-heading,
    .room-tip {
      color: #64748b;
    }

    .room-title {
      color: #172536;
      font-size: 20px;
    }

    .room-description {
      color: #64748b;
    }

    #room-selector {
      color: #1e293b;
      background: #f8fafc;
      border: 1px solid #dbe3ec;
      border-radius: 9px;
    }

    .progress-track {
      background: #e2e8f0;
    }

    .progress-fill {
      background: #2684ff;
    }

    .console {
      bottom: 16px;
      width: min(560px, calc(100vw - 32px));
      padding: 10px 13px;
      border-radius: 16px;
      background: rgba(255, 255, 255, .95);
      border: 1px solid rgba(20, 35, 55, .10);
      box-shadow: 0 4px 22px rgba(0, 0, 0, .17);
      backdrop-filter: blur(14px);
    }

    .room-map-heading {
      margin-top: 15px;
      margin-bottom: 8px;
      color: #64748b;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: .6px;
    }

    .room-map {
      display: flex;
      flex-direction: column;
      gap: 9px;
      max-height: 230px;
      overflow-y: auto;
      padding: 3px;
    }

    .room-map-current,
    .room-map-branch-item,
    .room-map-other-item {
      position: relative;
      min-width: 0;
    }

    .room-map-branch-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
      margin-left: 17px;
      padding-left: 15px;
      border-left: 2px solid #8bbcff;
    }

    .room-map-branch-item::before {
      content: "";
      position: absolute;
      top: 50%;
      left: -16px;
      width: 14px;
      border-top: 2px solid #8bbcff;
    }

    .room-map-other-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-top: 8px;
      border-top: 1px dashed #cbd5e1;
    }

    .room-map-group-label {
      color: #94a3b8;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: .4px;
    }

    .room-map-item {
      min-width: 0;
      min-height: 36px;
      padding: 7px 6px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      background: #f8fafc;
      color: #64748b;
      font-size: 10px;
      font-weight: 600;
      text-align: left;
      overflow-wrap: anywhere;
    }

    .room-map-item.is-current {
      background: #287ff0;
      border-color: #287ff0;
      color: #fff;
      cursor: default;
    }

    .room-map-item.is-connected {
      background: #e8f2ff;
      border-color: #8bbcff;
      color: #1766c5;
      cursor: pointer;
    }

    .room-map-item.is-connected:hover {
      background: #d7eaff;
      border-color: #287ff0;
    }

    .room-map-item.is-other {
      opacity: .58;
      cursor: not-allowed;
    }

    .room-map-legend {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 9px;
      color: #64748b;
      font-size: 9px;
    }

    .room-map-legend span {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .map-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      display: inline-block;
    }

    .map-dot-current {
      background: #287ff0;
    }

    .map-dot-connected {
      background: #8bbcff;
    }

    .map-dot-other {
      background: #cbd5e1;
    }

    .console-heading {
      display: none;
    }

    .console-main {
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .dpad {
      grid-template-columns: repeat(3, 34px);
      grid-template-rows: repeat(2, 32px);
      gap: 3px;
    }

    .control-button {
      border-radius: 8px;
      background: #f1f5f9;
      color: #334155;
      border: 1px solid #dbe3ec;
    }

    .control-button:hover {
      background: #e2e8f0;
      color: #0f172a;
    }

    .action-controls {
      gap: 7px;
    }

    .action-button {
      min-width: 61px;
      height: 59px;
      padding: 7px;
      border-radius: 11px;
      background: #f1f5f9;
      color: #334155;
      border: 1px solid #dbe3ec;
    }

    .action-button.primary {
      background: #287ff0;
      color: #fff;
      border-color: #287ff0;
    }

    .action-button span {
      font-size: 9px;
    }
    #move-left:not(:disabled),
    #move-right:not(:disabled) {
      background: #e8f2ff;
      color: #1766c5;
      border-color: #8bbcff;
      box-shadow: 0 0 0 2px rgba(40, 127, 240, .08);
    }

    #move-left:not(:disabled):hover,
    #move-right:not(:disabled):hover {
      background: #d7eaff;
      border-color: #287ff0;
    }

    #move-left:disabled,
    #move-right:disabled {
      background: #f1f5f9;
      color: #94a3b8;
      border-color: #e2e8f0;
      opacity: .65;
      cursor: not-allowed;
      box-shadow: none;
    }

    .console-footer {
      color: #64748b;
      border-top-color: #e2e8f0;
      margin-top: 8px;
      padding-top: 7px;
    }

    .pnlm-hotspot-base.pnlm-scene {
      width: 42px !important;
      height: 42px !important;
      border: 2px solid #fff !important;
      border-radius: 50% !important;
      background: #fff !important;
      background-image: none !important;
      box-shadow: 0 2px 10px rgba(0, 0, 0, .28),
                  0 0 0 5px rgba(42, 132, 255, .24) !important;
      transition: box-shadow .18s ease, filter .18s ease;
    }

    .pnlm-hotspot-base.pnlm-scene::before {
      content: "";
      position: absolute;
      top: 50%;
      left: 50%;
      width: 0;
      height: 0;
      border-top: 7px solid transparent;
      border-bottom: 7px solid transparent;
      border-left: 9px solid #287ff0;
      transform: translate(15%, -50%);
    }

    .pnlm-hotspot-base.pnlm-scene::after {
      content: "";
      position: absolute;
      top: 50%;
      left: 31%;
      width: 15px;
      height: 4px;
      border-radius: 3px;
      background: #287ff0;
      transform: translateY(-50%);
    }

    .pnlm-hotspot-base.pnlm-scene:hover {
      filter: brightness(1.06);
      box-shadow: 0 3px 14px rgba(0, 0, 0, .35),
                  0 0 0 7px rgba(42, 132, 255, .30) !important;
    }

    .pnlm-scene {
      background: linear-gradient(135deg, #287ff0, #1766c5) !important;
    }

    @media (max-width: 760px) {
      .viewer-overlay {
        padding: 9px;
      }

      .room-info {
        top: 76px;
        left: 9px;
        width: min(190px, calc(50vw - 14px));
      }

      .room-panel {
        top: 76px;
        right: 9px;
        width: min(175px, calc(50vw - 14px));
      }

      .console {
        bottom: 9px;
        width: calc(100vw - 18px);
        padding: 8px;
      }

      .console-main {
        gap: 7px;
      }

      .action-button {
        min-width: 52px;
        height: 53px;
      }
    }

    @media (max-width: 390px) {
      .room-info,
      .room-panel {
        width: 145px;
        padding: 10px;
      }

      .room-title {
        font-size: 16px;
      }

      .console {
        padding: 6px;
      }

      .action-button {
        min-width: 45px;
        height: 48px;
        padding: 5px;
      }

      .dpad {
        grid-template-columns: repeat(3, 29px);
        grid-template-rows: repeat(2, 28px);
      }
    }
    /* TALPLACE MOBILE TOUR REFINEMENTS */
    @media (max-width: 760px) {
      .room-panel {
        max-height: calc(100vh - 175px);
        overflow-y: auto;
        overscroll-behavior: contain;
      }

      .room-map-heading {
        margin-top: 10px;
        margin-bottom: 6px;
      }

      .room-map {
        max-height: 145px;
        gap: 7px;
      }

      .room-map-item {
        min-height: 40px;
        padding: 8px;
      }

      .room-map-branch-list {
        margin-left: 12px;
        padding-left: 12px;
      }

      .room-map-branch-item::before {
        left: -13px;
        width: 11px;
      }

      .console-main {
        justify-content: space-between;
        flex-wrap: wrap;
        row-gap: 8px;
      }

      .action-controls {
        flex-wrap: wrap;
        justify-content: center;
      }
    }

    @media (max-width: 390px) {
      .room-panel {
        max-height: calc(100vh - 155px);
      }

      .room-map {
        max-height: 115px;
      }

      .room-map-item {
        min-height: 38px;
        font-size: 9px;
        padding: 7px 5px;
      }

      .console-main {
        column-gap: 5px;
      }

      .action-controls {
        gap: 4px;
      }
    }

    /* HIDE LEFT ROOM INFORMATION */
    .viewer-overlay .room-info {
      display: none !important;
    }
    /* TALPLACE MINIMAL PANORAMA INTERFACE */

    .viewer-overlay .room-info,
    .viewer-overlay .room-panel {
      background: transparent !important;
      border: none !important;
      box-shadow: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      border-radius: 0 !important;
      padding: 10px !important;
    }

    .viewer-overlay .room-info {
      top: 88px;
      left: 18px;
      width: 245px;
    }

    .viewer-overlay .room-panel {
      top: auto;
      right: auto;
      bottom: 18px;
      left: 18px;
      width: 225px;
      max-height: 38vh;
      overflow-y: auto;
    }

    .viewer-overlay .room-title,
    .viewer-overlay .eyebrow,
    .viewer-overlay .room-description,
    .viewer-overlay .room-progress,
    .viewer-overlay .panel-heading,
    .viewer-overlay .room-tip,
    .viewer-overlay .room-map-heading,
    .viewer-overlay .room-map-legend {
      text-shadow: 0 1px 4px rgba(0, 0, 0, .75);
    }

    .viewer-overlay .console {
      top: 50%;
      right: 18px;
      bottom: auto;
      left: auto;
      transform: translateY(-50%);
      width: auto;
      max-width: none;
      padding: 0;
      border: none;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
    }

    .viewer-overlay .console-main {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 9px;
    }

    .viewer-overlay .dpad {
      grid-template-columns: repeat(3, 34px);
      grid-template-rows: repeat(2, 32px);
      gap: 3px;
    }

    .viewer-overlay .control-button,
    .viewer-overlay .action-button {
      background: rgba(15, 23, 42, .76);
      color: #fff;
      border: 1px solid rgba(255, 255, 255, .35);
      box-shadow: 0 2px 9px rgba(0, 0, 0, .22);
    }

    .viewer-overlay .action-controls {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .viewer-overlay .action-button {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      min-width: 44px;
      height: 44px;
      padding: 4px;
      border-radius: 50%;
      font-size: 18px;
    }

    .viewer-overlay .action-button span {
      display: none;
    }

    .viewer-overlay .action-button.primary {
      background: #287ff0;
      border-color: #fff;
      color: #fff;
    }

    .viewer-overlay #move-left:not(:disabled),
    .viewer-overlay #move-right:not(:disabled) {
      background: #287ff0;
      color: #fff;
      border-color: #fff;
    }

    .viewer-overlay .action-button:disabled {
      opacity: .38;
    }

    .viewer-overlay .console-footer {
      display: none;
    }

    @media (max-width: 760px) {
      .viewer-overlay .room-info {
        top: 72px;
        left: 8px;
        width: 190px;
      }

      .viewer-overlay .room-panel {
        left: 8px;
        bottom: 9px;
        width: min(210px, calc(100vw - 85px));
        max-height: 30vh;
      }

      .viewer-overlay .console {
        right: 8px;
      }

      .viewer-overlay .action-button {
        width: 40px;
        min-width: 40px;
        height: 40px;
      }

      .viewer-overlay .dpad {
        grid-template-columns: repeat(3, 29px);
        grid-template-rows: repeat(2, 28px);
      }
    }

    @media (max-width: 390px) {
      .viewer-overlay .room-info {
        width: 165px;
        padding: 7px !important;
      }

      .viewer-overlay .room-panel {
        width: min(185px, calc(100vw - 75px));
        max-height: 25vh;
        padding: 7px !important;
      }

      .viewer-overlay .room-map {
        max-height: 85px;
      }

      .viewer-overlay .action-button {
        width: 36px;
        min-width: 36px;
        height: 36px;
      }
    }

    /* TALPLACE PROFESSIONAL TOUR LAYOUT */
    .viewer-overlay .room-panel {
      top: auto !important;
      right: auto !important;
      bottom: 18px !important;
      left: 18px !important;
      width: 245px !important;
      max-height: 42vh !important;
      overflow: visible !important;
      padding: 13px !important;
      color: #f8fafc !important;
      background: rgba(15, 23, 42, .78) !important;
      border: 1px solid rgba(255, 255, 255, .16) !important;
      border-radius: 14px !important;
      box-shadow: 0 8px 28px rgba(0, 0, 0, .24) !important;
      backdrop-filter: blur(12px) !important;
      -webkit-backdrop-filter: blur(12px) !important;
    }

    .viewer-overlay .room-panel .panel-heading,
    .viewer-overlay .room-panel .room-map-heading,
    .viewer-overlay .room-panel .room-map-legend,
    .viewer-overlay .room-panel .room-tip {
      color: #e2e8f0 !important;
    }

    .viewer-overlay .room-panel .room-tip {
      line-height: 1.45;
    }

    .viewer-overlay .room-panel #room-selector {
      background: rgba(255, 255, 255, .10) !important;
      color: #fff !important;
      border-color: rgba(255, 255, 255, .20) !important;
    }

    .viewer-overlay .room-panel #room-selector option {
      background: #172338;
      color: #fff;
    }

    .viewer-overlay .room-map {
      max-height: 155px !important;
      overflow-x: hidden !important;
      overflow-y: auto !important;
      overscroll-behavior: contain;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, .65) transparent;
      padding: 3px 5px 3px 2px;
    }

    .viewer-overlay .room-map::-webkit-scrollbar {
      width: 5px;
    }

    .viewer-overlay .room-map::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, .65);
      border-radius: 8px;
    }

    .viewer-overlay .room-map-item {
      min-height: 34px;
      border-radius: 8px;
      font-size: 10px;
    }

    .viewer-overlay .room-map-item.is-connected {
      background: rgba(40, 127, 240, .20);
      color: #bfdbfe;
      border-color: rgba(96, 165, 250, .55);
    }

    .viewer-overlay .room-map-item.is-current {
      background: #287ff0;
      color: #fff;
      border-color: #60a5fa;
    }

    .viewer-overlay .console {
      top: 50% !important;
      right: 16px !important;
      bottom: auto !important;
      left: auto !important;
      transform: translateY(-50%) !important;
      width: auto !important;
      max-width: none !important;
      padding: 10px !important;
      background: rgba(15, 23, 42, .72) !important;
      border: 1px solid rgba(255, 255, 255, .16) !important;
      border-radius: 15px !important;
      box-shadow: 0 8px 28px rgba(0, 0, 0, .24) !important;
      backdrop-filter: blur(12px) !important;
      -webkit-backdrop-filter: blur(12px) !important;
    }

    .viewer-overlay .console-heading,
    .viewer-overlay .console-footer {
      display: none !important;
    }

    .viewer-overlay .console-main {
      display: flex !important;
      flex-direction: row !important;
      align-items: center !important;
      justify-content: center !important;
      flex-wrap: nowrap !important;
      gap: 8px !important;
    }

    .viewer-overlay .dpad {
      grid-template-columns: repeat(3, 29px) !important;
      grid-template-rows: repeat(2, 29px) !important;
      gap: 3px !important;
    }

    .viewer-overlay .action-controls {
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      flex-wrap: nowrap !important;
      gap: 6px !important;
    }

    .viewer-overlay .control-button,
    .viewer-overlay .action-button {
      width: 36px !important;
      min-width: 36px !important;
      height: 36px !important;
      padding: 3px !important;
      border-radius: 10px !important;
      font-size: 16px !important;
      background: rgba(255, 255, 255, .12) !important;
      color: #fff !important;
      border: 1px solid rgba(255, 255, 255, .24) !important;
      box-shadow: 0 2px 7px rgba(0, 0, 0, .18) !important;
    }

    .viewer-overlay .action-button {
      border-radius: 50% !important;
    }

    .viewer-overlay .action-button.primary,
    .viewer-overlay #move-left:not(:disabled),
    .viewer-overlay #move-right:not(:disabled) {
      background: #287ff0 !important;
      color: #fff !important;
      border-color: rgba(255, 255, 255, .7) !important;
    }

    .viewer-overlay .action-button:disabled {
      opacity: .35 !important;
    }

    @media (max-width: 760px) {
      .viewer-overlay .room-panel {
        left: 8px !important;
        bottom: 9px !important;
        width: min(205px, calc(100vw - 82px)) !important;
        max-height: 32vh !important;
        padding: 10px !important;
      }

      .viewer-overlay .room-map {
        max-height: 110px !important;
      }

      .viewer-overlay .console {
        right: 8px !important;
        padding: 7px !important;
      }

      .viewer-overlay .console-main {
        gap: 5px !important;
      }

      .viewer-overlay .dpad {
        grid-template-columns: repeat(3, 25px) !important;
        grid-template-rows: repeat(2, 25px) !important;
      }

      .viewer-overlay .control-button,
      .viewer-overlay .action-button {
        width: 32px !important;
        min-width: 32px !important;
        height: 32px !important;
        font-size: 14px !important;
      }
    }

    @media (max-width: 390px) {
      .viewer-overlay .room-panel {
        width: min(175px, calc(100vw - 76px)) !important;
        max-height: 27vh !important;
        padding: 8px !important;
      }

      .viewer-overlay .room-map {
        max-height: 85px !important;
      }

      .viewer-overlay .console {
        right: 5px !important;
        padding: 5px !important;
      }

      .viewer-overlay .console-main {
        gap: 3px !important;
      }

      .viewer-overlay .dpad {
        grid-template-columns: repeat(3, 22px) !important;
        grid-template-rows: repeat(2, 22px) !important;
      }

      .viewer-overlay .control-button,
      .viewer-overlay .action-button {
        width: 29px !important;
        min-width: 29px !important;
        height: 29px !important;
      }
    }


    /* TALPLACE BOTTOM FLOATING NAVIGATION */
    .viewer-overlay .console {
      top: auto !important;
      right: auto !important;
      bottom: 14px !important;
      left: 50% !important;
      transform: translateX(-50%) !important;
      width: auto !important;
      max-width: calc(100vw - 24px) !important;
      padding: 0 !important;
      margin: 0 !important;
      background: transparent !important;
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }

    .viewer-overlay .console-heading,
    .viewer-overlay .console-footer {
      display: none !important;
    }

    .viewer-overlay .console-main {
      display: flex !important;
      flex-direction: row !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 8px !important;
    }

    .viewer-overlay .action-controls {
      display: flex !important;
      flex-direction: row !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 6px !important;
    }

    .viewer-overlay .control-button,
    .viewer-overlay .action-button {
      width: 36px !important;
      min-width: 36px !important;
      height: 36px !important;
      padding: 3px !important;
      font-size: 16px !important;
    }

    .viewer-overlay .action-button span {
      display: none !important;
    }

    @media (max-width: 760px) {
      .viewer-overlay .room-panel {
        display: none !important;
      }

      .viewer-overlay .console {
        bottom: 10px !important;
        max-width: calc(100vw - 12px) !important;
      }

      .viewer-overlay .console-main {
        gap: 5px !important;
      }

      .viewer-overlay .action-controls {
        gap: 4px !important;
      }

      .viewer-overlay .dpad {
        grid-template-columns: repeat(3, 25px) !important;
        grid-template-rows: repeat(2, 25px) !important;
        gap: 2px !important;
      }

      .viewer-overlay .control-button,
      .viewer-overlay .action-button {
        width: 30px !important;
        min-width: 30px !important;
        height: 30px !important;
        font-size: 13px !important;
      }
    }

    @media (max-width: 390px) {
      .viewer-overlay .console-main {
        gap: 3px !important;
      }

      .viewer-overlay .action-controls {
        gap: 3px !important;
      }

      .viewer-overlay .dpad {
        grid-template-columns: repeat(3, 22px) !important;
        grid-template-rows: repeat(2, 22px) !important;
      }

      .viewer-overlay .control-button,
      .viewer-overlay .action-button {
        width: 27px !important;
        min-width: 27px !important;
        height: 27px !important;
        font-size: 12px !important;
      }
    }


    /* GREY NAVIGATION BUTTONS WITH BOLD WHITE ICONS */
    .viewer-overlay .control-button,
    .viewer-overlay .action-button {
      background: #64748b !important;
      color: #fff !important;
      font-weight: 800 !important;
      border: 1px solid rgba(255, 255, 255, .28) !important;
      text-shadow: 0 1px 2px rgba(0, 0, 0, .25);
    }

    .viewer-overlay .control-button:not(:disabled):hover,
    .viewer-overlay .action-button:not(:disabled):hover {
      background: #475569 !important;
      color: #fff !important;
    }

    .viewer-overlay .action-button span {
      color: #fff !important;
      font-weight: 800 !important;
    }

    /* Preserve blue Explore and active room-direction buttons */
    .viewer-overlay .action-button.primary,
    .viewer-overlay #move-left:not(:disabled),
    .viewer-overlay #move-right:not(:disabled) {
      background: #287ff0 !important;
      color: #fff !important;
      font-weight: 800 !important;
    }

    .viewer-overlay .control-button:disabled,
    .viewer-overlay .action-button:disabled {
      background: #64748b !important;
      color: #fff !important;
      opacity: .4 !important;
    }

  </style>
</head>

<body>

  <div id="panorama"></div>

  <div id="tour-status">
    <div class="loader-logo">T</div>
    <div>
      <strong style="font-size:17px;letter-spacing:2px;">
        TALPLACE
      </strong>
      <div class="status-message">
        Preparing your immersive virtual experience...
      </div>
    </div>
    <div class="loader-ring"></div>
  </div>

  <div class="viewer-overlay">

    <!-- TOP NAVIGATION -->

    <header class="topbar">

      <div class="brand">
        <div class="brand-logo">T</div>
        <div>
          <div class="brand-name">TALPLACE</div>
          <span class="brand-subtitle">
            IMMERSIVE PROPERTY EXPERIENCE
          </span>
        </div>
      </div>

      <div class="tour-live">
        <span class="live-dot"></span>
        LIVE TOUR
      </div>

      <div class="top-actions">
        <button
          class="icon-button"
          id="reset-view"
          title="Reset camera"
          aria-label="Reset camera"
        >&#8634;</button>

        <button
          class="icon-button"
          id="fullscreen"
          title="Toggle fullscreen"
          aria-label="Toggle fullscreen"
        >&#9974;</button>
      </div>

    </header>

    <!-- CURRENT ROOM -->

    <section class="room-info">

      <div class="eyebrow">NOW EXPLORING</div>

      <h1 class="room-title" id="current-room">
        Explore Room
      </h1>

      <div class="room-description">
        Explore this space in immersive 360-degree view.
        Look around and discover connected rooms.
      </div>

      <div class="room-progress">
        <span>EXPLORATION PROGRESS</span>
        <span id="room-progress-text">0 / 0</span>
      </div>

      <div class="progress-track">
        <div class="progress-fill" id="progress-fill"></div>
      </div>

    </section>

    <!-- ROOM NAVIGATION -->

    <section class="room-panel">

      <div class="panel-heading">
        <strong>EXPLORE LOCATIONS</strong>
        <span class="scene-count" id="scene-count">0 ROOMS</span>
      </div>

      <select id="room-selector" aria-label="Choose a room">
        <option value="">Select a room</option>
      </select>

      <div class="room-tip">
        Select any available room to jump directly to that location.
      </div>

      <div class="room-map-heading">CONNECTED ROOM MAP</div>
      <div id="room-map" class="room-map" aria-label="Connected room navigation">
        <div class="room-map-empty">Room connections will appear here</div>
      </div>
      <div class="room-map-legend">
        <span><i class="map-dot map-dot-current"></i> Current</span>
        <span><i class="map-dot map-dot-connected"></i> Connected</span>
        <span><i class="map-dot map-dot-other"></i> Other</span>
      </div>

    </section>

    <!-- GAMING CONSOLE -->

    <section class="console">

      <div class="console-heading">
        <strong>360Ãƒâ€šÃ‚Â° CONTROL SYSTEM</strong>
        <span>IMMERSIVE NAVIGATION</span>
      </div>

      <div class="console-main">

        <!-- DIRECTIONAL PAD -->

        <div class="dpad">

          <button class="control-button"
            id="look-up" title="Look up"
            aria-label="Look up">&#8593;</button>

          <button class="control-button"
            id="turn-left" title="Turn left"
            aria-label="Turn left">&#8592;</button>

          <button class="control-button"
            id="look-down" title="Look down"
            aria-label="Look down">&#8595;</button>

          <button class="control-button"
            id="turn-right" title="Turn right"
            aria-label="Turn right">&#8594;</button>

        </div>

        <!-- ROOM ACTIONS -->

        <div class="action-controls">

          <button class="action-button"
            id="move-back"
            title="Previous room"
            aria-label="Previous room">
            &#9194;
            <span>BACK</span>
          </button>

          <button class="action-button"
            id="move-left"
            title="Enter connected room on the left"
            aria-label="Move to connected room on the left">
            &#8592;
            <span>LEFT</span>
          </button>



          <button class="action-button"
            id="move-right"
            title="Enter connected room on the right"
            aria-label="Move to connected room on the right">
            &#8594;
            <span>RIGHT</span>
          </button><button class="action-button primary"
            id="move-forward"
            title="Explore next connected room"
            aria-label="Explore next room">
            &#10148;
            <span>EXPLORE</span>
          </button>

        </div>

        <!-- ZOOM ACTIONS -->

        <div class="action-controls">

          <button class="action-button"
            id="zoom-out"
            title="Zoom out"
            aria-label="Zoom out">
            &#8722;
            <span>ZOOM OUT</span>
          </button>

          <button class="action-button"
            id="zoom-in"
            title="Zoom in"
            aria-label="Zoom in">
            &#43;
            <span>ZOOM IN</span>
          </button>

        </div>

      </div>

      <div class="console-footer">
        <span><b>DRAG</b> Look around</span>
        <span><b>SCROLL</b> Zoom</span>
        <span><b>EXPLORE</b> Move rooms</span>
      </div>

    </section>

  </div>

  <script src="/assets/pannellum/pannellum.js"></script>

  <script>
    (async function () {

      const propertyId = ${propertyId};

      const status = document.getElementById("tour-status");
      const statusMessage = status.querySelector(".status-message");

      const roomSelector = document.getElementById("room-selector");
      const sceneCount = document.getElementById("scene-count");
      const roomMap = document.getElementById("room-map");
      const currentRoom = document.getElementById("current-room");

      const progressText = document.getElementById("room-progress-text");
      const progressFill = document.getElementById("progress-fill");

      const moveForward = document.getElementById("move-forward");
      const moveBack = document.getElementById("move-back");
      const moveLeft = document.getElementById("move-left");
      const moveRight = document.getElementById("move-right");

      const sceneById = new Map();
      let sceneOrder = [];
      let sceneOrderIndex = new Map();

      let viewer;
      const preloadedPanoramas = new Map();
      const preloadControllers = new Map();
      let desiredPreloadSceneIds = new Set();
      let navigationHistory = [];
      let previousSceneId = null;
      let skipNextHistoryEntry = false;

      function showError(message) {
        statusMessage.textContent = message;
        statusMessage.classList.add("error-message");

        const loader = status.querySelector(".loader-ring");
        if (loader) loader.style.display = "none";

        status.style.display = "flex";
      }

      function angularDistance(first, second) {
        return Math.abs(
          ((first - second + 540) % 360) - 180
        );
      }

      function getCurrentScene() {
        return viewer.getScene();
      }

      function getConnectedScenes(scene) {
        return (scene?.hotspots || [])
          .filter((hotspot) => {
            const targetId =
              hotspot?.targetSceneId || hotspot?.sceneId;

            return (
              hotspot &&
              hotspot.type === "scene" &&
              sceneById.has(targetId)
            );
          });
      }

      function getDirectionalCandidate(scene, direction) {
        const currentYaw = viewer.getYaw();

        return getConnectedScenes(scene)
          .map((hotspot) => {
            const hotspotYaw = Number(hotspot.yaw) || 0;
            const difference =
              ((hotspotYaw - currentYaw + 540) % 360) - 180;

            return { hotspot, difference };
          })
          .filter(({ difference }) => {
            if (direction === "left") {
              return difference < -10 && difference > -170;
            }

            if (direction === "right") {
              return difference > 10 && difference < 170;
            }

            return false;
          })
          .sort((first, second) =>
            Math.abs(first.difference) - Math.abs(second.difference)
          )[0]?.hotspot || null;
      }
      function renderRoomMap(currentScene) {
        if (!roomMap || !currentScene) return;

        roomMap.replaceChildren();

        const orderedScenes = sceneOrder
          .map((sceneId) => sceneById.get(sceneId))
          .filter(Boolean);

        const currentIndex = sceneOrderIndex.get(currentScene.id);

        const label = document.createElement("div");
        label.className = "room-map-group-label";
        label.textContent = "WALKTHROUGH ORDER";
        roomMap.appendChild(label);

        const branchList = document.createElement("div");
        branchList.className = "room-map-branch-list";

        orderedScenes.forEach((scene, index) => {
          const item = document.createElement("button");
          item.type = "button";

          const state =
            scene.id === currentScene.id
              ? "is-current"
              : index === currentIndex + 1
                ? "is-connected"
                : "is-other";

          item.className = "room-map-item " + state;
          item.textContent =
            (index + 1) + ". " + (scene.title || "Explore Room");

          if (state === "is-current") {
            item.disabled = true;
            item.setAttribute("aria-current", "location");
            item.title = "Your current room";
          } else {
            item.title = "Move to " + (scene.title || "room");
            item.addEventListener("click", () => {
              if (viewer && sceneById.has(scene.id)) {
                viewer.loadScene(scene.id);
              }
            });
          }

          const branch = document.createElement("div");
          branch.className = "room-map-branch-item";
          branch.appendChild(item);
          branchList.appendChild(branch);
        });

        roomMap.appendChild(branchList);
      }
      function updateNavigationControls() {
        const sceneId = getCurrentScene();
        const scene = sceneById.get(sceneId);

        if (!scene) return;

        const currentIndex = sceneOrderIndex.get(sceneId);
        const nextSceneId =
          Number.isInteger(currentIndex)
            ? sceneOrder[currentIndex + 1]
            : null;

        moveLeft.disabled = !getDirectionalCandidate(scene, "left");
        moveRight.disabled = !getDirectionalCandidate(scene, "right");
        moveForward.disabled = !nextSceneId || !sceneById.has(nextSceneId);
        moveBack.disabled = navigationHistory.length === 0;

        roomSelector.value = sceneId;

        currentRoom.textContent = scene.title || "Explore Room";
        renderRoomMap(scene);

        const index = Number.isInteger(currentIndex) ? currentIndex + 1 : 0;
        const total = sceneOrder.length;

        progressText.textContent = index + " / " + total;
        progressFill.style.width =
          (total ? (index / total) * 100 : 0) + "%";
      }
      function moveToNextConnectedRoom() {
        const currentSceneId = getCurrentScene();
        const currentIndex = sceneOrderIndex.get(currentSceneId);

        if (!Number.isInteger(currentIndex)) return;

        const nextSceneId = sceneOrder[currentIndex + 1];

        if (nextSceneId && sceneById.has(nextSceneId)) {
          viewer.loadScene(nextSceneId);
        }
      }
      function moveToConnectedRoomByDirection(direction) {
        const scene = sceneById.get(getCurrentScene());

        if (!scene) return;

        const candidate = getDirectionalCandidate(scene, direction);

        if (!candidate) return;

        const targetId =
          candidate.targetSceneId || candidate.sceneId;

        if (targetId && sceneById.has(targetId)) {
          viewer.loadScene(targetId);
        }
      }
      function moveToPreviousRoom() {

        if (!navigationHistory.length) return;

        const previousId = navigationHistory.pop();

        if (!sceneById.has(previousId)) {
          updateNavigationControls();
          return;
        }

        skipNextHistoryEntry = true;

        viewer.loadScene(previousId);

        updateNavigationControls();
      }

      function changeYaw(amount) {
        viewer.setYaw(viewer.getYaw() + amount);
        updateNavigationControls();
      }

      function changePitch(amount) {
        viewer.setPitch(
          Math.max(-85, Math.min(85, viewer.getPitch() + amount))
        );
      }

      function changeZoom(amount) {
        viewer.setHfov(
          Math.max(50, Math.min(120, viewer.getHfov() + amount))
        );
      }

      function resetCamera() {

        const scene = sceneById.get(getCurrentScene());

        if (!scene) return;

        viewer.setPitch(Number(scene.initialView?.pitch) || 0);
        viewer.setYaw(Number(scene.initialView?.yaw) || 0);
        viewer.setHfov(115);
      }

      function populateRooms() {
        roomSelector.innerHTML = "";

        for (const sceneId of sceneOrder) {
          const scene = sceneById.get(sceneId);
          if (!scene) continue;

          const option = document.createElement("option");
          option.value = scene.id;
          option.textContent = scene.title || "Room";

          roomSelector.appendChild(option);
        }

        sceneCount.textContent =
          sceneOrder.length +
          (sceneOrder.length === 1 ? " ROOM" : " ROOMS");
      }
      try {

        const response = await fetch(
          "/tour/" + encodeURIComponent(propertyId) +
          "/panorama/manifest",
          {
            credentials: "same-origin",
            cache: "no-store"
          }
        );

        if (!response.ok) {
          throw new Error(
            "Your tour session is invalid or the tour is unavailable."
          );
        }

        const data = await response.json();

        if (
          !data.success ||
          !Array.isArray(data.scenes) ||
          !data.scenes.length
        ) {
          throw new Error("No panorama scenes are available.");
        }

        for (const scene of data.scenes) {
          sceneById.set(scene.id, scene);
        }

        const validSceneIds = new Set(sceneById.keys());
        const savedSceneOrder = Array.isArray(data.sceneOrder)
          ? data.sceneOrder.filter(
              (id, index, order) =>
                validSceneIds.has(id) && order.indexOf(id) === index
            )
          : [];

        sceneOrder = [
          ...savedSceneOrder,
          ...Array.from(validSceneIds).filter(
            (id) => !savedSceneOrder.includes(id)
          ),
        ];

        sceneOrderIndex = new Map(
          sceneOrder.map((id, index) => [id, index])
        );
        if (!sceneById.has(data.startSceneId)) {
          throw new Error("The starting room is unavailable.");
        }

        populateRooms();

        const scenes = {};

        for (const scene of data.scenes) {

          scenes[scene.id] = {

            title: scene.title || "Explore Room",

            type: "equirectangular",

            panorama:
              "/tour/" + encodeURIComponent(propertyId) +
              "/panorama/image/" + encodeURIComponent(scene.id),

            autoLoad: true,

            yaw: Number(scene.initialView?.yaw) || 0,
            pitch: Number(scene.initialView?.pitch) || 0,

            hfov: 115,

            hotSpots: (Array.isArray(scene.hotspots) ? scene.hotspots : [])
              .filter((hotspot) => {

                const targetId =
                  hotspot?.targetSceneId || hotspot?.sceneId;

                return (
                  hotspot &&
                  hotspot.type === "scene" &&
                  sceneById.has(targetId)
                );
              })
              .map((hotspot) => ({

                pitch: Number(hotspot.pitch) || 0,
                yaw: Number(hotspot.yaw) || 0,

                type: "scene",

                text:
                  hotspot.text ||
                  hotspot.label ||
                  "Explore next room",

                clickHandlerFunc: () => {
                  const targetId =
                    hotspot.targetSceneId || hotspot.sceneId;

                  if (viewer && sceneById.has(targetId)) {
                    viewer.loadScene(targetId);
                  }
                }

              }))
          };
        }

        viewer = pannellum.viewer("panorama", {

          default: {
            firstScene: data.startSceneId,
            sceneFadeDuration: 250,
            autoLoad: true,
            showControls: false,
            keyboardZoom: true,
            mouseZoom: true,
            draggable: true
          },

          scenes

        });

        const originalLoadScene = viewer.loadScene.bind(viewer);

        viewer.loadScene = function (sceneId, pitch, yaw, hfov) {
          const cachedPanorama = preloadedPanoramas.get(sceneId);

          viewer.addScene(sceneId, {
            ...scenes[sceneId],
            panorama: cachedPanorama
              ? cachedPanorama.url
              : scenes[sceneId].panorama
          });

          return originalLoadScene(sceneId, pitch, yaw, hfov);
        };

        async function preloadConnectedPanoramas() {
          const currentId = viewer.getScene();
          const currentScene = sceneById.get(currentId);

          if (!currentScene) return;

          const connectedIds = Array.from(
            new Set(
              getConnectedScenes(currentScene)
                .map((hotspot) =>
                  hotspot.targetSceneId || hotspot.sceneId
                )
                .filter((sceneId) => sceneId && sceneId !== currentId)
            )
          ).slice(0, 4);

          const desiredIds = new Set([currentId, ...connectedIds]);
          desiredPreloadSceneIds = desiredIds;

          for (const [sceneId, controller] of preloadControllers) {
            if (!desiredIds.has(sceneId)) {
              controller.abort();
              preloadControllers.delete(sceneId);
            }
          }

          for (const [sceneId, cached] of preloadedPanoramas) {
            if (!desiredIds.has(sceneId)) {
              URL.revokeObjectURL(cached.url);
              preloadedPanoramas.delete(sceneId);
            }
          }

          for (const sceneId of connectedIds) {
            if (
              preloadedPanoramas.has(sceneId) ||
              preloadControllers.has(sceneId)
            ) {
              continue;
            }

            const controller = new AbortController();
            preloadControllers.set(sceneId, controller);

            const panoramaUrl =
              "/tour/" + encodeURIComponent(propertyId) +
              "/panorama/image/" + encodeURIComponent(sceneId);

            fetch(panoramaUrl, {
              credentials: "same-origin",
              cache: "no-store",
              signal: controller.signal
            })
              .then((response) => {
                if (!response.ok) {
                  throw new Error("Panorama preload failed.");
                }

                return response.blob();
              })
              .then(async (blob) => {
                if (
                  controller.signal.aborted ||
                  !desiredPreloadSceneIds.has(sceneId)
                ) {
                  return;
                }

                const url = URL.createObjectURL(blob);
                const image = new Image();

                image.decoding = "async";
                image.src = url;

                try {
                  await image.decode();
                } catch (error) {
                  URL.revokeObjectURL(url);
                  throw error;
                }

                if (
                  controller.signal.aborted ||
                  !desiredPreloadSceneIds.has(sceneId)
                ) {
                  URL.revokeObjectURL(url);
                  return;
                }

                preloadedPanoramas.set(sceneId, {
                  url,
                  image
                });
              })
              .catch(() => {
                // Navigation remains available through the normal image route.
              })
              .finally(() => {
                if (preloadControllers.get(sceneId) === controller) {
                  preloadControllers.delete(sceneId);
                }
              });
          }
        }

        window.talplacePanoramaViewer = viewer;

        previousSceneId = viewer.getScene();

        viewer.on("scenechange", (sceneId) => {

          if (
            previousSceneId &&
            previousSceneId !== sceneId &&
            !skipNextHistoryEntry
          ) {
            navigationHistory.push(previousSceneId);
          }

          skipNextHistoryEntry = false;
          previousSceneId = sceneId;

          updateNavigationControls();
        });

        // Wait for panorama image to load before hiding loader.

        viewer.on("load", () => {
          status.style.display = "none";
          preloadConnectedPanoramas();
        });

        const panoramaElement = document.getElementById("panorama");
        panoramaElement.addEventListener("mouseup", updateNavigationControls);
        panoramaElement.addEventListener("touchend", updateNavigationControls, { passive: true });

        // Direct room navigation.

        roomSelector.addEventListener("change", () => {

          const targetId = roomSelector.value;

          if (
            sceneById.has(targetId) &&
            targetId !== getCurrentScene()
          ) {
            viewer.loadScene(targetId);
          }
        });

        // Directional controls.

        document.getElementById("turn-left").addEventListener(
          "click",
          () => changeYaw(-15)
        );

        document.getElementById("turn-right").addEventListener(
          "click",
          () => changeYaw(15)
        );

        document.getElementById("look-up").addEventListener(
          "click",
          () => changePitch(15)
        );

        document.getElementById("look-down").addEventListener(
          "click",
          () => changePitch(-15)
        );

        // Room navigation.

        moveForward.addEventListener(
          "click",
          moveToNextConnectedRoom
        );

        moveLeft.addEventListener("click", () => moveToConnectedRoomByDirection("left"));
        moveRight.addEventListener("click", () => moveToConnectedRoomByDirection("right"));

        moveBack.addEventListener(
          "click",
          moveToPreviousRoom
        );

        // Zoom controls.

        document.getElementById("zoom-in").addEventListener(
          "click",
          () => changeZoom(-10)
        );

        document.getElementById("zoom-out").addEventListener(
          "click",
          () => changeZoom(10)
        );

        // Reset camera.

        document.getElementById("reset-view").addEventListener(
          "click",
          resetCamera
        );

        // Fullscreen mode.

        document.getElementById("fullscreen").addEventListener(
          "click",
          async () => {

            try {

              if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen();
              } else {
                await document.exitFullscreen();
              }

            } catch (error) {
              console.error("Fullscreen error:", error);
            }
          }
        );

        // Keyboard navigation.

        document.addEventListener("keydown", (event) => {

          if (
            event.target.tagName === "SELECT" ||
            event.target.tagName === "INPUT"
          ) return;

          switch (event.key) {

            case "ArrowLeft":
              changeYaw(-15);
              break;

            case "ArrowRight":
              changeYaw(15);
              break;

            case "ArrowUp":
              changePitch(15);
              break;

            case "ArrowDown":
              changePitch(-15);
              break;

            case "+":
            case "=":
              changeZoom(-10);
              break;

            case "-":
              changeZoom(10);
              break;

            case "Escape":
              break;
          }
        });

        updateNavigationControls();

      } catch (error) {

        console.error("TALPLACE viewer error:", error);

        showError(
          error.message || "Unable to load the virtual tour."
        );

      }

    })();
  </script>

</body>
</html>`);
  }
);



app.use(
  "/tour/:propertyId",
  (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      return res.status(405).send("Method not allowed.");
    }

    next();
  },
  requireActiveTourSession,
  async (req, res) => {
    try {
      const session = req.tourSession;

      let assetPath;

      try {
        assetPath =
          req.path === "/" || req.path === ""
            ? session.tourEntryFile
            : decodeURIComponent(req.path.slice(1));
      } catch {
        return res.status(400).send("Invalid tour asset path.");
      }

      if (!isSafeAssetPath(assetPath)) {
        return res.status(400).send("Invalid tour asset path.");
      }

      const manifest =
        typeof session.tourManifest === "string"
          ? JSON.parse(session.tourManifest)
          : session.tourManifest;

      const asset = manifest?.[assetPath];

      if (!asset || !asset.publicId || !asset.resourceType) {
        return res.status(404).send("Tour asset not found.");
      }

      const expiresAt = Math.floor(Date.now() / 1000) + 300;

      const downloadUrl = cloudinary.utils.private_download_url(
        asset.publicId,
        asset.format || null,
        {
          resource_type: asset.resourceType,
          type: "authenticated",
          expires_at: expiresAt,
        }
      );

      const upstream = await fetch(downloadUrl);

      if (!upstream.ok || !upstream.body) {
        console.error(
          "Cloudinary tour asset request failed:",
          upstream.status,
          assetPath
        );

        return res.status(502).send("Unable to load tour asset.");
      }

      res.setHeader(
        "Content-Type",
        mime.lookup(assetPath) || "application/octet-stream"
      );

      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("Content-Disposition", "inline");

      if (req.method === "HEAD") {
        await upstream.body.cancel();
        return res.status(200).end();
      }

      Readable.fromWeb(upstream.body).pipe(res);

    } catch (error) {
      console.error("Protected tour asset error:", error);

      if (!res.headersSent) {
        return res.status(500).send("Unable to deliver tour asset.");
      }

      res.destroy(error);
    }
  }
);


// =====================================================
// VIEWER HOME
// =====================================================

app.get("/", (req, res) => {
  res.status(200).send(
    "TALPLACE Virtual Tour Viewer is running."
  );
});

// =====================================================
// START SERVER
// =====================================================

app.listen(PORT, () => {
  console.log(
    `TALPLACE Tour Viewer running at http://localhost:${PORT}`
  );
});

module.exports = app;
















