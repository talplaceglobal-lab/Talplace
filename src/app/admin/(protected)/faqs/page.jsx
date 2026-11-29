
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Eye,
  CheckCircle2,
  FileText,
  Filter,
  HelpCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import CustomPagination from "@/component/admin/CustomPagination";

const STORAGE_KEY = "talplace-admin-faqs";

const categories = [
  "General",
  "Buying",
  "Renting",
  "Agents",
  "Payments",
];

const statuses = ["Published", "Draft"];

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const FAQ_API = `${API_BASE}/api/admin/faqs`;



const emptyForm = {
  question: "",
  answer: "",
  category: "General",
  status: "Draft",
};

function StatusBadge({ status }) {
  const published = status === "Published";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${published
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
          : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
        }`}
    >
      {published ? (
        <CheckCircle2 size={13} />
      ) : (
        <FileText size={13} />
      )}
      {status}
    </span>
  );
}




export default function FAQsPage() {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [modalOpen, setModalOpen] = useState(false);
  const [previewFaq, setPreviewFaq] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [expandedIds, setExpandedIds] = useState([]);




  async function faqRequest(url, options = {}) {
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
      throw new Error(data.message || "FAQ request failed.");
    }

    return data;
  }

  useEffect(() => {
    let cancelled = false;

    async function loadFaqs() {
      setLoading(true);

      try {
        const data = await faqRequest(FAQ_API);

        if (!cancelled) {
          setFaqs(data.faqs || []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadFaqs();

    return () => {
      cancelled = true;
    };
  }, []);


  // Load saved FAQs from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          setFaqs(parsed);
        }
      }
    } catch (storageError) {
      console.error("Unable to load FAQs:", storageError);
    }
  }, []);

  // Save FAQs
  const saveFaqs = (updatedFaqs) => {
    setFaqs(updatedFaqs);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedFaqs)
      );
      setError("");
    } catch (storageError) {
      console.error("Unable to save FAQs:", storageError);
      setError(
        "Your FAQs could not be saved in this browser. Storage may be unavailable."
      );
    }
  };

  // Search and filter FAQs
  const filteredFaqs = useMemo(() => {
    const query = search.trim().toLowerCase();

    return faqs.filter((faq) => {
      const question = (faq.question || "").toLowerCase();
      const answer = (faq.answer || "").toLowerCase();

      const matchesSearch =
        !query ||
        question.includes(query) ||
        answer.includes(query);

      const matchesCategory =
        categoryFilter === "All" ||
        faq.category === categoryFilter;

      const matchesStatus =
        statusFilter === "All" ||
        faq.status === statusFilter;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesStatus
      );
    });
  }, [faqs, search, categoryFilter, statusFilter]);

  // Reset pagination whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, categoryFilter, statusFilter]);

  // Calculate total pages
  const totalPages = Math.max(
    1,
    Math.ceil(filteredFaqs.length / pageSize)
  );

  // Keep current page valid when FAQs are deleted
  const safeCurrentPage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage !== safeCurrentPage) {
      setCurrentPage(safeCurrentPage);
    }
  }, [currentPage, safeCurrentPage]);

  // Only show FAQs belonging to the current page
  const paginatedFaqs = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * pageSize;

    return filteredFaqs.slice(
      startIndex,
      startIndex + pageSize
    );
  }, [filteredFaqs, safeCurrentPage, pageSize]);

  const publishedCount = faqs.filter(
    (faq) => faq.status === "Published"
  ).length;

  const draftCount = faqs.filter(
    (faq) => faq.status === "Draft"
  ).length;

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (faq) => {
    setEditingId(faq.id);
    setForm({
      question: faq.question || "",
      answer: faq.answer || "",
      category: faq.category || "General",
      status: faq.status || "Draft",
    });
    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
  };

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.question.trim()) {
      setError("Please enter the FAQ question.");
      return;
    }

    if (!form.answer.trim()) {
      setError("Please enter the FAQ answer.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        question: form.question.trim(),
        answer: form.answer.trim(),
        category: form.category,
        status: form.status,
      };

      const data = await faqRequest(
        editingId
          ? `${FAQ_API}/${encodeURIComponent(editingId)}`
          : FAQ_API,
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify(payload),
        }
      );

      if (editingId) {
        setFaqs((previous) =>
          previous.map((faq) =>
            faq.id === editingId ? data.faq : faq
          )
        );
      } else {
        setFaqs((previous) => [data.faq, ...previous]);
        setCurrentPage(1);
      }

      closeModal();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };



  const handleDelete = async (faq) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${faq.question}"?`
    );

    if (!confirmed) return;

    setError("");

    try {
      await faqRequest(
        `${FAQ_API}/${encodeURIComponent(faq.id)}`,
        { method: "DELETE" }
      );

      setFaqs((previous) =>
        previous.filter((item) => item.id !== faq.id)
      );

      if (previewFaq?.id === faq.id) {
        setPreviewFaq(null);
      }

      setExpandedIds((previous) =>
        previous.filter((id) => id !== faq.id)
      );
    } catch (err) {
      setError(err.message);
    }
  };



  const toggleStatus = async (faq) => {
    const status =
      faq.status === "Published" ? "Draft" : "Published";

    setError("");

    try {
      const data = await faqRequest(
        `${FAQ_API}/${encodeURIComponent(faq.id)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      setFaqs((previous) =>
        previous.map((item) =>
          item.id === faq.id ? data.faq : item
        )
      );

      if (previewFaq?.id === faq.id) {
        setPreviewFaq(data.faq);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleExpanded = (id) => {
    setExpandedIds((previous) =>
      previous.includes(id)
        ? previous.filter((itemId) => itemId !== id)
        : [...previous, id]
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 text-gray-900 dark:bg-[#0b1728] dark:text-white sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Page heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#C9A227]">
              WEBSITE CONTENT
            </p>

            <h1 className="mt-1 text-2xl font-black sm:text-3xl">
              Frequently Asked Questions
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
              Create and manage the questions and answers displayed
              to TALPLACE website visitors.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 font-bold text-white transition hover:bg-[#045477]"
          >
            <Plus size={18} />
            Add FAQ
          </button>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Total FAQs
              </p>
              <HelpCircle size={21} className="text-[#C9A227]" />
            </div>
            <p className="mt-3 text-3xl font-black">
              {faqs.length}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Published
              </p>
              <CheckCircle2
                size={21}
                className="text-emerald-500"
              />
            </div>
            <p className="mt-3 text-3xl font-black">
              {publishedCount}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Drafts
              </p>
              <FileText size={21} className="text-amber-500" />
            </div>
            <p className="mt-3 text-3xl font-black">
              {draftCount}
            </p>
          </div>
        </div>

        {/* Search and filters */}
        <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-[#102033] lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search questions and answers..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Filter
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <select
                value={categoryFilter}
                onChange={(event) =>
                  setCategoryFilter(event.target.value)
                }
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-9 pr-4 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
              >
                <option value="All">All categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
            >
              <option value="All">All statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* FAQ table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/10 dark:bg-[#102033]">
          <div className="flex flex-col justify-between gap-2 border-b border-gray-200 px-5 py-4 dark:border-white/10 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold">All FAQs</h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {filteredFaqs.length} FAQ(s) found
              </p>
            </div>
          </div>

          {filteredFaqs.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <HelpCircle
                size={40}
                className="mx-auto text-gray-400"
              />
              <h3 className="mt-4 font-bold">No FAQs found</h3>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Try another search or create a new FAQ.
              </p>

              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#034361] px-5 py-3 font-bold text-white"
              >
                <Plus size={17} />
                Add FAQ
              </button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1000px] text-left">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 dark:bg-[#0b1728] dark:text-gray-400">
                    <tr>
                      <th className="px-5 py-4">Question</th>
                      <th className="px-5 py-4">Category</th>
                      <th className="px-5 py-4">Answer</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                    {paginatedFaqs.map((faq) => {
                      const expanded = expandedIds.includes(faq.id);

                      return (
                        <tr
                          key={faq.id}
                          className="transition hover:bg-gray-50 dark:hover:bg-white/[0.03]"
                        >
                          {/* Question */}
                          <td className="px-5 py-4">
                            <div className="flex max-w-sm items-start gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#034361]/10 text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
                                <HelpCircle size={17} />
                              </div>

                              <div className="min-w-0">
                                <p className="font-bold leading-6">
                                  {faq.question}
                                </p>
                                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                  ID: {faq.id}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Category */}
                          <td className="px-5 py-4">
                            <span className="inline-flex whitespace-nowrap rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600 dark:bg-white/5 dark:text-gray-300">
                              {faq.category}
                            </span>
                          </td>

                          {/* Answer */}
                          <td className="px-5 py-4">
                            <div className="max-w-sm">
                              <p
                                className={`whitespace-pre-wrap text-sm leading-6 text-gray-600 dark:text-gray-300 ${expanded ? "" : "line-clamp-2"
                                  }`}
                              >
                                {faq.answer}
                              </p>

                              {faq.answer.length > 100 && (
                                <button
                                  type="button"
                                  onClick={() => toggleExpanded(faq.id)}
                                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#034361] hover:underline dark:text-[#D4AF37]"
                                >
                                  {expanded ? (
                                    <>
                                      Show less
                                      <ChevronUp size={14} />
                                    </>
                                  ) : (
                                    <>
                                      Read more
                                      <ChevronDown size={14} />
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          </td>

                          {/* Status */}
                          <td className="px-5 py-4">
                            <StatusBadge status={faq.status} />
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setPreviewFaq(faq)}
                                title="Preview FAQ"
                                aria-label={`Preview ${faq.question}`}
                                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-[#034361] dark:hover:bg-white/10 dark:hover:text-[#D4AF37]"
                              >
                                <Eye size={17} />
                              </button>

                              <button
                                type="button"
                                onClick={() => openEditModal(faq)}
                                title="Edit FAQ"
                                aria-label={`Edit ${faq.question}`}
                                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-[#034361] dark:hover:bg-white/10 dark:hover:text-[#D4AF37]"
                              >
                                <Pencil size={17} />
                              </button>

                              <button
                                type="button"
                                onClick={() => toggleStatus(faq)}
                                title={
                                  faq.status === "Published"
                                    ? "Move to Draft"
                                    : "Publish FAQ"
                                }
                                className="whitespace-nowrap rounded-lg px-2 py-2 text-xs font-bold text-gray-500 transition hover:bg-gray-100 hover:text-[#034361] dark:hover:bg-white/10 dark:hover:text-[#D4AF37]"
                              >
                                {faq.status === "Published"
                                  ? "Unpublish"
                                  : "Publish"}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDelete(faq)}
                                title="Delete FAQ"
                                aria-label={`Delete ${faq.question}`}
                                className="rounded-lg p-2 text-red-500 transition hover:bg-red-50 dark:hover:bg-red-500/10"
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

              {/* Custom pagination */}
              <div className="border-t border-gray-200 px-4 py-4 dark:border-white/10 sm:px-5">
                <CustomPagination
                  currentPage={safeCurrentPage}
                  totalItems={filteredFaqs.length}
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

      {/* Create / edit FAQ modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm sm:items-center sm:p-6">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-white/10 sm:px-7">
              <div>
                <h2 className="text-lg font-black sm:text-xl">
                  {editingId ? "Edit FAQ" : "Add New FAQ"}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Enter the question and its answer below.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-xl p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="space-y-5 p-5 sm:p-7">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Question *
                  </label>
                  <input
                    value={form.question}
                    onChange={(event) =>
                      updateField("question", event.target.value)
                    }
                    placeholder="Enter the frequently asked question"
                    required
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Answer *
                  </label>
                  <textarea
                    value={form.answer}
                    onChange={(event) =>
                      updateField("answer", event.target.value)
                    }
                    placeholder="Write a clear answer for website visitors..."
                    rows={6}
                    required
                    className="w-full resize-y rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm leading-6 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Category *
                    </label>
                    <select
                      value={form.category}
                      onChange={(event) =>
                        updateField("category", event.target.value)
                      }
                      required
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
                    >
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Status *
                    </label>
                    <select
                      value={form.status}
                      onChange={(event) =>
                        updateField("status", event.target.value)
                      }
                      required
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728]"
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-200 p-5 dark:border-white/10 sm:flex-row sm:px-7">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-bold transition hover:bg-gray-50 dark:border-white/10 dark:hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#045477] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <CheckCircle2 size={17} />
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create FAQ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FAQ preview modal */}
      {previewFaq && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm sm:p-6">
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-white/10">
              <h2 className="font-black">FAQ Preview</h2>

              <button
                type="button"
                onClick={() => setPreviewFaq(null)}
                aria-label="Close preview"
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#034361]/10 px-3 py-1 text-xs font-bold text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
                  {previewFaq.category}
                </span>
                <StatusBadge status={previewFaq.status} />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Question
                </p>
                <h3 className="mt-2 text-xl font-black leading-8">
                  {previewFaq.question}
                </h3>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Answer
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-gray-600 dark:text-gray-300">
                  {previewFaq.answer}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-200 p-5 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  const faqToEdit = previewFaq;
                  setPreviewFaq(null);
                  openEditModal(faqToEdit);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#034361] px-4 py-3 text-sm font-bold text-white"
              >
                <Pencil size={15} />
                Edit FAQ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
