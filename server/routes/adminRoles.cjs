
const express = require("express");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

router.use(requireAdmin);

const permissionGroups = [
  ["dashboard.view", "analytics.view"],
  [
    "properties.view",
    "properties.create",
    "properties.edit",
    "properties.delete",
    "properties.approve",
  ],
  [
    "users.view",
    "users.create",
    "users.edit",
    "users.delete",
    "users.manage_roles",
  ],
  ["reviews.view", "reviews.approve", "reviews.reject", "reviews.delete"],
  ["reports.view", "reports.respond", "reports.resolve", "messages.manage"],
  ["content.blog", "content.faqs", "content.hero", "content.team", "content.pages"],
  ["roles.view", "roles.create", "roles.edit", "roles.delete"],
  ["settings.view", "settings.edit"],
];

const allowedPermissions = new Set(permissionGroups.flat());

const defaultRoles = [
  {
    id: "role-super-admin",
    name: "Super Admin",
    description: "Full access to all TALPLACE administration features and settings.",
    permissions: [...allowedPermissions],
    status: "Active",
    system: true,
  },
  {
    id: "role-admin",
    name: "Administrator",
    description: "Manages properties, users, reviews, reports and website operations.",
    permissions: [
      "dashboard.view", "analytics.view",
      "properties.view", "properties.create", "properties.edit", "properties.approve",
      "users.view", "users.create", "users.edit",
      "reviews.view", "reviews.approve", "reviews.reject",
      "reports.view", "reports.respond", "reports.resolve", "messages.manage",
      "content.blog", "content.faqs", "content.hero", "content.team",
    ],
    status: "Active",
    system: false,
  },
  {
    id: "role-content-manager",
    name: "Content Manager",
    description: "Manages public website content, including blog posts, FAQs, slides and team profiles.",
    permissions: [
      "dashboard.view", "content.blog", "content.faqs",
      "content.hero", "content.team", "content.pages",
    ],
    status: "Active",
    system: false,
  },
  {
    id: "role-support",
    name: "Support Agent",
    description: "Handles customer reports, complaints and support conversations.",
    permissions: [
      "dashboard.view", "users.view", "properties.view", "reviews.view",
      "reports.view", "reports.respond", "reports.resolve", "messages.manage",
    ],
    status: "Active",
    system: false,
  },
];

function formatRole(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    permissions: row.permissions,
    status: row.status,
    system: row.system,
  };
}

async function seedDefaultRoles() {
  for (const role of defaultRoles) {
    await pool.query(
      `INSERT INTO public."AdminRoles"
        ("id", "name", "description", "permissions", "status", "system")
       VALUES ($1, $2, $3, $4::jsonb, $5, $6)
       ON CONFLICT ("id") DO NOTHING`,
      [
        role.id,
        role.name,
        role.description,
        JSON.stringify(role.permissions),
        role.status,
        role.system,
      ]
    );
  }
}

router.get("/", async (req, res) => {
  try {
    await seedDefaultRoles();

    const result = await pool.query(`
      SELECT *
      FROM public."AdminRoles"
      ORDER BY "system" DESC, "createdAt" ASC
    `);

    return res.json({
      success: true,
      roles: result.rows.map(formatRole),
    });
  } catch (error) {
    console.error("Load admin roles:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load roles.",
    });
  }
});

router.post("/", async (req, res) => {
  try {
    const { id, name, description, permissions, status } = req.body || {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a role name of no more than 100 characters.",
      });
    }

    if (
      typeof description !== "string" ||
      !description.trim() ||
      description.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid role description.",
      });
    }

    if (!Array.isArray(permissions) || permissions.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Select at least one permission.",
      });
    }

    if (
      permissions.some(
        (permission) =>
          typeof permission !== "string" ||
          !allowedPermissions.has(permission)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more permissions are invalid.",
      });
    }

    if (!["Active", "Inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role status.",
      });
    }

    const roleId =
      typeof id === "string" &&
      /^role-[a-zA-Z0-9_-]{1,100}$/.test(id) &&
      id !== "role-super-admin"
        ? id
        : `role-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const result = await pool.query(
      `INSERT INTO public."AdminRoles"
        ("id", "name", "description", "permissions", "status", "system")
       VALUES ($1, $2, $3, $4::jsonb, $5, FALSE)
       RETURNING *`,
      [
        roleId,
        name.trim(),
        description.trim(),
        JSON.stringify([...new Set(permissions)]),
        status,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Role created successfully.",
      role: formatRole(result.rows[0]),
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A role with this name already exists.",
      });
    }

    console.error("Create admin role:", error);
    return res.status(500).json({
      success: false,
      message: "Could not create role.",
    });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, permissions, status } = req.body || {};

    const existing = await pool.query(
      `SELECT * FROM public."AdminRoles" WHERE "id" = $1`,
      [id]
    );

    if (!existing.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Role not found.",
      });
    }

    const current = existing.rows[0];

    if (current.system) {
      return res.status(403).json({
        success: false,
        message: "System roles cannot be modified through this endpoint.",
      });
    }

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100 ||
      typeof description !== "string" ||
      !description.trim() ||
      description.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid role name and description.",
      });
    }

    if (
      !Array.isArray(permissions) ||
      permissions.length === 0 ||
      permissions.some(
        (permission) =>
          typeof permission !== "string" ||
          !allowedPermissions.has(permission)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Select valid permissions for this role.",
      });
    }

    if (!["Active", "Inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role status.",
      });
    }

    const result = await pool.query(
      `UPDATE public."AdminRoles"
       SET "name" = $1,
           "description" = $2,
           "permissions" = $3::jsonb,
           "status" = $4,
           "updatedAt" = NOW()
       WHERE "id" = $5 AND "system" = FALSE
       RETURNING *`,
      [
        name.trim(),
        description.trim(),
        JSON.stringify([...new Set(permissions)]),
        status,
        id,
      ]
    );

    return res.json({
      success: true,
      message: "Role updated successfully.",
      role: formatRole(result.rows[0]),
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A role with this name already exists.",
      });
    }

    console.error("Update admin role:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update role.",
    });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `DELETE FROM public."AdminRoles"
       WHERE "id" = $1 AND "system" = FALSE
       RETURNING "id"`,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Role not found or protected from deletion.",
      });
    }

    return res.json({
      success: true,
      message: "Role deleted successfully.",
    });
  } catch (error) {
    console.error("Delete admin role:", error);
    return res.status(500).json({
      success: false,
      message: "Could not delete role.",
    });
  }
});

module.exports = router;
