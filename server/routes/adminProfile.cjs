
const express = require("express");
const pool = require("../db/pool.cjs");

// Adjust this import path if your middleware lives elsewhere.
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

const MAX_PHOTO_LENGTH = 2_100_000;

// GET /api/admin/profile
router.get("/", requireAdmin, async (req, res) => {
    try {
        const userId = req.adminUser.id;

        const columnsResult = await pool.query(
            `SELECT column_name
             FROM information_schema.columns
             WHERE table_schema = 'public'
               AND table_name = 'User'
               AND column_name IN ('phone', 'phoneNumber')`
        );

        const userColumns = new Set(
            columnsResult.rows.map((row) => row.column_name)
        );

        const phoneColumn = userColumns.has("phone")
            ? "phone"
            : userColumns.has("phoneNumber")
                ? "phoneNumber"
                : null;

        const phoneSelect = phoneColumn
            ? `"${phoneColumn}" AS "phone"`
            : `'' AS "phone"`;

        const userResult = await pool.query(
            `SELECT "id", "name", "email", "role", ${phoneSelect}
             FROM public."User"
             WHERE "id" = $1
             LIMIT 1`,
            [userId]
        );

        const user = userResult.rows[0];

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Administrator account not found.",
            });
        }

        const profileResult = await pool.query(
            `SELECT "bio", "photoUrl"
             FROM public."AdminProfiles"
             WHERE "userId" = $1
             LIMIT 1`,
            [userId]
        );

        const extra = profileResult.rows[0] || {};

        return res.json({
            success: true,
            profile: {
                id: user.id,
                name: user.name || "",
                email: user.email || "",
                phone: user.phone || "",
                role: user.role,
                bio: extra.bio || "",
                photo: extra.photoUrl || "",
            },
        });
    } catch (error) {
        console.error("Load admin profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load your profile.",
        });
    }
});

// PATCH /api/admin/profile
router.patch("/", requireAdmin, async (req, res) => {
    const { name, email, phone, bio, photo } = req.body || {};

    if (
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > 150 ||
        typeof email !== "string" ||
        !email.trim() ||
        email.trim().length > 254
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid name and email address.",
        });
    }

    if (
        phone !== undefined &&
        (typeof phone !== "string" || phone.length > 40)
    ) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid phone number.",
        });
    }

    if (
        bio !== undefined &&
        (typeof bio !== "string" || bio.length > 500)
    ) {
        return res.status(400).json({
            success: false,
            message: "Your bio must be 500 characters or fewer.",
        });
    }

    if (
        photo !== undefined &&
        (typeof photo !== "string" ||
            photo.length > MAX_PHOTO_LENGTH ||
            (photo !== "" &&
                !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(photo)))
    ) {
        return res.status(400).json({
            success: false,
            message: "The profile photo is invalid or too large.",
        });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = name.trim();
    const normalizedPhone = typeof phone === "string" ? phone.trim() : "";
    const normalizedBio = typeof bio === "string" ? bio.trim() : "";
    const normalizedPhoto = typeof photo === "string" ? photo : "";

    let client;

    try {
        client = await pool.connect();
        await client.query("BEGIN");

        const userId = req.adminUser.id;

        const columnsResult = await client.query(
            `SELECT column_name
             FROM information_schema.columns
             WHERE table_schema = 'public'
               AND table_name = 'User'
               AND column_name IN ('phone', 'phoneNumber')`
        );

        const userColumns = new Set(
            columnsResult.rows.map((row) => row.column_name)
        );

        const phoneColumn = userColumns.has("phone")
            ? "phone"
            : userColumns.has("phoneNumber")
                ? "phoneNumber"
                : null;

        const updates = [
            `"name" = $1`,
            `"email" = $2`,
            `"updatedAt" = NOW()`,
        ];

        const values = [normalizedName, normalizedEmail];

        if (phoneColumn) {
            values.push(normalizedPhone);
            updates.push(`"${phoneColumn}" = $${values.length}`);
        }

        values.push(userId);

        const updatedUser = await client.query(
            `UPDATE public."User"
             SET ${updates.join(", ")}
             WHERE "id" = $${values.length}
             RETURNING "id", "name", "email", "role"`,
            values
        );

        if (!updatedUser.rowCount) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Administrator account not found.",
            });
        }

        await client.query(
            `INSERT INTO public."AdminProfiles"
                ("userId", "bio", "photoUrl", "createdAt", "updatedAt")
             VALUES ($1, $2, $3, NOW(), NOW())
             ON CONFLICT ("userId")
             DO UPDATE SET
                "bio" = EXCLUDED."bio",
                "photoUrl" = EXCLUDED."photoUrl",
                "updatedAt" = NOW()`,
            [userId, normalizedBio, normalizedPhoto]
        );

        await client.query("COMMIT");

        // Keep the current session's display information up to date.
        req.session.user.name = normalizedName;
        req.session.user.email = normalizedEmail;

        req.session.save((sessionError) => {
            if (sessionError) {
                console.error("Profile session refresh error:", sessionError);
            }

            return res.json({
                success: true,
                message: "Profile saved successfully.",
                profile: {
                    id: updatedUser.rows[0].id,
                    name: updatedUser.rows[0].name,
                    email: updatedUser.rows[0].email,
                    phone: normalizedPhone,
                    role: updatedUser.rows[0].role,
                    bio: normalizedBio,
                    photo: normalizedPhoto,
                },
            });
        });
    } catch (error) {
        if (client) {
            try {
                await client.query("ROLLBACK");
            } catch {}
        }

        console.error("Save admin profile error:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "That email address is already in use.",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to save your profile.",
        });
    } finally {
        client?.release();
    }
});

module.exports = router;
