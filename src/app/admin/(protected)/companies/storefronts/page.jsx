"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  LoaderCircle,
  Mail,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const STATUS_OPTIONS = [
  { value: "PENDING_REVIEW", label: "Pending review" },
  { value: "APPROVED", label: "Approved" },
  { value: "CHANGES_REQUESTED", label: "Changes requested" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All submissions" },
];

const STATUS_STYLES = {
  PENDING_REVIEW: "bg-amber-100 text-amber-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  CHANGES_REQUESTED: "bg-orange-100 text-orange-800",
  REJECTED: "bg-red-100 text-red-800",
};

function formatStatus(status) {
  return String(status || "UNKNOWN").replaceAll("_", " ");
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
        STATUS_STYLES[status] || "bg-slate-100 text-slate-700"
      }`}
    >
      {formatStatus(status)}
    </span>
  );
}

function SectionHeading({ icon: Icon, children }) {
  return (
    <div className="mb-4 flex items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-700">
      <Icon size={19} className="text-indigo-600" />
      <h3 className="font-bold text-slate-900 dark:text-white">
        {children}
      </h3>
    </div>
  );
}

function ContentValue({ label, value }) {
  if (
    value === null ||
    value === undefined ||
    (typeof value === "string" && !value.trim())
  ) {
    return null;
  }

  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700 dark:text-slate-300">
        {typeof value === "object" ? JSON.stringify(value, null, 2) : String(value)}
      </p>
    </div>
  );
}

function ImagePreview({ src, alt }) {
  if (typeof src !== "string" || !src.trim()) {
    return (
      <div className="flex min-h-36 items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-400 dark:bg-slate-800">
        <span className="flex items-center gap-2">
          <ImageIcon size={18} />
          No image supplied
        </span>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
      {/* Remote storefront images are uploaded and supplied by the company. */}
      <img
        src={src}
        alt={alt}
        className="max-h-[420px] w-full object-cover"
        onError={(event) => {
          event.currentTarget.style.display = "none";
        }}
      />
    </div>
  );
}

function StorefrontPreview({ content }) {
  const hero = content?.hero || {};
  const about = content?.about || {};
  const contact = content?.contact || {};
  const services = Array.isArray(content?.services) ? content.services : [];
  const sections = Array.isArray(content?.sections) ? content.sections : [];

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">
        <div className="bg-slate-950 p-6 text-white">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-indigo-300">
            Storefront hero
          </p>
          <h2 className="text-2xl font-bold">
            {hero.headline || "No headline supplied"}
          </h2>
          {hero.subtitle && (
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
              {hero.subtitle}
            </p>
          )}
          {hero.ctaLabel && (
            <span className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold">
              {hero.ctaLabel}
            </span>
          )}
        </div>
        <div className="p-4">
          <ImagePreview src={hero.imageUrl} alt="Submitted hero background" />
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <ContentValue label="CTA label" value={hero.ctaLabel} />
            <ContentValue label="CTA destination" value={hero.ctaUrl} />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 p-5 dark:border-slate-700">
        <SectionHeading icon={Building2}>About the company</SectionHeading>
        <div className="space-y-4">
          {about.imageUrl ? (
            <div className="max-w-2xl overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              <ImagePreview
                src={about.imageUrl}
                alt="Submitted company About image"
              />
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No About image supplied.
            </p>
          )}
          <ContentValue label="Heading" value={about.heading} />
          <ContentValue label="About description" value={about.body} />
          <div className="grid gap-4 md:grid-cols-2">
            <ContentValue label="Mission" value={about.mission} />
            <ContentValue label="Vision" value={about.vision} />
            <ContentValue label="History" value={about.history} />
            <ContentValue label="Values" value={about.values} />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 p-5 dark:border-slate-700">
        <SectionHeading icon={ShieldCheck}>Services</SectionHeading>
        {services.length === 0 ? (
          <p className="text-sm text-slate-500">No services supplied.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {services.map((service, index) => (
              <div
                key={service?.id || index}
                className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800"
              >
                {typeof service === "string" ? (
                  <p className="text-sm text-slate-700 dark:text-slate-200">
                    {service}
                  </p>
                ) : (
                  <>
                    <ContentValue
                      label="Service title"
                      value={service?.title || service?.name}
                    />
                    <div className="mt-2">
                      <ContentValue
                        label="Description"
                        value={service?.description || service?.body}
                      />
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 p-5 dark:border-slate-700">
        <SectionHeading icon={FileText}>Custom sections</SectionHeading>
        {sections.length === 0 ? (
          <p className="text-sm text-slate-500">
            No additional sections supplied.
          </p>
        ) : (
          <div className="space-y-5">
            {sections.map((section, index) => (
              <article
                key={section?.id || index}
                className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800"
              >
                <h4 className="mb-2 font-bold text-slate-900 dark:text-white">
                  {section?.title || `Section ${index + 1}`}
                </h4>
                <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-300">
                  {section?.body || "No section text supplied."}
                </p>
                {section?.imageUrl && (
                  <div className="mt-4">
                    <ImagePreview
                      src={section.imageUrl}
                      alt={section.title || `Section ${index + 1}`}
                    />
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 p-5 dark:border-slate-700">
        <SectionHeading icon={Mail}>Contact information</SectionHeading>
        <div className="grid gap-4 sm:grid-cols-2">
          <ContentValue label="Email" value={contact.email} />
          <ContentValue label="Phone" value={contact.phone} />
          <ContentValue label="Address" value={contact.address} />
          <ContentValue label="Website" value={contact.website} />
        </div>
      </section>
    </div>
  );
}

export default function AdminStorefrontApprovalsPage() {
  const [status, setStatus] = useState("PENDING_REVIEW");
  const [submissions, setSubmissions] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 0,
  });
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const apiRequest = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      credentials: "include",
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      throw new Error(data.message || "The request could not be completed.");
    }

    return data;
  }, []);

  const loadQueue = useCallback(async (pageNumber = 1) => {
    setLoadingQueue(true);
    setError("");
    setNotice("");

    try {
      const query = new URLSearchParams({
        status,
        page: String(pageNumber),
        limit: "25",
      });

      const data = await apiRequest(
        `/api/admin/companies/storefronts?${query.toString()}`
      );

      const rows = Array.isArray(data.submissions) ? data.submissions : [];

      setSubmissions(rows);
      setPagination(
        data.pagination || {
          page: pageNumber,
          limit: 25,
          total: rows.length,
          totalPages: 1,
        }
      );

      if (selected) {
        const stillExists = rows.some(
          (item) => item.versionId === selected.versionId
        );

        if (!stillExists) {
          setSelected(null);
          setDetail(null);
        }
      }
    } catch (err) {
      setError(err.message || "Unable to load storefront submissions.");
    } finally {
      setLoadingQueue(false);
    }
  }, [apiRequest, selected, status]);

  const loadDetail = useCallback(async (submission) => {
    if (!submission?.companyId || !submission?.versionId) return;

    setSelected(submission);
    setDetail(null);
    setReviewNote("");
    setError("");
    setLoadingDetail(true);

    try {
      const data = await apiRequest(
        `/api/admin/companies/${encodeURIComponent(submission.companyId)}/storefronts/${encodeURIComponent(submission.versionId)}`
      );

      setDetail(data.submission || null);
    } catch (err) {
      setError(err.message || "Unable to load this storefront submission.");
    } finally {
      setLoadingDetail(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    const timer = Promise.resolve().then(() => loadQueue(1));
    return () => {
      void timer;
    };
  }, [loadQueue]);

  const submitReview = async (decision) => {
    if (!selected || reviewing) return;

    if (decision !== "APPROVED" && !reviewNote.trim()) {
      setError("Please provide feedback before submitting this decision.");
      return;
    }

    const decisionLabels = {
      APPROVED: "approve and publish this storefront version",
      CHANGES_REQUESTED: "request changes to this storefront",
      REJECTED: "reject this storefront submission",
    };

    if (!window.confirm(`Are you sure you want to ${decisionLabels[decision]}?`)) {
      return;
    }

    setReviewing(true);
    setError("");
    setNotice("");

    try {
      await apiRequest(
        `/api/admin/companies/${encodeURIComponent(selected.companyId)}/storefronts/${encodeURIComponent(selected.versionId)}/review`,
        {
          method: "PATCH",
          body: JSON.stringify({
            decision,
            reviewNote: reviewNote.trim(),
          }),
        }
      );

      setNotice(
        decision === "APPROVED"
          ? "Storefront approved. This version is now eligible for public display."
          : decision === "CHANGES_REQUESTED"
            ? "Changes requested. Your feedback has been recorded."
            : "Storefront submission rejected."
      );

      setDetail((current) =>
        current
          ? {
              ...current,
              status: decision,
              reviewNote: reviewNote.trim(),
              reviewedAt: new Date().toISOString(),
            }
          : current
      );

      await loadQueue(pagination.page);
    } catch (err) {
      setError(err.message || "Unable to submit the storefront review.");
    } finally {
      setReviewing(false);
    }
  };

  const canReview = detail?.status === "PENDING_REVIEW";
  const content = useMemo(() => {
    const value = detail?.content;
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : {};
  }, [detail]);

  return (
    <div className="min-h-screen space-y-6 bg-slate-50 p-4 dark:bg-slate-950 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-indigo-600">
            <ShieldCheck size={18} />
            Company content moderation
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Storefront Approvals
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            Review company storefront submissions before their content becomes
            publicly visible.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadQueue(pagination.page)}
          disabled={loadingQueue}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <RefreshCw size={16} className={loadingQueue ? "animate-spin" : ""} />
          Refresh queue
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {notice}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.6fr)]">
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 p-4 dark:border-slate-800">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-bold text-slate-900 dark:text-white">
                Submission queue
              </h2>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {pagination.total} total
              </span>
            </div>

            <label
              htmlFor="storefront-status-filter"
              className="mb-1.5 block text-xs font-semibold text-slate-500"
            >
              Filter submissions
            </label>
            <select
              id="storefront-status-filter"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setSelected(null);
                setDetail(null);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-[720px] overflow-y-auto">
            {loadingQueue ? (
              <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
                <LoaderCircle size={18} className="animate-spin" />
                Loading submissions...
              </div>
            ) : submissions.length === 0 ? (
              <div className="p-10 text-center">
                <FileText size={30} className="mx-auto mb-3 text-slate-300" />
                <p className="font-semibold text-slate-700 dark:text-slate-200">
                  No submissions found
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  There are no storefront submissions in this filter.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {submissions.map((submission) => {
                  const active =
                    selected?.versionId === submission.versionId;

                  return (
                    <button
                      type="button"
                      key={submission.versionId}
                      onClick={() => loadDetail(submission)}
                      className={`w-full p-4 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/70 ${
                        active
                          ? "bg-indigo-50 ring-1 ring-inset ring-indigo-200 dark:bg-indigo-950/30 dark:ring-indigo-900"
                          : ""
                      }`}
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {submission.companyName || "Unnamed company"}
                        </p>
                        <StatusBadge status={submission.status} />
                      </div>
                      <p className="text-xs text-slate-500">
                        Version {submission.version} ·{" "}
                        {submission.companyStatus || "Unknown company status"}
                      </p>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock3 size={13} />
                        Submitted {formatDate(submission.submittedAt)}
                      </p>
                      {submission.companyEmail && (
                        <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                          <Mail size={13} />
                          {submission.companyEmail}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 p-3 dark:border-slate-800">
            <span className="text-xs text-slate-500">
              Page {pagination.page || 1} of {Math.max(1, pagination.totalPages || 1)}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Previous page"
                disabled={loadingQueue || pagination.page <= 1}
                onClick={() => loadQueue(pagination.page - 1)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={
                  loadingQueue ||
                  !pagination.totalPages ||
                  pagination.page >= pagination.totalPages
                }
                onClick={() => loadQueue(pagination.page + 1)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </section>

        <section className="min-w-0 space-y-5">
          {!selected ? (
            <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
              <FileText size={36} className="mb-3 text-slate-300" />
              <h2 className="font-bold text-slate-800 dark:text-white">
                Select a storefront submission
              </h2>
              <p className="mt-2 max-w-sm text-sm text-slate-500">
                Choose an item from the queue to inspect its content and review
                the submitted version.
              </p>
            </div>
          ) : loadingDetail ? (
            <div className="flex min-h-80 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              <LoaderCircle size={20} className="animate-spin" />
              Loading storefront preview...
            </div>
          ) : detail ? (
            <>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                      Company submission
                    </p>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                      {detail.companyName}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Version {detail.version} · Submitted{" "}
                      {formatDate(detail.submittedAt)}
                    </p>
                  </div>
                  <StatusBadge status={detail.status} />
                </div>

                <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
                  <ContentValue
                    label="Company email"
                    value={detail.companyEmail}
                  />
                  <ContentValue
                    label="Company status"
                    value={detail.companyStatus}
                  />
                  <ContentValue
                    label="Phone"
                    value={detail.companyPhone}
                  />
                  <ContentValue
                    label="Company website"
                    value={detail.companyWebsite}
                  />
                  <ContentValue
                    label="Public company slug"
                    value={detail.companySlug}
                  />
                  <ContentValue
                    label="Reviewed at"
                    value={formatDate(detail.reviewedAt)}
                  />
                </div>

                {detail.companySlug && (
                  <a
                    href={`/companies/${encodeURIComponent(detail.companySlug)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    View current public storefront
                    <ExternalLink size={15} />
                  </a>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Submitted storefront content
                  </h2>
                  <span className="text-xs text-slate-500">
                    Version {detail.version}
                  </span>
                </div>
                <StorefrontPreview content={content} />
              </div>

              {detail.reviewNote && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="mb-2 font-bold text-slate-900 dark:text-white">
                    Previous review feedback
                  </h3>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">
                    {detail.reviewNote}
                  </p>
                </div>
              )}

              {canReview ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="font-bold text-slate-900 dark:text-white">
                    Review decision
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Approval makes this version eligible for public display.
                    The other decisions require feedback for the company.
                  </p>

                  <label
                    htmlFor="storefront-review-note"
                    className="mb-2 mt-5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Feedback or rejection reason
                  </label>
                  <textarea
                    id="storefront-review-note"
                    value={reviewNote}
                    onChange={(event) => setReviewNote(event.target.value)}
                    maxLength={5000}
                    rows={5}
                    placeholder="Explain what needs to change, or why this submission is being rejected..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <p className="mt-1 text-right text-xs text-slate-400">
                    {reviewNote.length}/5000
                  </p>

                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={reviewing}
                      onClick={() => submitReview("APPROVED")}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {reviewing ? (
                        <LoaderCircle size={16} className="animate-spin" />
                      ) : (
                        <CheckCircle2 size={16} />
                      )}
                      Approve & publish
                    </button>
                    <button
                      type="button"
                      disabled={reviewing || !reviewNote.trim()}
                      onClick={() => submitReview("CHANGES_REQUESTED")}
                      className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50"
                    >
                      <Send size={16} />
                      Request changes
                    </button>
                    <button
                      type="button"
                      disabled={reviewing || !reviewNote.trim()}
                      onClick={() => submitReview("REJECTED")}
                      className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      <XCircle size={16} />
                      Reject submission
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <p className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
                    <CheckCircle2 size={17} />
                    This submission has already been reviewed.
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              The submission details could not be displayed. Select it again
              from the queue to retry.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

