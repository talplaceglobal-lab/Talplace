"use client";

import { useEffect, useState } from "react";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

export default function Comments({ slug }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    comment: "",
    website: "",
  });

  useEffect(() => {
    if (!slug) return;

    let cancelled = false;

    async function loadComments() {
      try {
        setLoading(true);
        setLoadError("");

        const response = await fetch(
          `${API_BASE}/api/blog/${encodeURIComponent(slug)}/comments`
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.message || "Unable to load comments.");
        }

        if (!cancelled) {
          setComments(Array.isArray(data.comments) ? data.comments : []);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err.message || "Unable to load comments.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadComments();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!form.name.trim() || !form.email.trim() || !form.comment.trim()) {
      setError("Please complete your name, email address and comment.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch(
        `${API_BASE}/api/blog/${encodeURIComponent(slug)}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            comment: form.comment,
            website: form.website,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit your comment.");
      }

      setMessage(
        data.message || "Your comment has been submitted and is awaiting approval."
      );
      setForm({ name: "", email: "", comment: "", website: "" });
    } catch (err) {
      setError(err.message || "Unable to submit your comment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-12 space-y-8" aria-labelledby="blog-comments-heading">
      <div>
        <h2
          id="blog-comments-heading"
          className="text-2xl font-bold text-gray-900"
        >
          Comments ({comments.length})
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Join the conversation. Comments are reviewed before they appear publicly.
        </p>
      </div>

      <div className="space-y-5">
        {loading ? (
          <p className="text-sm text-gray-500">Loading comments...</p>
        ) : loadError ? (
          <p className="text-sm text-red-600" role="alert">{loadError}</p>
        ) : comments.length === 0 ? (
          <p className="text-sm text-gray-500">
            No approved comments yet. Be the first to share your thoughts.
          </p>
        ) : (
          comments.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-gray-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-gray-900">{item.name}</h3>
                <time
                  className="text-xs text-gray-500"
                  dateTime={item.createdAt}
                >
                  {new Date(item.createdAt).toLocaleDateString()}
                </time>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-gray-700">
                {item.comment}
              </p>
            </article>
          ))
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-5"
      >
        <h3 className="text-lg font-semibold text-gray-900">
          Leave a comment
        </h3>

        <div>
          <label htmlFor="blog-comment-name" className="mb-1 block text-sm font-medium text-gray-700">
            Name
          </label>
          <input
            id="blog-comment-name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={120}
            required
            value={form.name}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58F1E]"
          />
        </div>

        <div>
          <label htmlFor="blog-comment-email" className="mb-1 block text-sm font-medium text-gray-700">
            Email address
          </label>
          <input
            id="blog-comment-email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            value={form.email}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58F1E]"
          />
          <p className="mt-1 text-xs text-gray-500">
            Your email address will not be displayed publicly.
          </p>
        </div>

        <div>
          <label htmlFor="blog-comment-message" className="mb-1 block text-sm font-medium text-gray-700">
            Comment
          </label>
          <textarea
            id="blog-comment-message"
            name="comment"
            rows={5}
            maxLength={5000}
            required
            value={form.comment}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#B58F1E]"
          />
        </div>

        <div
          aria-hidden="true"
          className="absolute -left-[10000px] h-px w-px overflow-hidden"
        >
          <label htmlFor="blog-comment-website">Website</label>
          <input
            id="blog-comment-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={handleChange}
          />
        </div>

        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        {message && <p className="text-sm text-green-700" role="status">{message}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-[#B58F1E] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Submitting..." : "Submit comment"}
        </button>
      </form>
    </section>
  );
}