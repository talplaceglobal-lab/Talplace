"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  FileText,
  Eye,
  CalendarDays,
  ImagePlus,
  Upload,
  BookOpen,
  Clock,
  Tag,
  Image as ImageIcon,
} from "lucide-react";
import CustomPagination from "@/component/admin/CustomPagination";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/$/, "");

const BLOG_API = `${API_BASE}/api/admin/blog`;

async function blogRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}


async function uploadBlogImage(file) {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("Please select a valid image file.");
  }

  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`${BLOG_API}/upload`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.success || !data.image?.url) {
    throw new Error(data.message || "Image upload failed.");
  }

  return data.image.url;
}
const categories = [
  "Buying Guide",
  "Renting",
  "Investment",
  "Property News",
  "Selling Guide",
  "Lifestyle",
];

const emptyForm = {
  title: "",
  author: "",
  category: "Buying Guide",
  description: "",
  content: "",
  featuredImage: "",
  featuredAlt: "",
  contentImages: [],
  status: "Draft",
};

function formatDate(date) {
  if (!date) return "—";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}



function Field({ label, required, children, className = "" }) {
  return (
    <div className={className}>
      <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-200">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    Published:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    Draft:
      "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    Archived:
      "bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
        styles[status] || styles.Draft
      }`}
    >
      {status}
    </span>
  );
}

export default function AdminBlogPage() {
  const [posts, setPosts] = useState([]);
const [loadingPosts, setLoadingPosts] = useState(true);
const [savingPost, setSavingPost] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentsError, setCommentsError] = useState("");
  const [commentFilter, setCommentFilter] = useState("PENDING");
  const [updatingCommentId, setUpdatingCommentId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [modalOpen, setModalOpen] = useState(false);
  const [viewPost, setViewPost] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  const featuredInputRef = useRef(null);
  const contentInputRef = useRef(null);

  // Filter blog posts
  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return posts.filter((post) => {
      const matchesSearch =
        !query ||
        post.title.toLowerCase().includes(query) ||
        post.author.toLowerCase().includes(query) ||
        post.category.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" || post.status === statusFilter;

      const matchesCategory =
        categoryFilter === "All" || post.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [posts, search, statusFilter, categoryFilter]);

  // Calculate total pages and keep the displayed page within range.
  const totalPages = Math.max(
    1,
    Math.ceil(filteredPosts.length / pageSize)
  );

  const effectiveCurrentPage = Math.min(currentPage, totalPages);
useEffect(() => {
  let cancelled = false;

  async function loadPosts() {
    try {
      setLoadingPosts(true);
      setError("");

      const data = await blogRequest(BLOG_API);

      if (!cancelled) {
        setPosts(data.posts || []);
      }
    } catch (err) {
      if (!cancelled) {
        setError(err.message || "Unable to load blog posts.");
      }
    } finally {
      if (!cancelled) {
        setLoadingPosts(false);
      }
    }
  }

  loadPosts();

  return () => {
    cancelled = true;
  };
}, []);

  // Load guest comments for administrator moderation.
  useEffect(() => {
    let cancelled = false;

    async function loadModerationComments() {
      try {
        setCommentsLoading(true);
        setCommentsError("");

        const data = await blogRequest(
          `${BLOG_API}/comments?status=ALL`
        );

        if (!cancelled) {
          setComments(Array.isArray(data.comments) ? data.comments : []);
        }
      } catch (err) {
        if (!cancelled) {
          setCommentsError(err.message || "Unable to load comments.");
        }
      } finally {
        if (!cancelled) {
          setCommentsLoading(false);
        }
      }
    }

    loadModerationComments();

    return () => {
      cancelled = true;
    };
  }, []);
  // Display only the posts for the current page
  const paginatedPosts = useMemo(() => {
    const startIndex = (effectiveCurrentPage - 1) * pageSize;

    return filteredPosts.slice(startIndex, startIndex + pageSize);
  }, [filteredPosts, effectiveCurrentPage, pageSize]);

  const publishedCount = posts.filter(
    (post) => post.status === "Published"
  ).length;

  const draftCount = posts.filter(
    (post) => post.status === "Draft"
  ).length;

  const updateForm = (name, value) => {
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (post) => {
    setEditingId(post.id);
    setForm({
      ...emptyForm,
      ...post,
      contentImages: post.contentImages || [],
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

  const handleFeaturedImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError("Featured images must be 5 MB or smaller.");
      return;
    }

    try {
      setUploading(true);
      setError("");

      const image = await uploadBlogImage(file);

      updateForm("featuredImage", image);

      if (!form.featuredAlt) {
        updateForm(
          "featuredAlt",
          file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ")
        );
      }
    } catch (err) {
      setError(err.message || "Unable to upload the featured image.");
    } finally {
      setUploading(false);
    }
  };

  const handleContentImages = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";

    if (!files.length) return;

    const oversized = files.find(
      (file) => file.size > 5 * 1024 * 1024
    );

    if (oversized) {
      setError(`${oversized.name} is larger than 5 MB.`);
      return;
    }

    try {
      setUploading(true);
      setError("");

      const newImages = await Promise.all(
        files.map(async (file) => ({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          src: await uploadBlogImage(file),
          caption: "",
          alt: file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
        }))
      );

      setForm((previous) => ({
        ...previous,
        contentImages: [...previous.contentImages, ...newImages],
      }));
    } catch (err) {
      setError(err.message || "Unable to upload the content images.");
    } finally {
      setUploading(false);
    }
  };

  const updateContentImage = (id, name, value) => {
    setForm((previous) => ({
      ...previous,
      contentImages: previous.contentImages.map((image) =>
        image.id === id ? { ...image, [name]: value } : image
      ),
    }));
  };

  const removeContentImage = (id) => {
    setForm((previous) => ({
      ...previous,
      contentImages: previous.contentImages.filter(
        (image) => image.id !== id
      ),
    }));
  };

  const savePost = async (event) => {
  event.preventDefault();
  setError("");

  if (
    !form.title.trim() ||
    !form.author.trim() ||
    !form.description.trim() ||
    !form.content.trim()
  ) {
    setError(
      "Please fill in the title, author, excerpt, and full article."
    );
    return;
  }

  const postData = {
    ...form,
    title: form.title.trim(),
    author: form.author.trim(),
    description: form.description.trim(),
    content: form.content.trim(),
  };

  try {
    setSavingPost(true);

    const data = await blogRequest(
      editingId
        ? `${BLOG_API}/${editingId}`
        : BLOG_API,
      {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(postData),
      }
    );

    if (editingId) {
      setPosts((previous) =>
        previous.map((post) =>
          post.id === editingId ? data.post : post
        )
      );
    } else {
      setPosts((previous) => [data.post, ...previous]);
      setCurrentPage(1);
    }

    closeModal();
  } catch (err) {
    setError(err.message || "Unable to save blog post.");
  } finally {
    setSavingPost(false);
  }
};




  const deletePost = async (post) => {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${post.title}"?`
  );

  if (!confirmed) return;

  try {
    setError("");

    await blogRequest(`${BLOG_API}/${post.id}`, {
      method: "DELETE",
    });

    setPosts((previous) =>
      previous.filter((item) => item.id !== post.id)
    );

    if (viewPost?.id === post.id) {
      setViewPost(null);
    }
  } catch (err) {
    setError(err.message || "Unable to delete blog post.");
  }
};

  const pendingCommentsCount = comments.filter(
    (comment) => comment.status === "PENDING"
  ).length;

  const filteredComments = comments.filter(
    (comment) =>
      commentFilter === "ALL" || comment.status === commentFilter
  );

  async function updateCommentStatus(commentId, status) {
    try {
      setUpdatingCommentId(commentId);
      setCommentsError("");

      await blogRequest(
        `${BLOG_API}/comments/${encodeURIComponent(commentId)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      setComments((previous) =>
        previous.map((comment) =>
          comment.id === commentId
            ? { ...comment, status }
            : comment
        )
      );
    } catch (err) {
      setCommentsError(err.message || "Unable to update comment.");
    } finally {
      setUpdatingCommentId("");
    }
  }
  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0b1728] dark:text-white";

  const sectionClass =
    "rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033] sm:p-6";

  return (
    <div className="min-h-screen space-y-6 bg-gray-50 p-4 dark:bg-[#0b1728] sm:p-6 lg:p-8">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <BookOpen size={16} />
            <span>Content Management</span>
            <span>/</span>
            <span>Blog</span>
          </div>

          <h1 className="text-2xl font-black text-gray-900 dark:text-white sm:text-3xl">
            Blog Management
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Create articles, upload images, and manage your blog content.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#02344b]"
        >
          <Plus size={18} />
          Add Blog Post
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: "Total Blog Posts",
            value: posts.length,
            icon: FileText,
            color:
              "bg-blue-50 text-[#034361] dark:bg-blue-500/10 dark:text-blue-300",
          },
          {
            label: "Published Posts",
            value: publishedCount,
            icon: Eye,
            color:
              "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
          },
          {
            label: "Draft Posts",
            value: draftCount,
            icon: Clock,
            color:
              "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
          },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {stat.label}
                  </p>
                  <p className="mt-2 text-3xl font-black text-gray-900 dark:text-white">
                    {stat.value}
                  </p>
                </div>

                <div className={`rounded-xl p-3 ${stat.color}`}>
                  <Icon size={22} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Search and filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-[#102033] lg:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search blog posts, authors, categories..."
            className={`${inputClass} pl-11`}
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          className={`${inputClass} lg:w-52`}
        >
          <option value="All">All categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className={`${inputClass} lg:w-44`}
        >
          <option value="All">All statuses</option>
          <option value="Published">Published</option>
          <option value="Draft">Draft</option>
          <option value="Archived">Archived</option>
        </select>
      </div>

      {/* Blog table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/10 dark:bg-[#102033]">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-white/10">
          <div>
            <h2 className="font-bold text-gray-900 dark:text-white">
              All Blog Posts
            </h2>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {filteredPosts.length} posts found
            </p>
          </div>

          <FileText size={20} className="text-gray-400" />
        </div>

        {filteredPosts.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <FileText
              size={40}
              className="mx-auto mb-3 text-gray-300 dark:text-gray-600"
            />
            <p className="font-semibold text-gray-700 dark:text-gray-200">
              No blog posts found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Try another search or create a new post.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-gray-50 dark:bg-[#0b1728]">
                <tr className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  <th className="px-5 py-4 font-bold">Blog Post</th>
                  <th className="px-5 py-4 font-bold">Category</th>
                  <th className="px-5 py-4 font-bold">Author</th>
                  <th className="px-5 py-4 font-bold">Date</th>
                  <th className="px-5 py-4 font-bold">Status</th>
                  <th className="px-5 py-4 text-right font-bold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                {paginatedPosts.map((post) => (
                  <tr
                    key={post.id}
                    className="transition hover:bg-gray-50/80 dark:hover:bg-white/[0.03]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100 dark:bg-white/5">
                          {post.featuredImage ? (
                            <img
                              src={post.featuredImage}
                              alt={post.featuredAlt || post.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-gray-400">
                              <ImageIcon size={22} />
                            </div>
                          )}
                        </div>

                        <div className="max-w-xs">
                          <p className="font-bold text-gray-900 dark:text-white">
                            {post.title}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
                            {post.description}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300">
                        <Tag size={14} />
                        {post.category}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">
                      {post.author}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">
                      {formatDate(post.date)}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={post.status} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewPost(post)}
                          title="View post"
                          aria-label={`View ${post.title}`}
                          className="rounded-lg p-2 text-gray-500 transition hover:bg-blue-50 hover:text-[#034361] dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditModal(post)}
                          title="Edit post"
                          aria-label={`Edit ${post.title}`}
                          className="rounded-lg p-2 text-gray-500 transition hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-white/10"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() => deletePost(post)}
                          title="Delete post"
                          aria-label={`Delete ${post.title}`}
                          className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-white/10"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Custom pagination */}
        <div className="border-t border-gray-100 px-4 py-4 dark:border-white/10 sm:px-5">
          <CustomPagination
            currentPage={effectiveCurrentPage}
            totalItems={filteredPosts.length}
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
      </div>

      {/* Guest comment moderation */}
      <section className={sectionClass}>
        <div className="flex flex-col gap-4 border-b border-gray-100 pb-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Blog Comments
              </h2>
              {pendingCommentsCount > 0 && (
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                  {pendingCommentsCount} awaiting approval
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Review guest submissions before they appear on public articles.
            </p>
          </div>

          <select
            value={commentFilter}
            onChange={(event) => setCommentFilter(event.target.value)}
            className={`${inputClass} sm:w-48`}
            aria-label="Filter comments by status"
          >
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="ALL">All comments</option>
          </select>
        </div>

        {commentsError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
          >
            {commentsError}
          </div>
        )}

        {commentsLoading ? (
          <p className="py-10 text-center text-sm text-gray-500">
            Loading comments...
          </p>
        ) : filteredComments.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-semibold text-gray-700 dark:text-gray-200">
              No comments in this category
            </p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Guest comments will appear here when submitted.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {filteredComments.map((comment) => (
              <article
                key={comment.id}
                className="rounded-xl border border-gray-200 p-4 dark:border-white/10 sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="font-bold text-gray-900 dark:text-white">
                      {comment.name}
                    </h3>
                    <p className="mt-1 break-all text-xs text-gray-500 dark:text-gray-400">
                      {comment.email}
                    </p>
                    <p className="mt-2 text-xs text-[#034361] dark:text-blue-300">
                      Article: {comment.postTitle || "Unknown article"}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {comment.createdAt
                        ? new Date(comment.createdAt).toLocaleString("en-NG")
                        : "Date unavailable"}
                    </p>
                  </div>

                  <span
                    className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-bold ${
                      comment.status === "APPROVED"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                        : comment.status === "REJECTED"
                          ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
                    }`}
                  >
                    {comment.status}
                  </span>
                </div>

                <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-gray-700 dark:text-gray-300">
                  {comment.comment}
                </p>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4 dark:border-white/10">
                  {comment.status !== "APPROVED" && (
                    <button
                      type="button"
                      disabled={updatingCommentId === comment.id}
                      onClick={() => updateCommentStatus(comment.id, "APPROVED")}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {updatingCommentId === comment.id
                        ? "Updating..."
                        : "Approve"}
                    </button>
                  )}

                  {comment.status !== "REJECTED" && (
                    <button
                      type="button"
                      disabled={updatingCommentId === comment.id}
                      onClick={() => updateCommentStatus(comment.id, "REJECTED")}
                      className="rounded-lg border border-red-200 px-4 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-500/20 dark:text-red-400 dark:hover:bg-red-500/10"
                    >
                      {updatingCommentId === comment.id
                        ? "Updating..."
                        : "Reject"}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      {/* Create / edit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="my-auto w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#102033]">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-5 py-4 dark:border-white/10 dark:bg-[#102033] sm:px-7">
              <div>
                <h2 className="text-xl font-black text-gray-900 dark:text-white">
                  {editingId ? "Edit Blog Post" : "Create Blog Post"}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Add your article details, featured image, and content images.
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

            <form onSubmit={savePost}>
              <div className="space-y-5 p-5 sm:p-7">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
                  >
                    {error}
                  </div>
                )}

                {/* Blog information */}
                <section className={sectionClass}>
                  <div className="mb-5 flex items-center gap-3">
                    <div className="rounded-xl bg-blue-50 p-2.5 text-[#034361] dark:bg-blue-500/10 dark:text-blue-300">
                      <FileText size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white">
                        Blog Information
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Basic details about your article
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field
                      label="Post Title"
                      required
                      className="sm:col-span-2"
                    >
                      <input
                        required
                        value={form.title}
                        onChange={(event) =>
                          updateForm("title", event.target.value)
                        }
                        placeholder="Enter an engaging blog title"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Author" required>
                      <input
                        required
                        value={form.author}
                        onChange={(event) =>
                          updateForm("author", event.target.value)
                        }
                        placeholder="Author name"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Category" required>
                      <select
                        required
                        value={form.category}
                        onChange={(event) =>
                          updateForm("category", event.target.value)
                        }
                        className={inputClass}
                      >
                        {categories.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field
                      label="Short Description / Excerpt"
                      required
                      className="sm:col-span-2"
                    >
                      <textarea
                        required
                        rows={3}
                        maxLength={300}
                        value={form.description}
                        onChange={(event) =>
                          updateForm("description", event.target.value)
                        }
                        placeholder="Write a short summary for the blog listing..."
                        className={`${inputClass} resize-y`}
                      />
                      <p className="mt-1 text-right text-xs text-gray-400">
                        {form.description.length}/300
                      </p>
                    </Field>
                  </div>
                </section>

                {/* Featured image */}
                <section className={sectionClass}>
                  <div className="mb-5 flex items-center gap-3">
                    <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                      <ImageIcon size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white">
                        Featured Image
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        The main image shown on your blog card and article
                      </p>
                    </div>
                  </div>

                  {form.featuredImage ? (
                    <div className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-white/10">
                      <img
                        src={form.featuredImage}
                        alt={form.featuredAlt || "Featured image preview"}
                        className="max-h-80 w-full bg-gray-50 object-contain dark:bg-[#0b1728]"
                      />

                      <button
                        type="button"
                        onClick={() => featuredInputRef.current?.click()}
                        className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-bold text-gray-800 shadow-lg hover:bg-gray-100"
                      >
                        <Upload size={16} />
                        Change Image
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          updateForm("featuredImage", "");
                          updateForm("featuredAlt", "");
                        }}
                        className="absolute right-3 top-3 rounded-lg bg-white p-2 text-red-600 shadow-lg hover:bg-red-50"
                        title="Remove featured image"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => featuredInputRef.current?.click()}
                      className="flex min-h-48 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center transition hover:border-[#034361] hover:bg-blue-50/40 dark:border-white/15 dark:bg-[#0b1728] dark:hover:bg-white/[0.03]"
                    >
                      <div className="mb-3 rounded-xl bg-white p-3 text-[#034361] shadow-sm dark:bg-[#102033] dark:text-blue-300">
                        <ImagePlus size={26} />
                      </div>
                      <p className="font-bold text-gray-800 dark:text-white">
                        Click to upload featured image
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        PNG, JPG, WEBP · Maximum 5 MB
                      </p>
                    </button>
                  )}

                  <input
                    ref={featuredInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFeaturedImage}
                    className="hidden"
                  />

                  <div className="mt-4">
                    <Field label="Featured Image Alt Text">
                      <input
                        value={form.featuredAlt}
                        onChange={(event) =>
                          updateForm("featuredAlt", event.target.value)
                        }
                        placeholder="Describe the featured image for accessibility"
                        className={inputClass}
                      />
                    </Field>
                  </div>
                </section>

                {/* Article content */}
                <section className={sectionClass}>
                  <div className="mb-5 flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                      <BookOpen size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white">
                        Full Article Content
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Write the full blog post, including headings and paragraphs
                      </p>
                    </div>
                  </div>

                  <Field label="Article Body" required>
                    <textarea
                      required
                      rows={12}
                      value={form.content}
                      onChange={(event) =>
                        updateForm("content", event.target.value)
                      }
                      placeholder={
                        "Write your full article here...\n\nAdd a heading on its own line, followed by paragraphs. Upload content images in the section below to include them in your article."
                      }
                      className={`${inputClass} resize-y leading-7`}
                    />
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      This editor currently supports plain text with line breaks.
                      A rich-text editor can be integrated for formatted headings,
                      links, and inline image placement.
                    </p>
                  </Field>
                </section>

                {/* Content images */}
                <section className={sectionClass}>
                  <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-purple-50 p-2.5 text-purple-700 dark:bg-purple-500/10 dark:text-purple-300">
                        <ImagePlus size={20} />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 dark:text-white">
                          Article Images
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {form.contentImages.length} content image
                          {form.contentImages.length === 1 ? "" : "s"} added
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => contentInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#034361] px-4 py-2.5 text-sm font-bold text-[#034361] transition hover:bg-blue-50 dark:border-blue-300 dark:text-blue-300 dark:hover:bg-white/5"
                    >
                      <Plus size={17} />
                      Add Images
                    </button>

                    <input
                      ref={contentInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      multiple
                      onChange={handleContentImages}
                      className="hidden"
                    />
                  </div>

                  {form.contentImages.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-gray-300 px-4 py-10 text-center dark:border-white/15">
                      <ImagePlus
                        size={30}
                        className="mx-auto mb-3 text-gray-400"
                      />
                      <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                        No article images yet
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Add images to accompany your article sections.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {form.contentImages.map((image, index) => (
                        <div
                          key={image.id}
                          className="grid gap-4 rounded-xl border border-gray-200 p-3 dark:border-white/10 sm:grid-cols-[150px_minmax(0,1fr)] sm:p-4"
                        >
                          <div className="relative">
                            <img
                              src={image.src}
                              alt={image.alt || `Article image ${index + 1}`}
                              className="h-40 w-full rounded-lg bg-gray-100 object-cover dark:bg-[#0b1728] sm:h-full sm:min-h-36"
                            />
                            <span className="absolute left-2 top-2 rounded-md bg-black/70 px-2 py-1 text-xs font-bold text-white">
                              Image {index + 1}
                            </span>
                          </div>

                          <div className="space-y-3">
                            <Field label="Image Caption">
                              <input
                                value={image.caption}
                                onChange={(event) =>
                                  updateContentImage(
                                    image.id,
                                    "caption",
                                    event.target.value
                                  )
                                }
                                placeholder="Caption displayed below the image"
                                className={inputClass}
                              />
                            </Field>

                            <Field label="Image Alt Text">
                              <input
                                value={image.alt}
                                onChange={(event) =>
                                  updateContentImage(
                                    image.id,
                                    "alt",
                                    event.target.value
                                  )
                                }
                                placeholder="Describe the image"
                                className={inputClass}
                              />
                            </Field>

                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => removeContentImage(image.id)}
                                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 dark:hover:bg-red-500/10"
                              >
                                <Trash2 size={15} />
                                Remove Image
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Publishing settings */}
                <section className={sectionClass}>
                  <div className="mb-4 flex items-center gap-3">
                    <div className="rounded-xl bg-gray-100 p-2.5 text-gray-700 dark:bg-white/10 dark:text-gray-200">
                      <CalendarDays size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white">
                        Publishing Settings
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Choose the status of this article
                      </p>
                    </div>
                  </div>

                  <Field label="Post Status" required>
                    <select
                      value={form.status}
                      onChange={(event) =>
                        updateForm("status", event.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="Draft">Draft — Save without publishing</option>
                      <option value="Published">Published — Ready to publish</option>
                      <option value="Archived">
                        Archived — Hide from active listings
                      </option>
                    </select>
                  </Field>
                </section>
              </div>

              {/* Modal footer */}
              <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-gray-200 bg-white px-5 py-4 dark:border-white/10 dark:bg-[#102033] sm:flex-row sm:justify-end sm:px-7">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-bold text-gray-700 transition hover:bg-gray-50 dark:border-white/10 dark:text-gray-200 dark:hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={uploading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#02344b] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {uploading ? (
                    "Processing images..."
                  ) : (
                    <>
                      <FileText size={17} />
                      {editingId ? "Save Changes" : "Save Blog Post"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View post modal */}
      {viewPost && (
        <div
          className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setViewPost(null);
          }}
        >
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#102033]">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-white/10 sm:px-7">
              <h2 className="font-black text-gray-900 dark:text-white">
                Blog Post Preview
              </h2>
              <button
                type="button"
                onClick={() => setViewPost(null)}
                aria-label="Close preview"
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 sm:p-7">
              {viewPost.featuredImage && (
                <img
                  src={viewPost.featuredImage}
                  alt={viewPost.featuredAlt || viewPost.title}
                  className="mb-6 max-h-[400px] w-full rounded-xl object-cover"
                />
              )}

              <div className="mb-4 flex flex-wrap items-center gap-3">
                <StatusBadge status={viewPost.status} />
                <span className="text-sm text-gray-500">
                  {viewPost.category}
                </span>
                <span className="text-sm text-gray-500">
                  {formatDate(viewPost.date)}
                </span>
              </div>

              <h1 className="text-2xl font-black leading-tight text-gray-900 dark:text-white sm:text-3xl">
                {viewPost.title}
              </h1>

              <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                By {viewPost.author}
              </p>

              <p className="mt-5 rounded-xl bg-gray-50 p-4 text-sm leading-6 text-gray-700 dark:bg-[#0b1728] dark:text-gray-300">
                {viewPost.description}
              </p>

              <div className="mt-6 space-y-4">
                {viewPost.content.split("\n").map((paragraph, index) =>
                  paragraph.trim() ? (
                    <p
                      key={index}
                      className="whitespace-pre-wrap text-sm leading-7 text-gray-700 dark:text-gray-300"
                    >
                      {paragraph}
                    </p>
                  ) : null
                )}
              </div>

              {viewPost.contentImages?.length > 0 && (
                <div className="mt-8 space-y-6">
                  <h3 className="font-bold text-gray-900 dark:text-white">
                    Article Images
                  </h3>

                  {viewPost.contentImages.map((image) => (
                    <figure key={image.id}>
                      <img
                        src={image.src}
                        alt={image.alt || ""}
                        className="max-h-[480px] w-full rounded-xl object-cover"
                      />
                      {image.caption && (
                        <figcaption className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
                          {image.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              )}

              <div className="mt-8 flex flex-col gap-3 border-t border-gray-200 pt-5 dark:border-white/10 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const post = viewPost;
                    setViewPost(null);
                    openEditModal(post);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white hover:bg-[#02344b]"
                >
                  <Pencil size={16} />
                  Edit Post
                </button>

                <button
                  type="button"
                  onClick={() => setViewPost(null)}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-bold text-gray-700 dark:border-white/10 dark:text-gray-200"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}