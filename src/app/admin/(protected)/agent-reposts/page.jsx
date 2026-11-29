
"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  RefreshCw,
  Search,
  Building2,
  MapPin,
  UserRound,
  CalendarDays,
  Eye,
  CheckCircle2,
  XCircle,
  X,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
} from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    cache: "no-store",
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

function formatDate(value) {
  if (!value) return "Not available";

  return new Date(value).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatPrice(price, currency = "NGN") {
  const amount = Number(price || 0);

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function StatusBadge({ status }) {
  const approved = status === "APPROVED";

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
        approved
          ? "bg-emerald-100 text-emerald-700"
          : "bg-amber-100 text-amber-700"
      }`}
    >
      {status === "PENDING_REVIEW" ? "Pending review" : status}
    </span>
  );
}

export default function AdminAgentRepostsPage() {
  const [reposts, setReposts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");

  const [selectedRepost, setSelectedRepost] = useState(null);
  const [selectedMedia, setSelectedMedia] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const [reviewAction, setReviewAction] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const loadReposts = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setLoadError("");

    try {
      const data = await apiRequest("/api/admin/agent-reposts");
      setReposts(data.reposts || []);
    } catch (error) {
      setLoadError(error.message || "Unable to load agent reposts.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      void loadReposts();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [loadReposts]);

  const filteredReposts = reposts.filter((repost) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return [
      repost.title,
      repost.agentName,
      repost.agentEmail,
      repost.ownerName,
      repost.city,
      repost.state,
    ].some((value) => String(value || "").toLowerCase().includes(query));
  });

  async function openRepost(id) {
    setDetailLoading(true);
    setSelectedRepost(null);
    setSelectedMedia([]);
    setNotice("");

    try {
      const data = await apiRequest(
        `/api/admin/agent-reposts/${encodeURIComponent(id)}`
      );

      setSelectedRepost(data.repost);
      setSelectedMedia(data.media || []);
    } catch (error) {
      setNotice(error.message || "Unable to load repost details.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function submitReview(action) {
    if (!selectedRepost || saving) return;

    if (action === "REJECT" && !rejectionReason.trim()) {
      setNotice("Please provide a reason for rejecting this repost.");
      return;
    }

    const confirmed = window.confirm(
      action === "APPROVE"
        ? "Approve this agent repost? It will become eligible to appear on the agent's public profile."
        : "Reject this agent repost?"
    );

    if (!confirmed) return;

    setSaving(true);
    setNotice("");

    try {
      const data = await apiRequest(
        `/api/admin/agent-reposts/${encodeURIComponent(
          selectedRepost.id
        )}/review`,
        {
          method: "PATCH",
          body: JSON.stringify({
            action,
            rejectionReason:
              action === "REJECT" ? rejectionReason.trim() : undefined,
          }),
        }
      );

      setNotice(data.message || "Review completed successfully.");
      setSelectedRepost(null);
      setSelectedMedia([]);
      setRejectionReason("");
      setReviewAction("");

      await loadReposts(true);
    } catch (error) {
      setNotice(error.message || "Unable to complete this review.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 dark:bg-slate-950 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#c9a227]">
              PROPERTY MANAGEMENT
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#1d2d42] dark:text-white sm:text-3xl">
              Agent Property Reposts
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Review and moderate properties submitted by authorized agents.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadReposts(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Awaiting review
                </p>
                <p className="mt-2 text-3xl font-bold text-[#1d2d42] dark:text-white">
                  {reposts.length}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3 text-amber-600 dark:bg-amber-500/10">
                <CalendarDays size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Matching search
                </p>
                <p className="mt-2 text-3xl font-bold text-[#1d2d42] dark:text-white">
                  {filteredReposts.length}
                </p>
              </div>
              <div className="rounded-xl bg-blue-50 p-3 text-[#034361] dark:bg-blue-500/10 dark:text-blue-300">
                <Building2 size={23} />
              </div>
            </div>
          </div>
        </div>

        {notice && (
          <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {notice}
            <button
              type="button"
              onClick={() => setNotice("")}
              className="ml-auto"
              aria-label="Dismiss message"
            >
              <X size={17} />
            </button>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search property, agent, owner or location..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none focus:border-[#034361] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        {loadError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            {loadError}
            <button
              type="button"
              onClick={() => loadReposts()}
              className="ml-2 font-bold underline"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex min-h-60 items-center justify-center gap-3 text-slate-500">
            <Loader2 className="animate-spin" size={24} />
            Loading agent reposts...
          </div>
        ) : filteredReposts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
            <Building2
              size={38}
              className="mx-auto text-slate-400"
            />
            <h2 className="mt-4 font-bold text-slate-800 dark:text-white">
              No reposts awaiting review
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Agent submissions will appear here when they are ready for
              moderation.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredReposts.map((repost) => (
              <article
                key={repost.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="relative h-52 bg-slate-100 dark:bg-slate-800">
                  {repost.image ? (
                    <Image
                      src={repost.image}
                      alt={repost.title || "Property repost"}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 100vw, 400px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400">
                      <ImageIcon size={40} />
                    </div>
                  )}

                  <div className="absolute right-3 top-3">
                    <StatusBadge status={repost.status} />
                  </div>
                </div>

                <div className="space-y-3 p-5">
                  <div>
                    <h2 className="line-clamp-2 font-bold text-slate-900 dark:text-white">
                      {repost.title}
                    </h2>
                    <p className="mt-2 font-bold text-[#034361] dark:text-blue-300">
                      {formatPrice(repost.price, repost.currency)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <MapPin size={16} className="shrink-0" />
                    <span>
                      {[repost.city, repost.state].filter(Boolean).join(", ")}
                    </span>
                  </div>

                  <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                      <UserRound size={16} />
                      <span className="font-semibold">
                        {repost.agentName || "Agent"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Owner: {repost.ownerName || "Not available"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Submitted: {formatDate(repost.submittedAt)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openRepost(repost.id)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#034361] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#02516f]"
                  >
                    <Eye size={17} />
                    Inspect and review
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {(detailLoading || selectedRepost) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 sm:p-6">
          <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-700">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Repost review
                </h2>
                <p className="text-xs text-slate-500">
                  Inspect the submitted listing before making a decision.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedRepost(null);
                  setSelectedMedia([]);
                  setReviewAction("");
                  setRejectionReason("");
                }}
                className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close review"
              >
                <X size={21} />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex min-h-64 items-center justify-center gap-3 text-slate-500">
                <Loader2 size={24} className="animate-spin" />
                Loading repost details...
              </div>
            ) : selectedRepost ? (
              <div className="overflow-y-auto p-5">
                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="space-y-4">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                      {selectedRepost.title}
                    </h3>

                    <p className="text-xl font-bold text-[#034361] dark:text-blue-300">
                      {formatPrice(
                        selectedRepost.price,
                        selectedRepost.currency
                      )}
                    </p>

                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {selectedRepost.description}
                    </p>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                        <p className="text-xs text-slate-500">Property type</p>
                        <p className="mt-1 font-semibold">
                          {selectedRepost.propertyType || selectedRepost.type}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                        <p className="text-xs text-slate-500">Listing type</p>
                        <p className="mt-1 font-semibold">
                          {selectedRepost.listingType}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                        <p className="text-xs text-slate-500">Bedrooms</p>
                        <p className="mt-1 font-semibold">
                          {selectedRepost.bedrooms ?? "—"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                        <p className="text-xs text-slate-500">Bathrooms</p>
                        <p className="mt-1 font-semibold">
                          {selectedRepost.bathrooms ?? "—"}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-800">
                      <p className="font-bold">Location</p>
                      <p className="mt-1 text-slate-600 dark:text-slate-300">
                        {[
                          selectedRepost.address,
                          selectedRepost.city,
                          selectedRepost.state,
                          selectedRepost.country,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-800">
                      <p className="font-bold">Agent</p>
                      <p className="mt-1">
                        {selectedRepost.agentName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {selectedRepost.agentEmail}
                      </p>
                      <p className="mt-2 text-xs">
                        Verification:{" "}
                        {selectedRepost.agentVerificationStatus || "Unknown"}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-800">
                      <p className="font-bold">Original property owner</p>
                      <p className="mt-1">
                        {selectedRepost.ownerName || "Not available"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {selectedRepost.ownerEmail}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-3 font-bold text-slate-900 dark:text-white">
                      Submitted media ({selectedMedia.length})
                    </h3>

                    {selectedMedia.length === 0 ? (
                      <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500 dark:bg-slate-800">
                        No media uploaded.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        {selectedMedia.map((media) => (
                          <div
                            key={media.id}
                            className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
                          >
                            {media.mediaType === "IMAGE" ? (
                              <a
                                href={media.url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <div className="relative h-36 bg-slate-100 dark:bg-slate-800">
                                  <Image
                                    src={media.url}
                                    alt={media.altText || "Repost media"}
                                    fill
                                    unoptimized
                                    sizes="200px"
                                    className="object-cover"
                                  />
                                </div>
                              </a>
                            ) : (
                              <video
                                src={media.url}
                                controls
                                className="h-36 w-full bg-black object-contain"
                              />
                            )}
                            <p className="p-2 text-xs text-slate-500">
                              {media.mediaType}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-700">
                  {reviewAction === "REJECT" && (
                    <div className="mb-4">
                      <label className="mb-2 block text-sm font-bold text-slate-700 dark:text-slate-200">
                        Reason for rejection
                      </label>
                      <textarea
                        value={rejectionReason}
                        onChange={(event) =>
                          setRejectionReason(event.target.value)
                        }
                        rows={3}
                        maxLength={2000}
                        placeholder="Explain why this repost cannot be approved..."
                        className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-rose-400 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  )}

                  <div className="flex flex-col justify-end gap-3 sm:flex-row">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => {
                        if (reviewAction === "REJECT") {
                          setReviewAction("");
                          setRejectionReason("");
                        } else {
                          setReviewAction("REJECT");
                        }
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 px-5 py-3 text-sm font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:text-rose-300"
                    >
                      <XCircle size={17} />
                      {reviewAction === "REJECT"
                        ? "Cancel rejection"
                        : "Reject repost"}
                    </button>

                    {reviewAction === "REJECT" ? (
                      <button
                        type="button"
                        onClick={() => submitReview("REJECT")}
                        disabled={saving || !rejectionReason.trim()}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        {saving && <Loader2 size={17} className="animate-spin" />}
                        Confirm rejection
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => submitReview("APPROVE")}
                        disabled={saving}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {saving ? (
                          <Loader2 size={17} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={17} />
                        )}
                        Approve repost
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
