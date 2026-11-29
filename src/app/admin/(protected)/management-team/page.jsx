
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Upload,
  Search,
  Pencil,
  Trash2,
  Users,
  UserCheck,
  Star,
  X,
  Mail,
  Image as ImageIcon,
  LoaderCircle,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Power,
} from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const MANAGEMENT_TEAM_URL = `${API_URL}/api/admin/management-team`;

const EMPTY_FORM = {
  name: "",
  role: "",
  email: "",
  bio: "",
  image: "",
  featured: false,
  status: "Active",
};

async function managementTeamRequest(path = "", options = {}) {
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers = {
    ...(options.body && !isFormData
      ? { "Content-Type": "application/json" }
      : {}),
    ...options.headers,
  };

  const response = await fetch(`${MANAGEMENT_TEAM_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message ||
        `Request failed (${response.status}). Please try again.`
    );
  }

  return data;
}

function StatCard({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-700 dark:bg-[#102033]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>

        <div className="rounded-xl bg-[#FBF7E8] p-3 text-[#A88416]">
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
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
          : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />
      {status || "Inactive"}
    </span>
  );
}

function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-4 dark:border-slate-700 sm:px-6">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Page {page} of {totalPages}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ChevronLeft size={16} />
          Previous
        </button>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Next
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export default function ManagementTeamPage() {
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);

  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const imageInputRef = useRef(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  // Release temporary browser image previews when replaced or unmounted.
  useEffect(() => {
    return () => {
      if (imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const loadTeam = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const data = await managementTeamRequest();

      const members = Array.isArray(data)
        ? data
        : data.team || data.members || data.data || [];

      if (!Array.isArray(members)) {
        throw new Error("The server returned an invalid team list.");
      }

      setTeam(members);
    } catch (error) {
      console.error("Unable to load management team:", error);
      setPageError(error.message || "Unable to load management team.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  const activeCount = team.filter(
    (member) => member.status === "Active"
  ).length;

  const featuredCount = team.filter(
    (member) =>
      (member.featured === true || member.featured === 1) &&
      member.status === "Active"
  ).length;

  const filteredTeam = useMemo(() => {
    const term = search.trim().toLowerCase();

    return team.filter((member) => {
      const matchesSearch =
        !term ||
        [member.name, member.role, member.email]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term));

      const matchesStatus =
        statusFilter === "All" || member.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [team, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTeam.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const paginatedTeam = filteredTeam.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  function resetImageSelection() {
    setImageFile(null);
    setImagePreview("");

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  }

  function openCreateModal() {
    setEditingMember(null);
    setForm({ ...EMPTY_FORM });
    resetImageSelection();
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(member) {
    setEditingMember(member);
    setForm({
      name: member.name || "",
      role: member.role || "",
      email: member.email || "",
      bio: member.bio || "",
      image: member.image || "",
      featured: member.featured === true || member.featured === 1,
      status: member.status || "Active",
    });
    resetImageSelection();
    setFormError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingMember(null);
    setForm({ ...EMPTY_FORM });
    setFormError("");
    resetImageSelection();
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (!allowedTypes.includes(file.type)) {
      setFormError("Choose a JPG, PNG, WebP, or GIF image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormError("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    setFormError("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setFormError("");
    setPageError("");
    setSuccessMessage("");

    try {
      const payload = new FormData();

      payload.append("name", form.name.trim());
      payload.append("role", form.role.trim());
      payload.append("email", form.email.trim());
      payload.append("bio", form.bio.trim());
      payload.append("featured", String(Boolean(form.featured)));
      payload.append("status", form.status);

      // The Express backend uploads this file to Cloudinary.
      // Do not set Content-Type manually for FormData.
      if (imageFile) {
        payload.append("image", imageFile);
      }

      const path = editingMember
        ? `/${encodeURIComponent(editingMember.id)}`
        : "";

      await managementTeamRequest(path, {
        method: editingMember ? "PUT" : "POST",
        body: payload,
      });

      setSuccessMessage(
        editingMember
          ? "Team member updated successfully."
          : "Team member added successfully."
      );

      setModalOpen(false);
      setEditingMember(null);
      setForm({ ...EMPTY_FORM });
      resetImageSelection();

      await loadTeam();
    } catch (error) {
      console.error("Save team member error:", error);
      setFormError(error.message || "Unable to save team member.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(member) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${member.name}? This action cannot be undone.`
    );

    if (!confirmed) return;

    setActionId(member.id);
    setPageError("");
    setSuccessMessage("");

    try {
      await managementTeamRequest(`/${encodeURIComponent(member.id)}`, {
        method: "DELETE",
      });

      setSuccessMessage("Team member deleted successfully.");
      await loadTeam();
    } catch (error) {
      console.error("Unable to delete team member:", error);
      setPageError(error.message || "Unable to delete team member.");
    } finally {
      setActionId(null);
    }
  }

  async function handleStatusToggle(member) {
    const nextStatus =
      member.status === "Active" ? "Inactive" : "Active";

    setActionId(member.id);
    setPageError("");
    setSuccessMessage("");

    try {
      await managementTeamRequest(
        `/${encodeURIComponent(member.id)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      setSuccessMessage(
        `${member.name} is now ${nextStatus.toLowerCase()}.`
      );

      await loadTeam();
    } catch (error) {
      console.error("Unable to update team member status:", error);
      setPageError(error.message || "Unable to update status.");
    } finally {
      setActionId(null);
    }
  }

  async function handleFeaturedToggle(member) {
    const currentlyFeatured =
      member.featured === true || member.featured === 1;

    setActionId(member.id);
    setPageError("");
    setSuccessMessage("");

    try {
      await managementTeamRequest(
        `/${encodeURIComponent(member.id)}/featured`,
        {
          method: "PATCH",
          body: JSON.stringify({ featured: !currentlyFeatured }),
        }
      );

      setSuccessMessage(
        currentlyFeatured
          ? "Member removed from featured team members."
          : "Member added to featured team members."
      );

      await loadTeam();
    } catch (error) {
      console.error("Unable to update featured status:", error);
      setPageError(error.message || "Unable to update featured status.");
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="min-h-screen space-y-6 bg-slate-50 p-4 sm:p-6 lg:p-8 dark:bg-[#0b1524]">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-[#A88416]">
            Website content
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Management Team
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Add, edit, and manage the people displayed on your website.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#02334a]"
        >
          <Plus size={18} />
          Add Team Member
        </button>
      </div>

      {/* Page errors */}
      {pageError && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{pageError}</span>
          </div>

          <button
            type="button"
            onClick={loadTeam}
            className="inline-flex items-center gap-2 self-start font-semibold sm:self-center"
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      )}

      {/* Success message */}
      {successMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          <CheckCircle2 size={18} className="shrink-0" />
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            className="ml-auto"
            aria-label="Dismiss success message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Members"
          value={team.length}
          icon={Users}
          description="All management team members"
        />
        <StatCard
          title="Active Members"
          value={activeCount}
          icon={UserCheck}
          description="Currently active on the website"
        />
        <StatCard
          title="Featured Members"
          value={featuredCount}
          icon={Star}
          description="Active members marked as featured"
        />
      </div>

      {/* Search and filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-[#102033]">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by name, job title, or email..."
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 dark:border-slate-600 dark:bg-[#0b1524] dark:text-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#C9A227] dark:border-slate-600 dark:bg-[#0b1524] dark:text-white"
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          <button
            type="button"
            onClick={loadTeam}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Showing {filteredTeam.length} of {team.length} team members
        </p>
      </div>

      {/* Team members table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-[#102033]">
        <div className="border-b border-slate-200 px-4 py-4 sm:px-6 dark:border-slate-700">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Team Members
          </h2>
        </div>

        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-8 text-slate-500 dark:text-slate-400">
            <LoaderCircle
              size={28}
              className="animate-spin text-[#A88416]"
            />
            <p className="text-sm">Loading management team...</p>
          </div>
        ) : paginatedTeam.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 py-12 text-center">
            <div className="rounded-full bg-slate-100 p-4 dark:bg-slate-800">
              <Users size={28} className="text-slate-400" />
            </div>

            <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
              No team members found
            </h3>

            <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              {search || statusFilter !== "All"
                ? "Try changing your search or status filter."
                : "Add your first management team member to get started."}
            </p>

            {!search && statusFilter === "All" && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#034361] px-4 py-2.5 text-sm font-semibold text-white"
              >
                <Plus size={16} />
                Add Team Member
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/70">
                  <tr>
                    {[
                      "Image",
                      "Name & Bio",
                      "Role",
                      "Email",
                      "Featured",
                      "Status",
                      "Actions",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {paginatedTeam.map((member) => {
                    const isFeatured =
                      member.featured === true || member.featured === 1;

                    return (
                      <tr
                        key={member.id}
                        className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-4">
                          {member.image ? (
                            <img
                              src={member.image}
                              alt={`${member.name}'s profile`}
                              className="h-12 w-12 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-600"
                              loading="lazy"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FBF7E8] text-[#A88416]">
                              <Users size={20} />
                            </div>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {member.name}
                          </p>
                          <p className="mt-1 max-w-[220px] truncate text-xs text-slate-500 dark:text-slate-400">
                            {member.bio}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                          {member.role}
                        </td>

                        <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                          {member.email || "—"}
                        </td>

                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => handleFeaturedToggle(member)}
                            disabled={actionId === member.id}
                            aria-label={
                              isFeatured
                                ? "Remove featured status"
                                : "Mark as featured"
                            }
                            title={
                              isFeatured
                                ? "Remove from featured"
                                : "Mark as featured"
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                              isFeatured
                                ? "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
                                : "bg-slate-100 text-slate-500 hover:bg-amber-50 hover:text-amber-700 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            <Star
                              size={14}
                              fill={isFeatured ? "currentColor" : "none"}
                            />
                            {isFeatured ? "Featured" : "Feature"}
                          </button>
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={member.status} />
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleStatusToggle(member)}
                              disabled={actionId === member.id}
                              title={
                                member.status === "Active"
                                  ? "Deactivate member"
                                  : "Activate member"
                              }
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-[#034361] disabled:opacity-50 dark:hover:bg-slate-700"
                            >
                              <Power size={17} />
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditModal(member)}
                              title="Edit member"
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-slate-700"
                            >
                              <Pencil size={17} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(member)}
                              disabled={actionId === member.id}
                              title="Delete member"
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-slate-700"
                            >
                              {actionId === member.id ? (
                                <LoaderCircle
                                  size={17}
                                  className="animate-spin"
                                />
                              ) : (
                                <Trash2 size={17} />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              page={currentPage}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Add/Edit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="management-team-modal-title"
            className="my-auto max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-[#102033]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-6 dark:border-slate-700 dark:bg-[#102033]">
              <div>
                <h2
                  id="management-team-modal-title"
                  className="text-lg font-bold text-slate-900 dark:text-white"
                >
                  {editingMember ? "Edit Team Member" : "Add Team Member"}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Enter the member's information below.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                >
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="member-name"
                    className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="member-name"
                    name="name"
                    value={form.name}
                    onChange={updateField}
                    required
                    maxLength={150}
                    placeholder="Enter full name"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 dark:border-slate-600 dark:bg-[#0b1524] dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="member-role"
                    className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Job Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="member-role"
                    name="role"
                    value={form.role}
                    onChange={updateField}
                    required
                    maxLength={150}
                    placeholder="e.g. Managing Director"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 dark:border-slate-600 dark:bg-[#0b1524] dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="member-email"
                    className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="member-email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={updateField}
                      maxLength={255}
                      placeholder="name@example.com"
                      className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 dark:border-slate-600 dark:bg-[#0b1524] dark:text-white"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="member-bio"
                    className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Biography <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="member-bio"
                    name="bio"
                    value={form.bio}
                    onChange={updateField}
                    required
                    rows={4}
                    placeholder="Write a short biography..."
                    className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 dark:border-slate-600 dark:bg-[#0b1524] dark:text-white"
                  />
                </div>

                {/* Cloudinary image upload */}
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Profile Image
                  </label>

                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleImageChange}
                    className="hidden"
                  />

                  <div className="flex flex-col gap-4 rounded-xl border border-dashed border-slate-300 p-4 sm:flex-row sm:items-center dark:border-slate-600">
                    <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                      {imagePreview || form.image ? (
                        <img
                          src={imagePreview || form.image}
                          alt="Team member preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon
                          size={30}
                          className="text-slate-400"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900 dark:text-white">
                        Upload a profile image
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        JPG, PNG, WebP, or GIF. Maximum size: 5 MB.
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => imageInputRef.current?.click()}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#034361] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#02334a]"
                        >
                          <Upload size={16} />
                          Choose Image
                        </button>

                        {(imagePreview || form.image) && (
                          <button
                            type="button"
                            onClick={() => {
                              resetImageSelection();
                              setForm((previous) => ({
                                ...previous,
                                image: "",
                              }));
                            }}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:border-slate-600 dark:hover:bg-slate-800"
                          >
                            <X size={16} />
                            Remove
                          </button>
                        )}
                      </div>

                      {imageFile && (
                        <p className="mt-2 break-all text-xs text-slate-500 dark:text-slate-400">
                          Selected: {imageFile.name}
                        </p>
                      )}

                      {!imageFile && form.image && (
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                          Current image will be kept unless you remove it.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="member-status"
                    className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Status
                  </label>
                  <select
                    id="member-status"
                    name="status"
                    value={form.status}
                    onChange={updateField}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#C9A227] dark:border-slate-600 dark:bg-[#0b1524] dark:text-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div className="flex items-center sm:pt-7">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      name="featured"
                      checked={Boolean(form.featured)}
                      onChange={updateField}
                      className="h-4 w-4 accent-[#034361]"
                    />
                    <span className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                      <Star size={16} className="text-[#C9A227]" />
                      Featured member
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end dark:border-slate-700">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#02334a] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <LoaderCircle size={17} className="animate-spin" />
                  )}
                  {saving
                    ? "Saving..."
                    : editingMember
                      ? "Save Changes"
                      : "Add Team Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
