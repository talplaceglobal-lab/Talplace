
"use client";

import { useEffect, useMemo, useState } from "react";
import {
    ShieldCheck,
    Shield,
    Users,
    LockKeyhole,
    Plus,
    Search,
    Pencil,
    Trash2,
    X,
    Check,
    ChevronDown,
    LayoutDashboard,
    House,
    UserRound,
    Star,
    MessageSquare,
    FileText,
    Settings,
    Headset,
    Eye,
    CircleCheck,
    CircleX,
    KeyRound,
    CheckCheck,
    RotateCcw,
} from "lucide-react";

const API_URL = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

async function rolesRequest(path = "", options = {}) {
    const response = await fetch(`${API_URL}/api/admin/roles${path}`, {
        ...options,
        credentials: "include",
        headers: {
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...options.headers,
        },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "The roles request failed.");
    }

    return data;
}

const permissionGroups = [
    {
        name: "Dashboard",
        icon: LayoutDashboard,
        permissions: [
            { id: "dashboard.view", label: "View dashboard" },
            { id: "analytics.view", label: "View analytics and statistics" },
        ],
    },
    {
        name: "Properties",
        icon: House,
        permissions: [
            { id: "properties.view", label: "View properties" },
            { id: "properties.create", label: "Create properties" },
            { id: "properties.edit", label: "Edit properties" },
            { id: "properties.delete", label: "Delete properties" },
            { id: "properties.approve", label: "Approve property listings" },
        ],
    },
    {
        name: "Users",
        icon: Users,
        permissions: [
            { id: "users.view", label: "View users" },
            { id: "users.create", label: "Create users" },
            { id: "users.edit", label: "Edit users" },
            { id: "users.delete", label: "Delete users" },
            { id: "users.manage_roles", label: "Assign user roles" },
        ],
    },
    {
        name: "Agent & Owner Reviews",
        icon: Star,
        permissions: [
            { id: "reviews.view", label: "View reviews" },
            { id: "reviews.approve", label: "Approve reviews" },
            { id: "reviews.reject", label: "Reject reviews" },
            { id: "reviews.delete", label: "Delete reviews" },
        ],
    },
    {
        name: "Reports & Support",
        icon: Headset,
        permissions: [
            { id: "reports.view", label: "View submitted reports" },
            { id: "reports.respond", label: "Respond to reports" },
            { id: "reports.resolve", label: "Resolve reports" },
            { id: "messages.manage", label: "Manage support messages" },
        ],
    },
    {
        name: "Website Content",
        icon: FileText,
        permissions: [
            { id: "content.blog", label: "Manage blog posts" },
            { id: "content.faqs", label: "Manage FAQs" },
            { id: "content.hero", label: "Manage hero slides" },
            { id: "content.team", label: "Manage team profiles" },
            { id: "content.pages", label: "Manage website pages" },
        ],
    },
    {
        name: "Roles & Permissions",
        icon: ShieldCheck,
        permissions: [
            { id: "roles.view", label: "View roles and permissions" },
            { id: "roles.create", label: "Create roles" },
            { id: "roles.edit", label: "Edit roles" },
            { id: "roles.delete", label: "Delete roles" },
        ],
    },
    {
        name: "System Settings",
        icon: Settings,
        permissions: [
            { id: "settings.view", label: "View settings" },
            { id: "settings.edit", label: "Edit settings" },
        ],
    },
];

const allPermissionIds = permissionGroups.flatMap((group) =>
    group.permissions.map((permission) => permission.id)
);

const fullAccessPermissions = [...allPermissionIds];



function MetricCard({ label, value, detail, icon: Icon, tone }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        {label}
                    </p>
                    <p className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
                        {value}
                    </p>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        {detail}
                    </p>
                </div>
                <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}
                >
                    <Icon size={21} />
                </div>
            </div>
        </div>
    );
}

function StatusBadge({ status }) {
    const active = status === "Active";

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${active
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                    : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                }`}
        >
            <span
                className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"
                    }`}
            />
            {status}
        </span>
    );
}

function PermissionPill({ children }) {
    return (
        <span className="inline-flex rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
            {children}
        </span>
    );
}

function RoleModal({ role, roles, onClose, onSave }) {
    const [name, setName] = useState(role?.name || "");
    const [description, setDescription] = useState(role?.description || "");
    const [status, setStatus] = useState(role?.status || "Active");
    const [permissions, setPermissions] = useState(role?.permissions || []);
    const [error, setError] = useState("");

    const editing = Boolean(role);
    const isProtectedRole = Boolean(role?.system);

    const togglePermission = (permissionId) => {
        setPermissions((current) =>
            current.includes(permissionId)
                ? current.filter((item) => item !== permissionId)
                : [...current, permissionId]
        );
    };

    const toggleGroup = (group) => {
        const ids = group.permissions.map((permission) => permission.id);
        const allSelected = ids.every((id) => permissions.includes(id));

        setPermissions((current) =>
            allSelected
                ? current.filter((id) => !ids.includes(id))
                : [...new Set([...current, ...ids])]
        );
    };

    const selectAll = () => setPermissions([...allPermissionIds]);
    const clearAll = () => setPermissions([]);

    const handleSubmit = (event) => {
        event.preventDefault();

        if (!name.trim()) {
            setError("Please enter a role name.");
            return;
        }

        if (!description.trim()) {
            setError("Please enter a description.");
            return;
        }

        if (permissions.length === 0) {
            setError("Select at least one permission for this role.");
            return;
        }

        const duplicate = roles.some(
            (item) =>
                item.id !== role?.id &&
                item.name.trim().toLowerCase() === name.trim().toLowerCase()
        );

        if (duplicate) {
            setError("A role with this name already exists.");
            return;
        }

        onSave({
            ...(role || {}),
            id: role?.id || `role-${Date.now()}`,
            name: name.trim(),
            description: description.trim(),
            status,
            permissions,
            system: role?.system || false,
        });
    };

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-5"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="role-modal-title"
                className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#102033]"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5 dark:border-white/10 sm:p-6">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#034361] dark:text-[#C9A227]">
                            <KeyRound size={17} />
                            ACCESS CONTROL
                        </div>
                        <h2
                            id="role-modal-title"
                            className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl"
                        >
                            {editing ? "Edit role" : "Create a new role"}
                        </h2>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Define the role and select the actions it can perform.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close role form"
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                    <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
                        <div className="grid gap-5 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-bold text-slate-700 dark:text-slate-200">
                                    Role name *
                                </label>
                                <input
                                    value={name}
                                    onChange={(event) => {
                                        setName(event.target.value);
                                        setError("");
                                    }}
                                    placeholder="e.g. Property Manager"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-bold text-slate-700 dark:text-slate-200">
                                    Role status
                                </label>
                                <select
                                    value={status}
                                    onChange={(event) => setStatus(event.target.value)}
                                    disabled={isProtectedRole}
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#034361] disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
                                >
                                    <option value="Active">Active</option>
                                    <option value="Inactive">Inactive</option>
                                </select>
                                {isProtectedRole && (
                                    <p className="mt-1 text-xs text-slate-500">
                                        The Super Admin role cannot be deactivated here.
                                    </p>
                                )}
                            </div>

                            <div className="md:col-span-2">
                                <label className="mb-2 block text-sm font-bold text-slate-700 dark:text-slate-200">
                                    Description *
                                </label>
                                <textarea
                                    value={description}
                                    onChange={(event) => {
                                        setDescription(event.target.value);
                                        setError("");
                                    }}
                                    placeholder="Explain the responsibilities of this role..."
                                    rows={3}
                                    className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
                                    required
                                />
                            </div>
                        </div>

                        <div className="border-t border-slate-200 pt-5 dark:border-white/10">
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                <div>
                                    <h3 className="font-black text-slate-900 dark:text-white">
                                        Assign permissions
                                    </h3>
                                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                        {permissions.length} of {allPermissionIds.length} permissions selected
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={selectAll}
                                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                                    >
                                        <span className="flex items-center gap-1.5">
                                            <CheckCheck size={14} />
                                            Select all
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={clearAll}
                                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                                    >
                                        Clear all
                                    </button>
                                </div>
                            </div>

                            <div className="mt-5 grid gap-4 xl:grid-cols-2">
                                {permissionGroups.map((group) => {
                                    const GroupIcon = group.icon;
                                    const selectedCount = group.permissions.filter(
                                        (permission) =>
                                            permissions.includes(permission.id)
                                    ).length;
                                    const allSelected =
                                        selectedCount === group.permissions.length;

                                    return (
                                        <div
                                            key={group.name}
                                            className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10"
                                        >
                                            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="rounded-lg bg-[#034361]/10 p-2 text-[#034361] dark:bg-[#C9A227]/10 dark:text-[#C9A227]">
                                                        <GroupIcon size={17} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                                                            {group.name}
                                                        </p>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                                            {selectedCount} of {group.permissions.length} selected
                                                        </p>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => toggleGroup(group)}
                                                    className="text-xs font-bold text-[#034361] hover:underline dark:text-[#C9A227]"
                                                >
                                                    {allSelected ? "Clear" : "Select all"}
                                                </button>
                                            </div>

                                            <div className="space-y-1 p-3">
                                                {group.permissions.map((permission) => {
                                                    const checked = permissions.includes(
                                                        permission.id
                                                    );

                                                    return (
                                                        <label
                                                            key={permission.id}
                                                            className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-3 transition ${checked
                                                                    ? "bg-[#034361]/5 dark:bg-[#C9A227]/5"
                                                                    : "hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                                                                }`}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={checked}
                                                                onChange={() =>
                                                                    togglePermission(permission.id)
                                                                }
                                                                className="h-4 w-4 shrink-0 accent-[#034361]"
                                                            />
                                                            <span className="flex-1 text-sm text-slate-700 dark:text-slate-300">
                                                                {permission.label}
                                                            </span>
                                                            {checked && (
                                                                <Check
                                                                    size={15}
                                                                    className="shrink-0 text-[#034361] dark:text-[#C9A227]"
                                                                />
                                                            )}
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {error && (
                            <p
                                role="alert"
                                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400"
                            >
                                {error}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 bg-slate-50 p-5 dark:border-white/10 dark:bg-[#0b1728]/50 sm:flex-row sm:p-6">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-white dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#02344b]"
                        >
                            {editing ? "Save changes" : "Create role"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function RolesPermissionsPage() {
    const [roles, setRoles] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [editingRole, setEditingRole] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [pageError, setPageError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        let cancelled = false;

        async function loadRoles() {
            setLoading(true);
            setPageError("");

            try {
                const data = await rolesRequest();

                if (!cancelled) {
                    setRoles(data.roles);
                }
            } catch (error) {
                if (!cancelled) {
                    setPageError(error.message);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadRoles();

        return () => {
            cancelled = true;
        };
    }, []);


   

    const filteredRoles = useMemo(() => {
        const query = search.trim().toLowerCase();

        return roles.filter((role) => {
            const matchesSearch =
                !query ||
                role.name.toLowerCase().includes(query) ||
                role.description.toLowerCase().includes(query);

            const matchesStatus =
                statusFilter === "All" || role.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [roles, search, statusFilter]);

    const activeCount = roles.filter((role) => role.status === "Active").length;
    const inactiveCount = roles.filter(
        (role) => role.status === "Inactive"
    ).length;

    const openCreateModal = () => {
        setEditingRole(null);
        setModalOpen(true);
    };

    const openEditModal = (role) => {
        setEditingRole(role);
        setModalOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
        setEditingRole(null);
    };

    const saveRole = async (role) => {
        setSaving(true);
        setPageError("");
        setNotice("");

        try {
            const isEditing = roles.some((item) => item.id === role.id);

            const data = await rolesRequest(
                isEditing ? `/${encodeURIComponent(role.id)}` : "",
                {
                    method: isEditing ? "PUT" : "POST",
                    body: JSON.stringify({
                        name: role.name,
                        description: role.description,
                        permissions: role.permissions,
                        status: role.status,
                    }),
                }
            );

            setRoles((current) =>
                isEditing
                    ? current.map((item) =>
                        item.id === data.role.id ? data.role : item
                    )
                    : [data.role, ...current]
            );

            setNotice(data.message);
            closeModal();
        } catch (error) {
            setPageError(error.message);
        } finally {
            setSaving(false);
        }
    };

    const toggleStatus = async (role) => {
        if (role.system) {
            setPageError("The Super Admin role is protected.");
            return;
        }

        setSaving(true);
        setPageError("");
        setNotice("");

        try {
            const data = await rolesRequest(
                `/${encodeURIComponent(role.id)}`,
                {
                    method: "PUT",
                    body: JSON.stringify({
                        name: role.name,
                        description: role.description,
                        permissions: role.permissions,
                        status: role.status === "Active" ? "Inactive" : "Active",
                    }),
                }
            );

            setRoles((current) =>
                current.map((item) =>
                    item.id === data.role.id ? data.role : item
                )
            );

            setNotice(data.message);
        } catch (error) {
            setPageError(error.message);
        } finally {
            setSaving(false);
        }
    };

    const deleteRole = async (role) => {
        if (role.system) {
            setPageError("System roles cannot be deleted.");
            return;
        }

        const confirmed = window.confirm(
            `Delete the "${role.name}" role? This cannot be undone.`
        );

        if (!confirmed) return;

        setSaving(true);
        setPageError("");
        setNotice("");

        try {
            const data = await rolesRequest(
                `/${encodeURIComponent(role.id)}`,
                { method: "DELETE" }
            );

            setRoles((current) =>
                current.filter((item) => item.id !== role.id)
            );

            setNotice(data.message);
        } catch (error) {
            setPageError(error.message);
        } finally {
            setSaving(false);
        }
    };

    const getPermissionLabels = (role) => {
        const selected = new Set(role.permissions || []);

        return permissionGroups.flatMap((group) =>
            group.permissions
                .filter((permission) => selected.has(permission.id))
                .map((permission) => permission.label)
        );
    };

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-6 dark:bg-[#0b1728] sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1600px] space-y-8">
                {/* Header */}
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#034361] dark:text-[#C9A227]">
                            <ShieldCheck size={18} />
                            ACCESS CONTROL
                        </div>
                        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                            Roles & Permissions
                        </h1>
                        <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400 sm:text-base">
                            Manage staff access and control which actions each role
                            can perform across TALPLACE.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#02344b]"
                    >
                        <Plus size={19} />
                        Create new role
                    </button>
                </div>

                {pageError && (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
                    >
                        {pageError}
                    </div>
                )}

                {notice && (
                    <div
                        role="status"
                        className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
                    >
                        {notice}
                    </div>
                )}

                {loading && (
                    <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-white/10 dark:bg-[#102033] dark:text-slate-400">
                        Loading roles from the database...
                    </div>
                )}

                {/* Summary cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                        label="Total roles"
                        value={roles.length}
                        detail="Configured access roles"
                        icon={Shield}
                        tone="bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400"
                    />
                    <MetricCard
                        label="Active roles"
                        value={activeCount}
                        detail="Available for assignment"
                        icon={CircleCheck}
                        tone="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                    />
                    <MetricCard
                        label="Inactive roles"
                        value={inactiveCount}
                        detail="Not available for new assignments"
                        icon={CircleX}
                        tone="bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                    />
                    <MetricCard
                        label="Available permissions"
                        value={allPermissionIds.length}
                        detail={`${permissionGroups.length} permission categories`}
                        icon={LockKeyhole}
                        tone="bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
                    />
                </div>

                {/* Role list */}
                <section className="space-y-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <h2 className="text-xl font-black text-slate-900 dark:text-white">
                                Manage roles
                            </h2>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                View assigned permissions and update access settings.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row">
                            <div className="relative">
                                <Search
                                    size={18}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search roles..."
                                    className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#102033] dark:text-white sm:w-64"
                                />
                            </div>

                            <select
                                value={statusFilter}
                                onChange={(event) => setStatusFilter(event.target.value)}
                                aria-label="Filter roles by status"
                                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#102033] dark:text-white"
                            >
                                <option value="All">All statuses</option>
                                <option value="Active">Active</option>
                                <option value="Inactive">Inactive</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                        {filteredRoles.map((role) => {
                            const permissionLabels = getPermissionLabels(role);
                            const visiblePermissions = permissionLabels.slice(0, 6);
                            const remaining = permissionLabels.length - visiblePermissions.length;

                            return (
                                <article
                                    key={role.id}
                                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-[#034361]/30 hover:shadow-md dark:border-white/10 dark:bg-[#102033] dark:hover:border-[#C9A227]/30"
                                >
                                    <div className="p-5 sm:p-6">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex min-w-0 items-start gap-3">
                                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#034361]/10 text-[#034361] dark:bg-[#C9A227]/10 dark:text-[#C9A227]">
                                                    {role.system ? (
                                                        <ShieldCheck size={23} />
                                                    ) : (
                                                        <Users size={23} />
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h3 className="text-lg font-black text-slate-900 dark:text-white">
                                                            {role.name}
                                                        </h3>
                                                        {role.system && (
                                                            <span className="rounded-md bg-[#C9A227]/15 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-[#9B7612] dark:text-[#C9A227]">
                                                                System role
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
                                                        {role.description}
                                                    </p>
                                                </div>
                                            </div>

                                            <StatusBadge status={role.status} />
                                        </div>

                                        <div className="mt-6">
                                            <div className="mb-3 flex items-center justify-between gap-2">
                                                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                                    Assigned permissions
                                                </p>
                                                <span className="text-xs font-bold text-[#034361] dark:text-[#C9A227]">
                                                    {role.permissions.length} permissions
                                                </span>
                                            </div>

                                            <div className="flex flex-wrap gap-2">
                                                {visiblePermissions.map((permission) => (
                                                    <PermissionPill key={permission}>
                                                        {permission}
                                                    </PermissionPill>
                                                ))}

                                                {remaining > 0 && (
                                                    <span className="inline-flex items-center rounded-lg bg-[#034361]/10 px-2.5 py-1.5 text-xs font-bold text-[#034361] dark:bg-[#C9A227]/10 dark:text-[#C9A227]">
                                                        +{remaining} more
                                                    </span>
                                                )}

                                                {permissionLabels.length === 0 && (
                                                    <span className="text-sm text-slate-400">
                                                        No permissions assigned
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-5 py-4 dark:border-white/10 dark:bg-white/[0.02] sm:px-6">
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(role)}
                                            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-[#034361] hover:bg-[#034361]/10 dark:text-[#C9A227] dark:hover:bg-[#C9A227]/10"
                                        >
                                            <Pencil size={16} />
                                            Edit permissions
                                        </button>

                                        <div className="flex items-center gap-2">
                                            {!role.system && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleStatus(role)}
                                                        className={`rounded-lg border px-3 py-2 text-xs font-bold transition ${role.status === "Active"
                                                                ? "border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-500/20 dark:text-amber-400 dark:hover:bg-amber-500/10"
                                                                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/20 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
                                                            }`}
                                                    >
                                                        {role.status === "Active" ? "Deactivate" : "Activate"}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => deleteRole(role)}
                                                        aria-label={`Delete ${role.name} role`}
                                                        title="Delete role"
                                                        className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-rose-200 hover:text-rose-600 dark:border-white/10 dark:hover:border-rose-500/20"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </>
                                            )}

                                            {role.system && (
                                                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                                    <LockKeyhole size={14} />
                                                    Protected role
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                    {filteredRoles.length === 0 && (
                        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center dark:border-white/10 dark:bg-[#102033]">
                            <Shield size={32} className="mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                            <h3 className="font-bold text-slate-900 dark:text-white">
                                No roles found
                            </h3>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                Try another search or create a new role.
                            </p>
                        </div>
                    )}
                </section>

                {/* Permission security note */}
                <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-500/20 dark:bg-sky-500/5 sm:p-5">
                    <div className="rounded-lg bg-sky-100 p-2 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400">
                        <ShieldCheck size={20} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sky-900 dark:text-sky-300">
                            Access control reminder
                        </h3>
                        <p className="mt-1 text-sm leading-6 text-sky-800 dark:text-sky-200/80">
                            This page currently saves roles in this browser. For real
                            security, connect roles to your database, assign them to
                            authenticated users, and enforce each permission in your
                            server-side routes and API endpoints.
                        </p>
                    </div>
                </div>
            </div>

            {modalOpen && (
                <RoleModal
                    key={editingRole?.id || "new-role"}
                    role={editingRole}
                    roles={roles}
                    onClose={closeModal}
                    onSave={saveRole}
                />
            )}
        </div>
    );
}
