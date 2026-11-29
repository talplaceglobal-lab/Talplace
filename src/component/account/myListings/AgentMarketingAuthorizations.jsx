"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Handshake,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock3,
  Building2,
  ArrowUpRight,
  XCircle,
  ChevronDown,
  ChevronUp,
  Send,
  X,
  MessageSquare,
  History,
  ShieldCheck,
  CalendarDays,
  Percent,
  RotateCcw,
  Ban,
  EyeOff,
} from "lucide-react";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    cache: "no-store",
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "The request could not be completed.");
  }

  return data;
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString();
}

function formatMoney(value, currency = "NGN") {
  if (value === null || value === undefined || value === "") {
    return "Not specified";
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) return String(value);

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency || "NGN"} ${amount.toLocaleString()}`;
  }
}

function StatusBadge({ status }) {
  const normalized = String(status || "UNKNOWN").toUpperCase();

  const styles = {
    PENDING: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
    PENDING_ACCEPTANCE:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
    ACTIVE:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    ACCEPTED:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    REJECTED:
      "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
    EXPIRED:
      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    REVOKED:
      "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
    PROPOSED:
      "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
    SUPERSEDED:
      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  };

  const labels = {
    PENDING_ACCEPTANCE: "Awaiting acceptance",
    PROPOSED: "Awaiting response",
    SUPERSEDED: "Superseded",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${styles[normalized] ||
        "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
        }`}
    >
      {labels[normalized] || normalized.replaceAll("_", " ")}
    </span>
  );
}

function TermsSummary({ agreement }) {
  if (!agreement) return null;

  const rows = [
    {
      label: "Commission",
      value: `${agreement.commissionPercent ?? "Not specified"}%`,
      detail:
        agreement.commissionBasis === "RENTAL_VALUE"
          ? "Rental value"
          : agreement.commissionBasis === "SALE_PRICE"
            ? "Sale price"
            : agreement.commissionBasis || "Basis not specified",
    },
    {
      label: "Agreement duration",
      value: agreement.durationDays
        ? `${agreement.durationDays} days`
        : "Not specified",
    },
    {
      label: "Exclusivity",
      value: agreement.exclusivity ? "Exclusive" : "Non-exclusive",
    },
    {
      label: "Payment condition",
      value: String(
        agreement.paymentCondition || "Not specified"
      ).replaceAll("_", " "),
    },
    {
      label: "Current version",
      value: `Version ${agreement.termsVersion || 1}`,
    },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
      <dl className="divide-y divide-slate-100 dark:divide-slate-700">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid gap-1 px-4 py-3 sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-5"
          >
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {row.label}
            </dt>
            <dd className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {row.value}
              {row.detail && (
                <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">
                  ({row.detail})
                </span>
              )}
            </dd>
          </div>
        ))}

        <div className="grid gap-1 px-4 py-3 sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-5">
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Agreement status
          </dt>
          <dd>
            <StatusBadge status={agreement.status} />
          </dd>
        </div>

        {agreement.paymentNotes && (
          <div className="grid gap-1 px-4 py-3 sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-5">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Payment notes
            </dt>
            <dd className="whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
              {agreement.paymentNotes}
            </dd>
          </div>
        )}

        {agreement.terms && (
          <div className="grid gap-1 px-4 py-3 sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-5">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Additional terms
            </dt>
            <dd className="whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
              {agreement.terms}
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}
export default function AgentMarketingAuthorizations({
  onPendingCountChange,
}) {
  const [requests, setRequests] = useState([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [agreements, setAgreements] = useState({});
  const [expanded, setExpanded] = useState({});
  const [expandedHistory, setExpandedHistory] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [busyAction, setBusyAction] = useState("");
  const [responseNotes, setResponseNotes] = useState({});
  const [proposalModal, setProposalModal] = useState(null);
  const [proposalSubmitting, setProposalSubmitting] = useState(false);
  const [repostBusy, setRepostBusy] = useState({});

  const router = useRouter();

  const [proposalForm, setProposalForm] = useState({
    commissionPercent: "",
    commissionBasis: "SALE_PRICE",
    durationDays: "90",
    exclusivity: false,
    paymentCondition: "AFTER_COMPLETION",
    paymentNotes: "",
    terms: "",
  });

  const loadCurrentUser = useCallback(async () => {
    try {
      const data = await apiRequest("/api/auth/me");
      const user = data.user || data.currentUser || data;

      setCurrentUserId(
        String(user.id || user.user?.id || "")
      );
    } catch (err) {
      console.error("Unable to load current user:", err);
    }
  }, []);

  const loadAgreement = useCallback(async (agreementId) => {
    const data = await apiRequest(
      `/api/representations/agreements/${encodeURIComponent(agreementId)}`
    );

    setAgreements((current) => ({
      ...current,
      [agreementId]: {
        agreement: data.agreement,
        negotiationHistory: Array.isArray(data.negotiationHistory)
          ? data.negotiationHistory
          : [],
      },
    }));

    return data;
  }, []);

  const loadRequests = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");
    setActionError("");
    setActionMessage("");

    try {
      const data = await apiRequest("/api/representations/requests/sent");
      const sentRequests = Array.isArray(data.requests) ? data.requests : [];

      setRequests(sentRequests);

      return sentRequests;
    } catch (err) {
      console.error("Agent marketing authorizations error:", err);
      setError(err.message || "Unable to load your marketing authorizations.");
      return [];
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      void loadCurrentUser();
      void loadRequests();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [loadCurrentUser, loadRequests]);

  // Load agreement details for requests that have an agreement.
  useEffect(() => {
    const agreementIds = [
      ...new Set(
        requests
          .map((request) => request.agreementId)
          .filter(Boolean)
      ),
    ];

    agreementIds.forEach((agreementId) => {
      if (!agreements[agreementId]) {
        loadAgreement(agreementId).catch((err) => {
          console.error(
            `Unable to load agreement ${agreementId}:`,
            err
          );
        });
      }
    });
  }, [requests, agreements, loadAgreement]);

  const refreshAgreement = async (agreementId) => {
    await loadAgreement(agreementId);
    await loadRequests(true);
  };

  const handleProposalResponse = async (
    agreementId,
    termsVersion,
    action
  ) => {
    const actionLabel = action === "ACCEPT" ? "accept" : "reject";

    if (
      !window.confirm(
        `Are you sure you want to ${actionLabel} this proposal?`
      )
    ) {
      return;
    }

    const key = `${agreementId}-${action}`;
    setBusyAction(key);
    setActionError("");
    setActionMessage("");

    try {
      await apiRequest(
        `/api/representations/agreements/${encodeURIComponent(
          agreementId
        )}/respond-proposal`,
        {
          method: "PATCH",
          body: JSON.stringify({
            action,
            termsVersion,
            responseNote: responseNotes[agreementId] || "",
          }),
        }
      );

      setResponseNotes((current) => ({
        ...current,
        [agreementId]: "",
      }));

      await refreshAgreement(agreementId);

      setActionMessage(
        action === "ACCEPT"
          ? "You accepted the owner's proposal."
          : "You rejected the proposal. You can still submit a counterproposal."
      );
    } catch (err) {
      setActionError(err.message || "Unable to respond to this proposal.");
    } finally {
      setBusyAction("");
    }
  };

  const handleHideProposal = async (agreementId, proposalId) => {
    const key = `${agreementId}-${proposalId}-hide`;

    if (
      !window.confirm(
        "Remove this rejected or superseded proposal from your history view? The other party's history and the original record will not be changed."
      )
    ) {
      return;
    }

    setBusyAction(key);
    setActionError("");
    setActionMessage("");

    try {
      await apiRequest(
        `/api/representations/agreements/${encodeURIComponent(agreementId)}/proposals/${encodeURIComponent(proposalId)}/hide`,
        { method: "PATCH" }
      );

      setExpandedHistory((current) => {
        const next = { ...current };
        delete next[proposalId];
        return next;
      });

      await refreshAgreement(agreementId);
      setActionMessage("Proposal removed from your history view.");
    } catch (err) {
      setActionError(err.message || "Unable to hide this proposal.");
    } finally {
      setBusyAction("");
    }
  };
  const handleAcceptOriginalAgreement = async (agreementId) => {
    if (
      !window.confirm(
        "Do you want to accept the original representation agreement terms?"
      )
    ) {
      return;
    }

    setBusyAction(`${agreementId}-accept-original`);
    setActionError("");
    setActionMessage("");

    try {
      await apiRequest(
        `/api/representations/agreements/${encodeURIComponent(
          agreementId
        )}/accept`,
        {
          method: "PATCH",
          body: JSON.stringify({ termsVersion: 1 }),
        }
      );

      await refreshAgreement(agreementId);
      setActionMessage("You accepted the original agreement terms.");
    } catch (err) {
      setActionError(err.message || "Unable to accept the agreement.");
    } finally {
      setBusyAction("");
    }
  };

  const openCounterproposal = (request, agreement) => {
    setProposalForm({
      commissionPercent: String(
        agreement?.commissionPercent ??
        request.proposedCommission ??
        ""
      ),
      commissionBasis: agreement?.commissionBasis || "SALE_PRICE",
      durationDays: String(agreement?.durationDays || 90),
      exclusivity: Boolean(agreement?.exclusivity),
      paymentCondition:
        agreement?.paymentCondition || "AFTER_COMPLETION",
      paymentNotes: agreement?.paymentNotes || "",
      terms: "",
    });

    setProposalModal({
      agreementId: request.agreementId,
      propertyTitle: request.propertyTitle,
    });

    setActionError("");
  };

  const handleSubmitCounterproposal = async (event) => {
    event.preventDefault();

    if (!proposalModal?.agreementId) return;

    const commission = Number(proposalForm.commissionPercent);
    const duration = Number(proposalForm.durationDays);

    if (
      !Number.isFinite(commission) ||
      commission <= 0 ||
      commission > 100
    ) {
      setActionError("Commission must be greater than 0 and at most 100%.");
      return;
    }

    if (
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 3650
    ) {
      setActionError("Duration must be between 1 and 3,650 days.");
      return;
    }

    if (!proposalForm.terms.trim()) {
      setActionError("Please explain the terms of your counterproposal.");
      return;
    }

    setProposalSubmitting(true);
    setActionError("");

    try {
      await apiRequest(
        `/api/representations/agreements/${encodeURIComponent(
          proposalModal.agreementId
        )}/negotiate`,
        {
          method: "POST",
          body: JSON.stringify({
            commissionPercent: commission,
            commissionBasis: proposalForm.commissionBasis,
            durationDays: duration,
            exclusivity: proposalForm.exclusivity,
            paymentCondition: proposalForm.paymentCondition,
            paymentNotes: proposalForm.paymentNotes.trim(),
            terms: proposalForm.terms.trim(),
          }),
        }
      );

      const agreementId = proposalModal.agreementId;

      setProposalModal(null);
      await refreshAgreement(agreementId);
      setActionMessage(
        "Your counterproposal has been sent to the property owner."
      );
    } catch (err) {
      setActionError(err.message || "Unable to submit your counterproposal.");
    } finally {
      setProposalSubmitting(false);
    }
  };

  const handleEndNegotiation = async (agreementId) => {
    const reason = window.prompt(
      "Why do you want to end this negotiation? (Optional)"
    );

    if (reason === null) return;

    if (
      !window.confirm(
        "This will permanently end this negotiation. You will not be able to continue this agreement. Proceed?"
      )
    ) {
      return;
    }

    setBusyAction(`${agreementId}-end`);
    setActionError("");
    setActionMessage("");

    try {
      await apiRequest(
        `/api/representations/agreements/${encodeURIComponent(
          agreementId
        )}/end-negotiation`,
        {
          method: "PATCH",
          body: JSON.stringify({ reason }),
        }
      );

      await refreshAgreement(agreementId);
      setActionMessage("The negotiation has been ended.");
    } catch (err) {
      setActionError(err.message || "Unable to end the negotiation.");
    } finally {
      setBusyAction("");
    }
  };



  const handleCreateOrEditRepost = async (propertyId) => {
    if (!propertyId) {
      setActionError("The original property ID is missing.");
      return;
    }

    const key = String(propertyId);

    setRepostBusy((current) => ({
      ...current,
      [key]: true,
    }));

    setActionError("");
    setActionMessage("");

    try {
      const data = await apiRequest(
        `/api/agent-reposts/from-property/${encodeURIComponent(propertyId)}`,
        {
          method: "POST",
        }
      );

      const repostId = data.repost?.id;

      if (!repostId) {
        throw new Error("The server did not return a repost ID.");
      }

      router.push(
        `/agent/reposts/${encodeURIComponent(repostId)}/edit`
      );
    } catch (err) {
      setActionError(
        err.message || "Unable to create or open your property repost."
      );

      setRepostBusy((current) => ({
        ...current,
        [key]: false,
      }));
    }
  };


  const toggleExpanded = (requestId) => {
    setExpanded((current) => ({
      ...current,
      [requestId]: !current[requestId],
    }));
  };

  const pendingCount = requests.filter(
    (request) => request.status === "PENDING"
  ).length;


  useEffect(() => {
  onPendingCountChange?.(loading ? null : pendingCount);
}, [pendingCount, loading, onPendingCountChange]);

  const activeCount = requests.filter((request) => {
    const status =
      agreements[request.agreementId]?.agreement?.status ||
      request.agreementStatus;

    return status === "ACTIVE";
  }).length;

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c9a227]">
            Agent and owner collaboration
          </p>

          <h2 className="mt-2 text-2xl font-extrabold text-[#01163f] dark:text-white sm:text-3xl">
            Marketing Authorizations
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
            Track properties you have requested to market, communicate
            through proposals, and manage your representation agreements.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadRequests(true)}
          disabled={refreshing || loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw
            size={17}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-[#131e30]">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Total requests
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#034361] dark:text-white">
            {loading ? "0" : requests.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-[#131e30]">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Awaiting owner response
          </p>
          <p className="mt-2 text-2xl font-extrabold text-amber-600">
            {loading ? "0" : pendingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-[#131e30]">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Active agreements
          </p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-600">
            {loading ? "0" : activeCount}
          </p>
        </div>
      </div>

      {/* Feedback */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {actionError && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError("")}
            className="ml-auto"
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {actionMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <span>{actionMessage}</span>
          <button
            type="button"
            onClick={() => setActionMessage("")}
            className="ml-auto"
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Requests */}
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 dark:border-slate-700 dark:bg-[#131e30]">
          <Loader2 className="animate-spin text-[#c9a227]" size={28} />
          <span className="ml-3 text-sm text-slate-500 dark:text-slate-400">
            Loading your marketing authorizations...
          </span>
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-[#131e30]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#034361]/10">
            <Handshake size={27} className="text-[#034361] dark:text-[#c9a227]" />
          </div>

          <h3 className="mt-4 text-lg font-bold text-[#01163f] dark:text-white">
            No marketing requests yet
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
            When you request permission to market a property, it will appear
            here. You can track the owner&apos;s response and negotiate the terms.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((request) => {
            const agreementId = request.agreementId;
            const agreementData = agreementId
              ? agreements[agreementId]
              : null;
            const agreement = agreementData?.agreement || request;
            const history = agreementData?.negotiationHistory || [];
            const isExpanded = Boolean(expanded[request.id]);
            const agreementStatus =
              agreementData?.agreement?.status || request.agreementStatus;
            const isPendingRequest = request.status === "PENDING";
            const isAgreementPending =
              agreementStatus === "PENDING_ACCEPTANCE";
            const isAgreementActive = agreementStatus === "ACTIVE";
            const isNegotiationOpen = isAgreementPending;
            const currentVersion = Number(agreement.termsVersion || 1);

            const currentProposal = history.find(
              (item) =>
                Number(item.termsVersion) === currentVersion &&
                item.status === "PROPOSED"
            );

            const isOwnerProposal =
              Boolean(currentProposal) &&
              Boolean(currentUserId) &&
              String(currentProposal.proposerId) !== currentUserId;

            const ownerAccepted =
              Number(agreement.ownerAcceptedVersion) === currentVersion;

            const agentAccepted =
              Number(agreement.agentAcceptedVersion) === currentVersion;

            const agentHasAccepted =
              agentAccepted ||
              (currentProposal &&
                String(currentProposal.proposerId) === currentUserId);

            const agentCanAcceptOriginal =
              isAgreementPending &&
              currentVersion === 1 &&
              !agentAccepted;

            const requestStatusLabel = {
              PENDING: "Awaiting owner response",
              ACCEPTED: "Request accepted",
              REJECTED: "Request rejected",
            };

            return (
              <article
                key={request.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-[#131e30]"
              >
                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#c9a227]">
                          Representation request
                        </span>
                        <StatusBadge status={request.status} />
                        {agreementId && (
                          <StatusBadge status={agreementStatus} />
                        )}
                      </div>

                      <h3 className="mt-2 text-lg font-extrabold text-[#01163f] dark:text-white">
                        {request.propertyTitle || "Untitled property"}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {[request.address, request.city, request.state]
                          .filter(Boolean)
                          .join(", ") || "Property location not provided"}
                      </p>


                      {isAgreementActive && request.propertyId && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCreateOrEditRepost(request.propertyId)
                          }
                          disabled={Boolean(repostBusy[String(request.propertyId)])}
                          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#034361] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#02516f] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {repostBusy[String(request.propertyId)] ? (
                            <Loader2 size={17} className="animate-spin" />
                          ) : (
                            <Building2 size={17} />
                          )}
                          {repostBusy[String(request.propertyId)]
                            ? "Opening repost editor..."
                            : "View Authorized Property"}
                          {!repostBusy[String(request.propertyId)] && (
                            <ArrowUpRight size={16} />
                          )}
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpanded(request.id)}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {isExpanded ? "Hide details" : "View details"}
                      {isExpanded ? (
                        <ChevronUp size={17} />
                      ) : (
                        <ChevronDown size={17} />
                      )}
                    </button>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Property owner
                      </p>
                      <p className="mt-1 font-semibold text-slate-800 dark:text-slate-100">
                        {request.ownerName || "Property owner"}
                      </p>
                      {request.ownerEmail && (
                        <p className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">
                          {request.ownerEmail}
                        </p>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Submitted
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {formatDate(request.createdAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Proposed commission
                      </p>
                      <p className="mt-1 font-semibold text-slate-800 dark:text-slate-100">
                        {request.proposedCommission}%
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Property price
                      </p>
                      <p className="mt-1 font-semibold text-slate-800 dark:text-slate-100">
                        {formatMoney(request.price, request.currency)}
                      </p>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-5 space-y-4 border-t border-slate-100 pt-5 dark:border-slate-700">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Your original message
                        </p>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
                          {request.message || "No message provided."}
                        </p>
                      </div>

                      {request.ownerResponse && (
                        <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
                          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                            <MessageSquare size={15} />
                            Owner&apos;s response
                          </p>
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
                            {request.ownerResponse}
                          </p>
                        </div>
                      )}

                      {request.status === "REJECTED" && (
                        <p className="text-sm text-red-600 dark:text-red-300">
                          This representation request was rejected by the
                          property owner.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Request is still awaiting owner decision */}
                  {isPendingRequest && (
                    <div className="mt-5 flex items-start gap-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                      <Clock3 size={18} className="mt-0.5 shrink-0" />
                      <span>
                        Your request is awaiting the property owner&apos;s
                        response. Negotiation will become available once the
                        owner accepts your request and an agreement is
                        created.
                      </span>
                    </div>
                  )}

                  {/* Agreement section */}
                  {agreementId && (
                    <div className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-700">
                      {!agreementData ? (
                        <div className="flex items-center gap-2 py-4 text-sm text-slate-500 dark:text-slate-400">
                          <Loader2 size={17} className="animate-spin" />
                          Loading agreement and negotiation history...
                        </div>
                      ) : (
                        <div className="space-y-5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h4 className="flex items-center gap-2 font-bold text-[#01163f] dark:text-white">
                                <Handshake
                                  size={19}
                                  className="text-[#c9a227]"
                                />
                                Representation agreement
                              </h4>
                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                Agreement ID: {agreementId}
                              </p>
                            </div>

                            <StatusBadge status={agreement.status} />
                          </div>

                          <TermsSummary agreement={agreement} />

                          {/* Acceptance status */}
                          {isAgreementPending && (
                            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                              <h5 className="text-sm font-bold text-slate-800 dark:text-white">
                                Acceptance status — Version {currentVersion}
                              </h5>

                              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                <div className="flex items-center gap-2 text-sm">
                                  {ownerAccepted ? (
                                    <CheckCircle2
                                      size={17}
                                      className="text-emerald-600"
                                    />
                                  ) : (
                                    <Clock3
                                      size={17}
                                      className="text-amber-500"
                                    />
                                  )}
                                  <span className="text-slate-600 dark:text-slate-300">
                                    Owner:{" "}
                                    {ownerAccepted
                                      ? "Accepted"
                                      : "Awaiting acceptance"}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2 text-sm">
                                  {agentHasAccepted ? (
                                    <CheckCircle2
                                      size={17}
                                      className="text-emerald-600"
                                    />
                                  ) : (
                                    <Clock3
                                      size={17}
                                      className="text-amber-500"
                                    />
                                  )}
                                  <span className="text-slate-600 dark:text-slate-300">
                                    You:{" "}
                                    {agentHasAccepted
                                      ? "Accepted"
                                      : "Awaiting acceptance"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Owner's current proposal */}
                          {isNegotiationOpen && currentProposal && (
                            <div className="rounded-xl border border-[#c9a227]/40 bg-[#c9a227]/5 p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h5 className="font-bold text-[#01163f] dark:text-white">
                                  {isOwnerProposal
                                    ? "New proposal from the owner"
                                    : "Your current proposal"}
                                </h5>
                                <StatusBadge status="PROPOSED" />
                              </div>

                              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                Version {currentProposal.termsVersion} ·{" "}
                                {formatDate(currentProposal.createdAt)}
                              </p>

                              <TermsSummary agreement={currentProposal} />

                              {currentProposal.terms && (
                                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
                                  {currentProposal.terms}
                                </p>
                              )}

                              {currentProposal.paymentNotes && (
                                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                                  <strong>Payment notes:</strong>{" "}
                                  {currentProposal.paymentNotes}
                                </p>
                              )}

                              {isOwnerProposal && (
                                <div className="mt-4 space-y-3">
                                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                                    Response note (optional)
                                    <textarea
                                      rows={3}
                                      value={responseNotes[agreementId] || ""}
                                      onChange={(event) =>
                                        setResponseNotes((current) => ({
                                          ...current,
                                          [agreementId]: event.target.value,
                                        }))
                                      }
                                      maxLength={2000}
                                      placeholder="Add a message to the property owner..."
                                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-[#c9a227] dark:border-slate-700 dark:bg-[#102033] dark:text-white"
                                    />
                                  </label>

                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      disabled={Boolean(busyAction)}
                                      onClick={() =>
                                        handleProposalResponse(
                                          agreementId,
                                          Number(currentProposal.termsVersion),
                                          "ACCEPT"
                                        )
                                      }
                                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                                    >
                                      {busyAction === `${agreementId}-ACCEPT` ? (
                                        <Loader2
                                          size={16}
                                          className="animate-spin"
                                        />
                                      ) : (
                                        <CheckCircle2 size={16} />
                                      )}
                                      Accept proposal
                                    </button>

                                    <button
                                      type="button"
                                      disabled={Boolean(busyAction)}
                                      onClick={() =>
                                        handleProposalResponse(
                                          agreementId,
                                          Number(currentProposal.termsVersion),
                                          "REJECT"
                                        )
                                      }
                                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:hover:bg-red-950/30"
                                    >
                                      <XCircle size={16} />
                                      Reject proposal
                                    </button>
                                  </div>
                                </div>
                              )}

                              {!isOwnerProposal && (
                                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                                  Your proposal is awaiting the owner&apos;s
                                  response. You can submit another
                                  counterproposal if you want to revise it.
                                </p>
                              )}
                            </div>
                          )}

                          {/* Original version 1 acceptance */}
                          {isAgreementPending &&
                            currentVersion === 1 &&
                            !currentProposal &&
                            agentCanAcceptOriginal && (
                              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/20">
                                <p className="text-sm leading-6 text-amber-800 dark:text-amber-300">
                                  The owner has accepted your representation
                                  request. Review the initial agreement terms
                                  and accept them, or submit a counterproposal.
                                </p>

                                <button
                                  type="button"
                                  disabled={Boolean(busyAction)}
                                  onClick={() =>
                                    handleAcceptOriginalAgreement(agreementId)
                                  }
                                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  <CheckCircle2 size={16} />
                                  Accept original terms
                                </button>
                              </div>
                            )}

                          {/* Negotiation history */}
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h5 className="flex items-center gap-2 text-sm font-bold text-[#01163f] dark:text-white">
                                <History size={17} className="text-[#c9a227]" />
                                Proposal history
                              </h5>
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                {history.length} {history.length === 1 ? "record" : "records"}
                              </span>
                            </div>

                            {history.length === 0 ? (
                              <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-slate-700">
                                <History size={22} className="mx-auto text-slate-400" />
                                <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                  No proposal history to display
                                </p>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                  New proposals and responses will appear here. Records you hide are removed only from your own view.
                                </p>
                              </div>
                            ) : (
                              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                                <div className="overflow-x-auto">
                                  <table className="w-full min-w-[760px] text-left text-sm">
                                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                      <tr>
                                        <th className="px-4 py-3 font-semibold">Version</th>
                                        <th className="px-4 py-3 font-semibold">Proposed by / Date</th>
                                        <th className="px-4 py-3 font-semibold">Commission</th>
                                        <th className="px-4 py-3 font-semibold">Duration</th>
                                        <th className="px-4 py-3 font-semibold">Status</th>
                                        <th className="px-4 py-3 text-right font-semibold">Actions</th>
                                      </tr>
                                    </thead>

                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                      {history.map((proposal) => {
                                        const proposedByAgent =
                                          String(proposal.proposerId) === currentUserId;
                                        const isDetailsExpanded =
                                          Boolean(expandedHistory[proposal.id]);
                                        const canHideProposal =
                                          ["REJECTED", "SUPERSEDED"].includes(
                                            proposal.status
                                          );
                                        const hideKey =
                                          `${agreementId}-${proposal.id}-hide`;

                                        return (
                                          <>
                                            <tr
                                              key={proposal.id}
                                              className="align-top transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                                            >
                                              <td className="px-4 py-4 font-bold text-slate-800 dark:text-white">
                                                v{proposal.termsVersion}
                                              </td>

                                              <td className="px-4 py-4">
                                                <p className="font-medium text-slate-700 dark:text-slate-200">
                                                  {proposedByAgent
                                                    ? "You"
                                                    : proposal.proposerName || "Owner"}
                                                </p>
                                                <p className="mt-1 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                                                  {formatDate(proposal.createdAt)}
                                                </p>
                                              </td>

                                              <td className="px-4 py-4">
                                                <p className="font-semibold text-slate-800 dark:text-slate-200">
                                                  {proposal.commissionPercent ?? "—"}%
                                                </p>
                                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                  {String(proposal.commissionBasis || "Not specified").replaceAll("_", " ")}
                                                </p>
                                              </td>

                                              <td className="px-4 py-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                                                {proposal.durationDays
                                                  ? `${proposal.durationDays} days`
                                                  : "Not specified"}
                                              </td>

                                              <td className="px-4 py-4">
                                                <StatusBadge status={proposal.status} />
                                              </td>

                                              <td className="px-4 py-4">
                                                <div className="flex justify-end gap-2">
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      setExpandedHistory((current) => ({
                                                        ...current,
                                                        [proposal.id]: !current[proposal.id],
                                                      }))
                                                    }
                                                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                                                  >
                                                    {isDetailsExpanded ? (
                                                      <ChevronUp size={14} />
                                                    ) : (
                                                      <ChevronDown size={14} />
                                                    )}
                                                    {isDetailsExpanded ? "Hide details" : "Details"}
                                                  </button>

                                                  {canHideProposal && (
                                                    <button
                                                      type="button"
                                                      disabled={Boolean(busyAction)}
                                                      onClick={() =>
                                                        handleHideProposal(agreementId, proposal.id)
                                                      }
                                                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:border-red-900 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                                                    >
                                                      {busyAction === hideKey ? (
                                                        <Loader2 size={14} className="animate-spin" />
                                                      ) : (
                                                        <EyeOff size={14} />
                                                      )}
                                                      Remove from my view
                                                    </button>
                                                  )}
                                                </div>
                                              </td>
                                            </tr>

                                            {isDetailsExpanded && (
                                              <tr key={`${proposal.id}-details`}>
                                                <td
                                                  colSpan={6}
                                                  className="bg-slate-50/80 px-4 py-4 dark:bg-slate-800/50"
                                                >
                                                  <div className="grid gap-4 md:grid-cols-2">
                                                    <div>
                                                      <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                                        Exclusivity
                                                      </p>
                                                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                                                        {proposal.exclusivity ? "Exclusive" : "Non-exclusive"}
                                                      </p>
                                                    </div>

                                                    <div>
                                                      <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                                        Payment condition
                                                      </p>
                                                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                                                        {String(proposal.paymentCondition || "Not specified").replaceAll("_", " ")}
                                                      </p>
                                                    </div>

                                                    {proposal.paymentNotes && (
                                                      <div className="md:col-span-2">
                                                        <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                                          Payment notes
                                                        </p>
                                                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
                                                          {proposal.paymentNotes}
                                                        </p>
                                                      </div>
                                                    )}

                                                    {proposal.terms && (
                                                      <div className="md:col-span-2">
                                                        <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                                          Additional terms
                                                        </p>
                                                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
                                                          {proposal.terms}
                                                        </p>
                                                      </div>
                                                    )}

                                                    {proposal.responseNote && (
                                                      <div className="rounded-lg border border-slate-200 bg-white p-3 md:col-span-2 dark:border-slate-700 dark:bg-[#102033]">
                                                        <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                                          Response note
                                                        </p>
                                                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
                                                          {proposal.responseNote}
                                                        </p>
                                                      </div>
                                                    )}

                                                    {proposal.respondedAt && (
                                                      <p className="text-xs text-slate-500 dark:text-slate-400 md:col-span-2">
                                                        Responded: {formatDate(proposal.respondedAt)}
                                                      </p>
                                                    )}
                                                  </div>
                                                </td>
                                              </tr>
                                            )}
                                          </>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}
                          </div>
{/* Agreement actions */}
                          {isNegotiationOpen && (
                            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-700">
                              <button
                                type="button"
                                onClick={() =>
                                  openCounterproposal(request, agreement)
                                }
                                className="inline-flex items-center gap-2 rounded-xl bg-[#01163f] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#034361] dark:bg-[#c9a227] dark:text-[#01163f]"
                              >
                                <RotateCcw size={16} />
                                {currentProposal
                                  ? "Send counterproposal"
                                  : "Propose new terms"}
                              </button>

                              <button
                                type="button"
                                disabled={Boolean(busyAction)}
                                onClick={() =>
                                  handleEndNegotiation(agreementId)
                                }
                                className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:hover:bg-red-950/30"
                              >
                                <Ban size={16} />
                                End negotiation
                              </button>
                            </div>
                          )}

                          {isAgreementActive && (
                            <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                              <div className="flex items-start gap-2">
                                <ShieldCheck
                                  size={18}
                                  className="mt-0.5 shrink-0"
                                />

                                <div>
                                  <p className="font-bold">
                                    Representation agreement is active
                                  </p>

                                  <p className="mt-1">
                                    Both parties have accepted the current
                                    agreement terms. You can now prepare a
                                    separate marketing repost for this property.
                                    The owner&apos;s original listing will remain unchanged.
                                  </p>
                                </div>
                              </div>

                              {request.propertyId && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCreateOrEditRepost(request.propertyId)
                                  }
                                  disabled={Boolean(repostBusy[String(request.propertyId)])}
                                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#02516f] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {repostBusy[String(request.propertyId)] ? (
                                    <Loader2 size={17} className="animate-spin" />
                                  ) : (
                                    <Building2 size={17} />
                                  )}

                                  {repostBusy[String(request.propertyId)]
                                    ? "Opening repost editor..."
                                    : "Create / Edit Repost"}

                                  {!repostBusy[String(request.propertyId)] && (
                                    <ArrowUpRight size={16} />
                                  )}
                                </button>
                              )}
                            </div>
                          )}

                          {["REJECTED", "EXPIRED", "REVOKED"].includes(
                            agreementStatus
                          ) && (
                              <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                This agreement is no longer available for
                                negotiation. Status:{" "}
                                <strong>
                                  {String(agreementStatus).replaceAll("_", " ")}
                                </strong>
                                .
                              </div>
                            )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Counterproposal modal */}
      {proposalModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !proposalSubmitting) {
              setProposalModal(null);
            }
          }}
        >
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#131e30]">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 dark:border-slate-700 sm:p-6">
              <div>
                <h3 className="text-xl font-extrabold text-[#01163f] dark:text-white">
                  Submit counterproposal
                </h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {proposalModal.propertyTitle}
                </p>
              </div>

              <button
                type="button"
                disabled={proposalSubmitting}
                onClick={() => setProposalModal(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitCounterproposal}
              className="space-y-5 p-5 sm:p-6"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Commission percentage
                  <div className="relative mt-2">
                    <input
                      type="number"
                      min="0.01"
                      max="100"
                      step="0.01"
                      required
                      value={proposalForm.commissionPercent}
                      onChange={(event) =>
                        setProposalForm((current) => ({
                          ...current,
                          commissionPercent: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-10 text-sm outline-none focus:border-[#c9a227] dark:border-slate-700 dark:bg-[#102033] dark:text-white"
                    />
                    <Percent
                      size={17}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </label>

                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Commission basis
                  <select
                    value={proposalForm.commissionBasis}
                    onChange={(event) =>
                      setProposalForm((current) => ({
                        ...current,
                        commissionBasis: event.target.value,
                      }))
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#c9a227] dark:border-slate-700 dark:bg-[#102033] dark:text-white"
                  >
                    <option value="SALE_PRICE">Sale price</option>
                    <option value="RENTAL_VALUE">Rental value</option>
                  </select>
                </label>

                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Agreement duration (days)
                  <div className="relative mt-2">
                    <input
                      type="number"
                      min="1"
                      max="3650"
                      step="1"
                      required
                      value={proposalForm.durationDays}
                      onChange={(event) =>
                        setProposalForm((current) => ({
                          ...current,
                          durationDays: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-10 text-sm outline-none focus:border-[#c9a227] dark:border-slate-700 dark:bg-[#102033] dark:text-white"
                    />
                    <CalendarDays
                      size={17}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </label>

                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Payment condition
                  <select
                    value={proposalForm.paymentCondition}
                    onChange={(event) =>
                      setProposalForm((current) => ({
                        ...current,
                        paymentCondition: event.target.value,
                      }))
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#c9a227] dark:border-slate-700 dark:bg-[#102033] dark:text-white"
                  >
                    <option value="AFTER_COMPLETION">After completion</option>
                    <option value="UPFRONT">Upfront</option>
                    <option value="MILESTONE">Milestone-based</option>
                  </select>
                </label>
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={proposalForm.exclusivity}
                  onChange={(event) =>
                    setProposalForm((current) => ({
                      ...current,
                      exclusivity: event.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-[#c9a227]"
                />
                This agreement should be exclusive.
              </label>

              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Payment notes (optional)
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={proposalForm.paymentNotes}
                  onChange={(event) =>
                    setProposalForm((current) => ({
                      ...current,
                      paymentNotes: event.target.value,
                    }))
                  }
                  placeholder="Explain any payment arrangements..."
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-[#c9a227] dark:border-slate-700 dark:bg-[#102033] dark:text-white"
                />
              </label>

              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Proposed terms and message
                <textarea
                  rows={5}
                  required
                  maxLength={5000}
                  value={proposalForm.terms}
                  onChange={(event) =>
                    setProposalForm((current) => ({
                      ...current,
                      terms: event.target.value,
                    }))
                  }
                  placeholder="Explain the terms you want the property owner to consider..."
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-[#c9a227] dark:border-slate-700 dark:bg-[#102033] dark:text-white"
                />
              </label>

              {actionError && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
                  {actionError}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5 dark:border-slate-700">
                <button
                  type="button"
                  disabled={proposalSubmitting}
                  onClick={() => setProposalModal(null)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={proposalSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#01163f] px-5 py-3 text-sm font-bold text-white hover:bg-[#034361] disabled:opacity-60 dark:bg-[#c9a227] dark:text-[#01163f]"
                >
                  {proposalSubmitting ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Send size={17} />
                  )}
                  {proposalSubmitting
                    ? "Sending proposal..."
                    : "Send counterproposal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
