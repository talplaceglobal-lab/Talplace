
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Eye,
  ImagePlus,
  Upload,
  Images,
  ExternalLink,
  CheckCircle2,
  Clock,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";

import CustomPagination from "@/component/admin/CustomPagination";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const HERO_API = `${API_BASE}/api/admin/hero-slides`;

const emptyForm = {
  title: "",
  description: "",
  images: [],
  badgeText: "",
  buttonText: "Explore Properties",
  buttonLink: "/properties",
  secondaryButtonText: "Meet Our Agents",
  secondaryButtonLink: "/agents",
  status: "Active",
};

function normalizeHeroSlide(slide) {
  const images = Array.isArray(slide.images)
    ? slide.images
    : slide.imageUrl
      ? [slide.imageUrl]
      : [];

  return {
    ...emptyForm,
    ...slide,
    images,
    imageUrl: images[0] || "",
    status: slide.status || "Active",
  };
}

async function heroRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || "The request could not be completed."
    );
  }

  return data;
}

function StatusBadge({ status }) {
  const active = status === "Active";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
        active
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
          : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
      }`}
    >
      {active ? <CheckCircle2 size={13} /> : <Clock size={13} />}
      {status}
    </span>
  );
}

export default function HeroSlidesAdminPage() {
  const [slides, setSlides] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [modalOpen, setModalOpen] = useState(false);
  const [previewSlide, setPreviewSlide] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [error, setError] = useState("");
  const [pageError, setPageError] = useState("");
  const [loadingSlides, setLoadingSlides] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const imageInputRef = useRef(null);

  // Load slides from PostgreSQL through Express.
  const loadSlides = async () => {
    setLoadingSlides(true);
    setPageError("");

    try {
      const data = await heroRequest(HERO_API);

      setSlides((data.slides || []).map(normalizeHeroSlide));
    } catch (err) {
      setPageError(err.message || "Unable to load hero slides.");
    } finally {
      setLoadingSlides(false);
    }
  };

  useEffect(() => {
    loadSlides();
  }, []);

  const filteredSlides = useMemo(() => {
    const query = search.trim().toLowerCase();

    return slides.filter((slide) => {
      const matchesSearch =
        !query ||
        slide.title?.toLowerCase().includes(query) ||
        slide.description?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" || slide.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [slides, search, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredSlides.length / pageSize)
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedSlides = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;

    return filteredSlides.slice(startIndex, startIndex + pageSize);
  }, [filteredSlides, currentPage, pageSize]);

  const activeCount = slides.filter(
    (slide) => slide.status === "Active"
  ).length;

  const totalImages = slides.reduce(
    (total, slide) => total + slide.images.length,
    0
  );

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm, images: [] });
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (slide) => {
    const normalized = normalizeHeroSlide(slide);

    setEditingId(slide.id);
    setForm({
      ...emptyForm,
      ...normalized,
      images: [...normalized.images],
    });
    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (uploading || saving) return;

    setModalOpen(false);
    setEditingId(null);
    setForm({ ...emptyForm, images: [] });
    setError("");
  };

  // Upload each selected file to Cloudinary through Express.
  const handleImageUpload = async (event) => {
    const files = Array.from(event.target.files || []);

    if (!files.length) return;

    const validFiles = [];
    const errors = [];

    for (const file of files) {
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
      ];

      if (!allowedTypes.includes(file.type)) {
        errors.push(`${file.name} must be JPG, PNG, WEBP, or GIF.`);
        continue;
      }

      if (file.size > 5 * 1024 * 1024) {
        errors.push(`${file.name} exceeds the 5 MB limit.`);
        continue;
      }

      validFiles.push(file);
    }

    setError(errors.join(" "));

    if (!validFiles.length) {
      event.target.value = "";
      return;
    }

    setUploading(true);

    try {
      const uploadedImages = [];

      // Upload sequentially so failures are easier to identify.
      for (const file of validFiles) {
        const body = new FormData();
        body.append("image", file);

        const response = await fetch(`${HERO_API}/upload`, {
          method: "POST",
          credentials: "include",
          body,
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.message || `Unable to upload ${file.name}.`
          );
        }

        if (!data.image?.url) {
          throw new Error(`No image URL returned for ${file.name}.`);
        }

        uploadedImages.push(data.image.url);
      }

      setForm((previous) => ({
        ...previous,
        images: [...previous.images, ...uploadedImages],
      }));

      setError("");
    } catch (err) {
      setError(err.message || "Unable to upload the selected images.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const removeImage = (indexToRemove) => {
    setForm((previous) => ({
      ...previous,
      images: previous.images.filter(
        (_, index) => index !== indexToRemove
      ),
    }));
  };

  // Create a new database record or update an existing one.
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.title.trim()) {
      setError("Please enter a slide title.");
      return;
    }

    if (!form.description.trim()) {
      setError("Please enter a slide description.");
      return;
    }

    if (form.images.length === 0) {
      setError("Please upload at least one hero image.");
      return;
    }

    const slideData = {
      title: form.title.trim(),
      description: form.description.trim(),
      images: form.images,
      badgeText: form.badgeText.trim(),
      buttonText: form.buttonText.trim(),
      buttonLink: form.buttonLink.trim(),
      secondaryButtonText: form.secondaryButtonText.trim(),
      secondaryButtonLink: form.secondaryButtonLink.trim(),
      status: form.status,
    };

    setSaving(true);

    try {
      const url = editingId
        ? `${HERO_API}/${editingId}`
        : HERO_API;

      const data = await heroRequest(url, {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(slideData),
      });

      const savedSlide = normalizeHeroSlide(data.slide);

      setSlides((previous) =>
        editingId
          ? previous.map((slide) =>
              slide.id === editingId ? savedSlide : slide
            )
          : [savedSlide, ...previous]
      );

      setModalOpen(false);
      setEditingId(null);
      setForm({ ...emptyForm, images: [] });
      setError("");
    } catch (err) {
      setError(err.message || "Unable to save hero slide.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const slide = slides.find((item) => item.id === id);

    if (!slide) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${slide.title}"?`
    );

    if (!confirmed) return;

    setDeletingId(id);
    setPageError("");

    try {
      await heroRequest(`${HERO_API}/${id}`, {
        method: "DELETE",
      });

      setSlides((previous) =>
        previous.filter((item) => item.id !== id)
      );

      if (previewSlide?.id === id) {
        setPreviewSlide(null);
      }
    } catch (err) {
      setPageError(err.message || "Unable to delete hero slide.");
    } finally {
      setDeletingId(null);
    }
  };

  const toggleStatus = async (id) => {
    const slide = slides.find((item) => item.id === id);

    if (!slide) return;

    const updatedSlide = {
      ...slide,
      status: slide.status === "Active" ? "Inactive" : "Active",
    };

    setTogglingId(id);
    setPageError("");

    try {
      const data = await heroRequest(`${HERO_API}/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: updatedSlide.title,
          description: updatedSlide.description,
          images: updatedSlide.images,
          badgeText: updatedSlide.badgeText,
          buttonText: updatedSlide.buttonText,
          buttonLink: updatedSlide.buttonLink,
          secondaryButtonText: updatedSlide.secondaryButtonText,
          secondaryButtonLink: updatedSlide.secondaryButtonLink,
          status: updatedSlide.status,
        }),
      });

      const savedSlide = normalizeHeroSlide(data.slide);

      setSlides((previous) =>
        previous.map((item) => (item.id === id ? savedSlide : item))
      );

      if (previewSlide?.id === id) {
        setPreviewSlide(savedSlide);
      }
    } catch (err) {
      setPageError(err.message || "Unable to update slide status.");
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 text-gray-900 dark:bg-[#0b1728] dark:text-white sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#C9A227]">
              WEBSITE CONTENT
            </p>
            <h1 className="mt-1 text-2xl font-black sm:text-3xl">
              Hero Slides
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
              Manage your homepage hero content, images, buttons, and visibility.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 font-bold text-white transition hover:bg-[#045477]"
          >
            <Plus size={18} />
            Add Hero Slide
          </button>
        </div>

        {pageError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
          >
            <span>{pageError}</span>
            <button
              type="button"
              onClick={loadSlides}
              className="font-bold underline"
            >
              Retry
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Slides</p>
              <Images className="text-[#C9A227]" size={21} />
            </div>
            <p className="mt-3 text-3xl font-black">{slides.length}</p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500 dark:text-gray-400">Active Slides</p>
              <CheckCircle2 className="text-emerald-500" size={21} />
            </div>
            <p className="mt-3 text-3xl font-black">{activeCount}</p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Images</p>
              <ImagePlus className="text-[#C9A227]" size={21} />
            </div>
            <p className="mt-3 text-3xl font-black">{totalImages}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-[#102033] sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search hero slides..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/10 dark:bg-[#102033]">
          <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-white/10">
            <div>
              <h2 className="font-bold">All Hero Slides</h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {filteredSlides.length} slide(s) found
              </p>
            </div>
          </div>

          {loadingSlides ? (
            <div className="px-5 py-16 text-center text-sm text-gray-500">
              Loading hero slides...
            </div>
          ) : filteredSlides.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <Images size={38} className="mx-auto text-gray-400" />
              <h3 className="mt-4 font-bold">No hero slides found</h3>
              <p className="mt-2 text-sm text-gray-500">
                Add a slide or change your search filters.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 rounded-xl bg-[#034361] px-5 py-3 font-bold text-white"
              >
                Add Hero Slide
              </button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 dark:bg-[#0b1728] dark:text-gray-400">
                    <tr>
                      <th className="px-5 py-4">Slide</th>
                      <th className="px-5 py-4">Images</th>
                      <th className="px-5 py-4">Primary Button</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                    {paginatedSlides.map((slide) => {
                      const firstImage = slide.images[0];

                      return (
                        <tr
                          key={slide.id}
                          className="transition hover:bg-gray-50 dark:hover:bg-white/[0.03]"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              {firstImage ? (
                                <img
                                  src={firstImage}
                                  alt={slide.title}
                                  className="h-14 w-20 shrink-0 rounded-lg object-cover"
                                />
                              ) : (
                                <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-gray-100 dark:bg-white/5">
                                  <ImagePlus size={20} />
                                </div>
                              )}

                              <div className="max-w-xs">
                                <p className="font-bold">{slide.title}</p>
                                <p className="mt-1 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
                                  {slide.description}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 text-sm font-semibold dark:bg-white/5">
                              <Images size={15} />
                              {slide.images.length}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold">
                              {slide.buttonText || "—"}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              {slide.buttonLink || ""}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge status={slide.status} />
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setPreviewSlide(slide)}
                                title="Preview slide"
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-[#034361] dark:hover:bg-white/10 dark:hover:text-[#D4AF37]"
                              >
                                <Eye size={17} />
                              </button>

                              <button
                                type="button"
                                onClick={() => openEditModal(slide)}
                                title="Edit slide"
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-[#034361] dark:hover:bg-white/10 dark:hover:text-[#D4AF37]"
                              >
                                <Pencil size={17} />
                              </button>

                              <button
                                type="button"
                                disabled={togglingId === slide.id}
                                onClick={() => toggleStatus(slide.id)}
                                title={
                                  slide.status === "Active"
                                    ? "Deactivate slide"
                                    : "Activate slide"
                                }
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-white/10"
                              >
                                {slide.status === "Active" ? (
                                  <ToggleRight
                                    size={19}
                                    className="text-emerald-500"
                                  />
                                ) : (
                                  <ToggleLeft size={19} />
                                )}
                              </button>

                              <button
                                type="button"
                                disabled={deletingId === slide.id}
                                onClick={() => handleDelete(slide.id)}
                                title="Delete slide"
                                className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-50 dark:hover:bg-red-500/10"
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-gray-200 px-4 py-4 dark:border-white/10 sm:px-5">
                <CustomPagination
                  currentPage={currentPage}
                  totalItems={filteredSlides.length}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setCurrentPage(1);
                  }}
                  pageSizes={[5, 10, 20, 50, 100]}
                  showPageSize
                  showSummary
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Create / edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm sm:items-center sm:p-6">
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-white/10 sm:px-7">
              <div>
                <h2 className="text-lg font-black sm:text-xl">
                  {editingId ? "Edit Hero Slide" : "Create Hero Slide"}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Add content and upload multiple images.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={uploading || saving}
                className="rounded-xl p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-white/10"
                aria-label="Close modal"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="max-h-[72vh] space-y-5 overflow-y-auto p-5 sm:p-7">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
                  >
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-semibold">
                      Slide Title *
                    </label>
                    <input
                      value={form.title}
                      onChange={(event) => updateField("title", event.target.value)}
                      placeholder="Find Your Dream Home"
                      required
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-semibold">
                      Slide Description *
                    </label>
                    <textarea
                      value={form.description}
                      onChange={(event) => updateField("description", event.target.value)}
                      placeholder="Write a short description for your homepage hero..."
                      rows={4}
                      required
                      className="w-full resize-y rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-semibold">
                      Badge Text
                    </label>
                    <input
                      value={form.badgeText}
                      onChange={(event) => updateField("badgeText", event.target.value)}
                      placeholder="Your next chapter starts here"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <label className="block text-sm font-semibold">
                        Hero Images *
                      </label>
                      <span className="text-xs text-gray-500">
                        {form.images.length} selected
                      </span>
                    </div>

                    <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
                      Select multiple images. The homepage can rotate through every image attached to this slide.
                    </p>

                    <div className="rounded-xl border-2 border-dashed border-gray-300 p-4 dark:border-white/15 sm:p-5">
                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        multiple
                        onChange={handleImageUpload}
                        disabled={uploading || saving}
                        className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#034361] file:px-4 file:py-2 file:font-semibold file:text-white dark:text-gray-300"
                      />

                      <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                        <Upload size={15} />
                        JPG, PNG, WEBP, or GIF; maximum 5 MB per file.
                      </div>
                    </div>

                    {uploading && (
                      <p className="mt-3 text-sm font-medium text-[#C9A227]">
                        Uploading images to Cloudinary...
                      </p>
                    )}

                    {form.images.length > 0 && (
                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {form.images.map((image, index) => (
                          <div
                            key={`${index}-${image}`}
                            className="overflow-hidden rounded-xl border border-gray-200 dark:border-white/10"
                          >
                            <img
                              src={image}
                              alt={`Hero image ${index + 1}`}
                              className="h-28 w-full object-cover sm:h-36"
                            />

                            <div className="flex items-center justify-between gap-2 p-2">
                              <span className="truncate text-xs text-gray-500">
                                Image {index + 1}
                              </span>

                              <button
                                type="button"
                                onClick={() => removeImage(index)}
                                aria-label={`Remove image ${index + 1}`}
                                className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                              >
                                <X size={16} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Primary Button Text
                    </label>
                    <input
                      value={form.buttonText}
                      onChange={(event) => updateField("buttonText", event.target.value)}
                      placeholder="Explore Properties"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Primary Button Link
                    </label>
                    <input
                      value={form.buttonLink}
                      onChange={(event) => updateField("buttonLink", event.target.value)}
                      placeholder="/properties"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Secondary Button Text
                    </label>
                    <input
                      value={form.secondaryButtonText}
                      onChange={(event) => updateField("secondaryButtonText", event.target.value)}
                      placeholder="Meet Our Agents"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Secondary Button Link
                    </label>
                    <input
                      value={form.secondaryButtonLink}
                      onChange={(event) => updateField("secondaryButtonLink", event.target.value)}
                      placeholder="/agents"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-semibold">
                      Status
                    </label>
                    <select
                      value={form.status}
                      onChange={(event) => updateField("status", event.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-200 p-5 dark:border-white/10 sm:flex-row sm:px-7">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={uploading || saving}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-bold transition hover:bg-gray-50 disabled:opacity-50 dark:border-white/10 dark:hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={uploading || saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#045477] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CheckCircle2 size={17} />
                  {uploading
                    ? "Uploading images..."
                    : saving
                      ? "Saving..."
                      : editingId
                        ? "Save Changes"
                        : "Create Hero Slide"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Slide preview */}
      {previewSlide && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/70 p-3 backdrop-blur-sm sm:p-6">
          <div className="my-auto w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#102033]">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-white/10">
              <div>
                <h2 className="font-black">Hero Slide Preview</h2>
                <p className="mt-1 text-xs text-gray-500">
                  {previewSlide.images.length} image(s)
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPreviewSlide(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
                aria-label="Close preview"
              >
                <X size={20} />
              </button>
            </div>

            <div className="relative min-h-[360px] overflow-hidden bg-[#034361]">
              {previewSlide.images[0] && (
                <img
                  src={previewSlide.images[0]}
                  alt={previewSlide.title}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}

              <div className="absolute inset-0 bg-gradient-to-r from-[#061827]/90 via-[#061827]/60 to-transparent" />

              <div className="relative z-10 flex min-h-[360px] flex-col items-start justify-center p-6 text-white sm:p-10">
                {previewSlide.badgeText && (
                  <span className="rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm backdrop-blur">
                    {previewSlide.badgeText}
                  </span>
                )}

                <h3 className="mt-5 max-w-2xl text-3xl font-black sm:text-5xl">
                  {previewSlide.title}
                </h3>

                <p className="mt-4 max-w-xl text-sm leading-7 text-white/85 sm:text-base">
                  {previewSlide.description}
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  {previewSlide.buttonText && (
                    <span className="rounded-xl bg-[#D4AF37] px-5 py-3 font-bold text-[#102033]">
                      {previewSlide.buttonText}
                    </span>
                  )}

                  {previewSlide.secondaryButtonText && (
                    <span className="rounded-xl border border-white/60 px-5 py-3 font-bold">
                      {previewSlide.secondaryButtonText}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {previewSlide.images.length > 1 && (
              <div className="grid grid-cols-3 gap-3 p-4 sm:grid-cols-4">
                {previewSlide.images.map((image, index) => (
                  <img
                    key={`${index}-${image}`}
                    src={image}
                    alt={`Preview image ${index + 1}`}
                    className="h-20 w-full rounded-lg object-cover sm:h-24"
                  />
                ))}
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
              <StatusBadge status={previewSlide.status} />

              <div className="flex flex-wrap gap-2">
                <a
                  href={previewSlide.buttonLink || "/properties"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold dark:border-white/10"
                >
                  View destination <ExternalLink size={15} />
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setPreviewSlide(null);
                    openEditModal(previewSlide);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#034361] px-4 py-2.5 text-sm font-bold text-white"
                >
                  <Pencil size={15} /> Edit Slide
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
