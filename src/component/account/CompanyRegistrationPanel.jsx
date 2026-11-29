
"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import CompanyStorefrontEditor from "@/component/account/CompanyStorefrontEditor";
import {
  Building2,
  Upload,
  FileText,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  Clock3,
  XCircle,
  ShieldCheck,
  Receipt,
  Globe,
} from "lucide-react";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#c9a227] focus:ring-2 focus:ring-[#c9a227]/20 dark:border-slate-600 dark:bg-[#0b1220] dark:text-white";

const initialForm = {
  name: "",
  registrationNumber: "",
  email: "",
  phone: "",
  website: "",
  address: "",
  city: "",
  state: "",
  country: "Nigeria",
  description: "",
};

const statusStyles = {
  PENDING_REVIEW:
    "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  APPROVED:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  REJECTED:
    "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  SUSPENDED:
    "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
};

const tabs = [
  {
    id: "companies",
    label: "My Companies",
    description: "View your registered companies",
    icon: Building2,
  },
  {
    id: "storefront",
    label: "Storefront",
    description: "Build your public company website",
    icon: Globe,
  },
  {
    id: "authorizations",
    label: "Authorizations",
    description: "Manage property permissions",
    icon: ShieldCheck,
  },
  {
    id: "transactions",
    label: "Transactions",
    description: "Record and manage completed property transactions",
    icon: Receipt,
  },
  {
    id: "registration",
    label: "Register Company",
    description: "Submit a new company",
    icon: FileText,
  },
];

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function StatusIcon({ status }) {
  if (status === "APPROVED") return <CheckCircle2 size={16} />;
  if (status === "REJECTED") return <XCircle size={16} />;
  if (status === "SUSPENDED") return <ShieldCheck size={16} />;
  return <Clock3 size={16} />;
}

function SectionHeading({ icon: Icon, title, description, action }) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700/80">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#01163f] text-white shadow-sm dark:bg-[#c9a227] dark:text-[#01163f]">
          <Icon size={22} />
        </div>

        <div className="min-w-0">
          <h3 className="text-lg font-bold tracking-tight text-[#01163f] dark:text-white">
            {title}
          </h3>

          <p className="mt-1 text-sm leading-5 text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}




function AlertMessage({ type = "error", children }) {
  const success = type === "success";

  return (
    <div
      role={success ? "status" : "alert"}
      className={`mb-4 flex items-start gap-2 rounded-xl border p-3 text-sm ${
        success
          ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
          : "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
      }`}
    >
      {success ? (
        <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
      ) : (
        <AlertCircle size={18} className="mt-0.5 shrink-0" />
      )}
      <span>{children}</span>
    </div>
  );
}



const sectionClass =
  "rounded-2xl bg-white p-5 sm:p-6 shadow-sm ring-1 ring-slate-200/70 dark:bg-[#131e30] dark:ring-slate-700/70";

const subsectionClass =
  "rounded-xl bg-slate-50/80 p-4 sm:p-5 dark:bg-slate-900/40";

const dividerClass =
  "border-t border-slate-200/80 dark:border-slate-700/80";

const cardClass =
  "rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-900/50 dark:ring-slate-700/70";


export default function CompanyRegistrationPanel({
  activeSection,
  onSectionChange,
}) {
  const [internalActiveTab, setInternalActiveTab] = useState("companies");

  const activeTab = activeSection || internalActiveTab;
  const setActiveTab = onSectionChange || setInternalActiveTab;

  const [companies, setCompanies] = useState([]);
  const [portfolioStats, setPortfolioStats] = useState({});
  const [portfolioRecords, setPortfolioRecords] = useState({});
  const [expandedPortfolioCompanyId, setExpandedPortfolioCompanyId] =
    useState("");
  const [portfolioRecordsLoading, setPortfolioRecordsLoading] = useState({});
  const [portfolioRecordsError, setPortfolioRecordsError] = useState({});
  const [form, setForm] = useState(initialForm);

  const [logo, setLogo] = useState(null);
  const [certificate, setCertificate] = useState(null);
  const [supportingProof, setSupportingProof] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [eligibleProperties, setEligibleProperties] = useState([]);
  const [incomingAuthorizations, setIncomingAuthorizations] = useState([]);

  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [selectedPropertyId, setSelectedPropertyId] = useState("");

  const [authorizationLoading, setAuthorizationLoading] = useState(false);
  const [authorizationBusy, setAuthorizationBusy] = useState(false);
  const [authorizationError, setAuthorizationError] = useState("");
  const [authorizationSuccess, setAuthorizationSuccess] = useState("");

  // Company transaction management
  const [transactionCompanyId, setTransactionCompanyId] = useState("");
  const [companyTransactions, setCompanyTransactions] = useState([]);
  const [companyTransactionStats, setCompanyTransactionStats] = useState(null);
  const [transactionPagination, setTransactionPagination] = useState(null);
  const [transactionPage, setTransactionPage] = useState(1);
  const [transactionLoading, setTransactionLoading] = useState(false);
  const [transactionSubmitting, setTransactionSubmitting] = useState(false);
  const [transactionError, setTransactionError] = useState("");
  const [transactionSuccess, setTransactionSuccess] = useState("");
  const [transactionEvidence, setTransactionEvidence] = useState([]);
  const [transactionForm, setTransactionForm] = useState({
    propertyId: "",
    authorizationId: "",
    customerEmail: "",
    transactionType: "",
    amount: "",
    currency: "NGN",
    completedAt: "",
  });

  // Load registered companies
  const loadCompanies = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/companies/mine`, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to load your companies.");
      }

      const loadedCompanies = Array.isArray(data.companies)
        ? data.companies
        : [];

      setCompanies(loadedCompanies);

      if (loadedCompanies.length === 0) {
        setActiveTab("registration");
      }

      setPortfolioStats({});
      setPortfolioRecords({});
      setPortfolioRecordsError({});

      const approvedOwnerCompanies = loadedCompanies.filter(
        (company) =>
          company.status === "APPROVED" &&
          company.membershipRole === "OWNER"
      );

      const portfolioResults = await Promise.all(
        approvedOwnerCompanies.map(async (company) => {
          try {
            const portfolioResponse = await fetch(
              `${API_URL}/api/companies/${encodeURIComponent(
                company.id
              )}/portfolio?summaryOnly=true`,
              {
                method: "GET",
                credentials: "include",
                cache: "no-store",
                headers: { Accept: "application/json" },
              }
            );

            const portfolioData = await portfolioResponse
              .json()
              .catch(() => ({}));

            return {
              companyId: company.id,
              stats:
                portfolioResponse.ok &&
                portfolioData.success !== false &&
                portfolioData.stats
                  ? portfolioData.stats
                  : null,

            };
          } catch {
            return { companyId: company.id, stats: null };
          }
        })
      );

      setPortfolioStats(
        Object.fromEntries(
          portfolioResults.map((item) => [
            item.companyId,
            item.stats,
          ])
        )
      );


    } catch (err) {
      setError(err.message || "Unable to load your companies.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadCompanies());
  }, [loadCompanies]);

  // Load property authorization information
  const loadAuthorizationData = useCallback(async () => {
    setAuthorizationLoading(true);
    setAuthorizationError("");

    try {
      const [propertiesResponse, incomingResponse] = await Promise.all([
        fetch(`${API_URL}/api/companies/eligible-properties`, {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
        }),

        fetch(`${API_URL}/api/companies/property-authorizations/incoming`, {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
        }),
      ]);

      const [propertiesData, incomingData] = await Promise.all([
        propertiesResponse.json().catch(() => ({})),
        incomingResponse.json().catch(() => ({})),
      ]);

      if (!propertiesResponse.ok || propertiesData.success === false) {
        throw new Error(
          propertiesData.message || "Unable to load eligible properties."
        );
      }

      if (!incomingResponse.ok || incomingData.success === false) {
        throw new Error(
          incomingData.message || "Unable to load incoming authorizations."
        );
      }

      setEligibleProperties(
        Array.isArray(propertiesData.properties)
          ? propertiesData.properties
          : []
      );

      setIncomingAuthorizations(
        Array.isArray(incomingData.authorizations)
          ? incomingData.authorizations
          : []
      );
    } catch (err) {
      setAuthorizationError(
        err.message || "Unable to load company property authorizations."
      );
    } finally {
      setAuthorizationLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadAuthorizationData());
  }, [loadAuthorizationData]);

  // Refresh a company's private portfolio and authorization history.
  async function refreshCompanyPortfolio(companyId) {
    setPortfolioRecordsLoading((current) => ({
      ...current,
      [companyId]: true,
    }));

    setPortfolioRecordsError((current) => ({
      ...current,
      [companyId]: "",
    }));

    try {
      const response = await fetch(
        `${API_URL}/api/companies/${encodeURIComponent(companyId)}/portfolio`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to refresh company portfolio.");
      }

      setPortfolioRecords((current) => ({
        ...current,
        [companyId]: Array.isArray(data.authorizations)
          ? data.authorizations
          : [],
      }));

      setPortfolioStats((current) => ({
        ...current,
        [companyId]: data.stats || null,
      }));

      return Array.isArray(data.authorizations) ? data.authorizations : [];
    } catch (err) {
      setPortfolioRecordsError((current) => ({
        ...current,
        [companyId]: err.message || "Unable to refresh company portfolio.",
      }));
    } finally {
      setPortfolioRecordsLoading((current) => ({
        ...current,
        [companyId]: false,
      }));
    }
  }

  // Load a company's transaction history and summary.
  async function loadCompanyTransactions(companyId, page = 1) {
    if (!companyId) {
      setCompanyTransactions([]);
      setCompanyTransactionStats(null);
      setTransactionPagination(null);
      return;
    }

    setTransactionLoading(true);
    setTransactionError("");

    try {
      const response = await fetch(
        `${API_URL}/api/company-transactions/${encodeURIComponent(companyId)}?page=${page}&limit=10`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to load company transactions."
        );
      }

      setCompanyTransactions(
        Array.isArray(data.transactions) ? data.transactions : []
      );
      setCompanyTransactionStats(data.stats || null);
      setTransactionPagination(data.pagination || null);
      setTransactionPage(page);
    } catch (err) {
      setTransactionError(
        err.message || "Unable to load company transactions."
      );
      setCompanyTransactions([]);
      setCompanyTransactionStats(null);
      setTransactionPagination(null);
    } finally {
      setTransactionLoading(false);
    }
  }

  // Select a company and load its current transaction and authorization data.
  async function handleTransactionCompanyChange(companyId) {
    setTransactionCompanyId(companyId);
    setTransactionPage(1);
    setTransactionSuccess("");
    setTransactionError("");
    setCompanyTransactions([]);
    setCompanyTransactionStats(null);
    setTransactionPagination(null);
    setTransactionForm({
      propertyId: "",
      authorizationId: "",
      customerEmail: "",
      transactionType: "",
      amount: "",
      currency: "NGN",
      completedAt: "",
    });
    setTransactionEvidence([]);

    if (!companyId) return;

    await Promise.all([
      loadCompanyTransactions(companyId, 1),
      refreshCompanyPortfolio(companyId),
    ]);
  }

  // Record a completed property transaction for the selected company.
  async function submitCompanyTransaction(event) {
    event.preventDefault();

    if (!transactionCompanyId) {
      setTransactionError("Select an approved company first.");
      return;
    }

    if (!transactionForm.propertyId || !transactionForm.authorizationId) {
      setTransactionError("Select a property authorization from the company portfolio.");
      return;
    }

    if (transactionEvidence.length > 5) {
      setTransactionError("You can upload a maximum of five evidence files.");
      return;
    }

    setTransactionSubmitting(true);
    setTransactionError("");
    setTransactionSuccess("");

    try {
      const payload = new FormData();

      Object.entries(transactionForm).forEach(([key, value]) => {
        payload.append(key, value);
      });

      transactionEvidence.forEach((file) => {
        payload.append("evidence", file);
      });

      const response = await fetch(
        `${API_URL}/api/company-transactions/${encodeURIComponent(transactionCompanyId)}`,
        {
          method: "POST",
          credentials: "include",
          body: payload,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to record this company transaction."
        );
      }

      setTransactionSuccess(
        data.message || "Transaction recorded and sent to the customer for confirmation."
      );

      setTransactionForm({
        propertyId: "",
        authorizationId: "",
        customerEmail: "",
        transactionType: "",
        amount: "",
        currency: "NGN",
        completedAt: "",
      });
      setTransactionEvidence([]);

      const fileInput = document.getElementById("company-transaction-evidence");
      if (fileInput) fileInput.value = "";

      await loadCompanyTransactions(transactionCompanyId, 1);
    } catch (err) {
      setTransactionError(
        err.message || "Unable to record this company transaction."
      );
    } finally {
      setTransactionSubmitting(false);
    }
  }

  // Submit a company property authorization
  async function submitCompanyAuthorization() {
    const company = companies.find(
      (item) =>
        item.id === selectedCompanyId &&
        item.status === "APPROVED" &&
        item.membershipRole === "OWNER"
    );

    const property = eligibleProperties.find(
      (item) => item.id === selectedPropertyId
    );

    if (!company || !property) {
      setAuthorizationError(
        "Select an approved company you own and an eligible property."
      );
      return;
    }

    setAuthorizationBusy(true);
    setAuthorizationError("");
    setAuthorizationSuccess("");

    try {
      const isAgentRequest =
        property.authorizationSource === "AGENT_REPRESENTATION";

      const endpoint = isAgentRequest
        ? `${API_URL}/api/companies/${company.id}/property-authorizations`
        : `${API_URL}/api/companies/${company.id}/property-authorizations/direct-owner`;

      const payload = isAgentRequest
        ? {
            propertyId: property.id,
            representationAgreementId: property.representationAgreementId,
          }
        : {
            propertyId: property.id,
          };

      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to submit this authorization."
        );
      }

      setAuthorizationSuccess(
        data.message ||
          (isAgentRequest
            ? "Authorization request sent to the property owner."
            : "Your company is now authorized to market this property.")
      );

      setSelectedPropertyId("");
      await loadAuthorizationData();
    } catch (err) {
      setAuthorizationError(
        err.message || "Unable to submit this authorization."
      );
    } finally {
      setAuthorizationBusy(false);
    }
  }

  // Approve or reject an incoming authorization
  async function decideCompanyAuthorization(authorizationId, action) {
    const confirmed = window.confirm(
      action === "APPROVE"
        ? "Approve this company's marketing authorization request?"
        : "Reject this company's marketing authorization request?"
    );

    if (!confirmed) return;

    setAuthorizationBusy(true);
    setAuthorizationError("");
    setAuthorizationSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/companies/property-authorizations/${authorizationId}/decision`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ action }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to process this authorization request."
        );
      }

      setAuthorizationSuccess(
        data.message ||
          (action === "APPROVE"
            ? "Authorization approved."
            : "Authorization rejected.")
      );

      await loadAuthorizationData();
    } catch (err) {
      setAuthorizationError(
        err.message || "Unable to process this authorization request."
      );
    } finally {
      setAuthorizationBusy(false);
    }
  }

  // Revoke an active authorization
  async function revokeCompanyAuthorization(authorizationId) {
    const confirmed = window.confirm(
      "Revoke this company's permission to market your property? This will not terminate any separate agent representation agreement."
    );

    if (!confirmed) return;

    setAuthorizationBusy(true);
    setAuthorizationError("");
    setAuthorizationSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/companies/property-authorizations/${authorizationId}/revoke`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reason: "Revoked by the property owner.",
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to revoke this authorization."
        );
      }

      setAuthorizationSuccess(
        data.message || "Company marketing authorization revoked."
      );

      await loadAuthorizationData();
    } catch (err) {
      setAuthorizationError(
        err.message || "Unable to revoke this authorization."
      );
    } finally {
      setAuthorizationBusy(false);
    }
  }

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  // Submit company registration
  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!certificate) {
      setError("Please upload your company registration certificate.");
      return;
    }

    if (supportingProof.length > 5) {
      setError("You can upload a maximum of five supporting documents.");
      return;
    }

    const payload = new FormData();

    Object.entries(form).forEach(([key, value]) => {
      payload.append(key, value);
    });

    if (logo) payload.append("logo", logo);

    payload.append("registrationCertificate", certificate);

    supportingProof.forEach((file) => {
      payload.append("supportingProof", file);
    });

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/companies`, {
        method: "POST",
        credentials: "include",
        body: payload,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to submit your company registration."
        );
      }

      setSuccess(
        data.message ||
          "Your company has been submitted for administrator review."
      );

      setForm(initialForm);
      setLogo(null);
      setCertificate(null);
      setSupportingProof([]);

      event.target.reset();

      await loadCompanies();
    } catch (err) {
      setError(err.message || "Unable to submit your company registration.");
    } finally {
      setSubmitting(false);
    }
  }

  const approvedOwnerCompanies = companies.filter(
    (company) =>
      company.status === "APPROVED" && company.membershipRole === "OWNER"
  );

  const selectedProperty = eligibleProperties.find(
    (property) => property.id === selectedPropertyId
  );

  return (
    <div className="space-y-6">
      

     

      {/* MY COMPANIES TAB */}
      {activeTab === "companies" && (
        <section
          id="panel-companies"
          role="tabpanel"
          aria-labelledby="tab-companies"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-700 dark:bg-[#131e30]"
        >
          <SectionHeading
            icon={Building2}
            title="Your registered companies"
            description="View company profiles, review status and portfolio performance."
            action={
              <button
                type="button"
                onClick={loadCompanies}
                disabled={loading}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-[#c9a227] hover:bg-slate-50 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            }
          />

          {error && <AlertMessage>{error}</AlertMessage>}

          {loading ? (
            <div className="flex items-center gap-2 py-10 text-sm text-slate-500 dark:text-slate-400">
              <LoaderCircle size={18} className="animate-spin" />
              Loading your companies...
            </div>
          ) : companies.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center dark:border-slate-600">
              <Building2
                size={32}
                className="mx-auto text-slate-400"
              />

              <p className="mt-3 font-semibold text-[#01163f] dark:text-white">
                No companies registered yet
              </p>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Register your first company to get started.
              </p>

              <button
                type="button"
                onClick={() => setActiveTab("registration")}
                className="mt-5 rounded-xl bg-[#01163f] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#09265b] dark:bg-[#c9a227] dark:text-[#01163f]"
              >
                Register a company
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {companies.map((company) => (
                <article
                  key={company.id}
                  className="rounded-2xl bg-slate-50/70 p-4 sm:p-5 ring-1 ring-slate-200/70 transition hover:shadow-sm dark:bg-slate-900/40 dark:ring-slate-700/70"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="font-bold text-[#01163f] dark:text-white">
                        {company.name}
                      </h4>

                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {company.membershipRole || "MEMBER"}
                        {company.registrationNumber
                          ? ` Â· ${company.registrationNumber}`
                          : ""}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                        statusStyles[company.status] ||
                        statusStyles.PENDING_REVIEW
                      }`}
                    >
                      <StatusIcon status={company.status} />
                      {String(company.status || "PENDING_REVIEW").replaceAll(
                        "_",
                        " "
                      )}
                    </span>
                  </div>

                  <div className="mt-3 grid gap-2 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-2">
                    <p>
                      <span className="font-semibold">Location:</span>{" "}
                      {[
                        company.city,
                        company.state,
                        company.country,
                      ]
                        .filter(Boolean)
                        .join(", ") || company.address || "Not available"}
                    </p>

                    <p>
                      <span className="font-semibold">Submitted:</span>{" "}
                      {formatDate(company.submittedAt)}
                    </p>

                    {company.reviewedAt && (
                      <p>
                        <span className="font-semibold">Reviewed:</span>{" "}
                        {formatDate(company.reviewedAt)}
                      </p>
                    )}
                  </div>

                  {company.status === "APPROVED" && (
                    <div className="mt-5 rounded-xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900/50 dark:ring-slate-700/70">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                            Published and available properties
                          </p>

                          <p className="mt-1 text-2xl font-bold text-[#01163f] dark:text-white">
                            {company.membershipRole !== "OWNER"
                              ? "Owner access required"
                              : !Object.prototype.hasOwnProperty.call(
                                    portfolioStats,
                                    company.id
                                  )
                                ? "Loading..."
                                : portfolioStats[company.id] === null
                                  ? "Unavailable"
                                  : Number(
                                      portfolioStats[company.id]
                                        .publishedAvailableProperties || 0
                                    ).toLocaleString()}
                          </p>
                        </div>

                        {company.slug && (
                          <a
                            href={`/companies/${encodeURIComponent(
                              company.slug
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center rounded-lg bg-[#01163f] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#09265a] dark:bg-[#c9a227] dark:text-[#01163f]"
                          >
                            View company storefront
                          </a>
                        )}
                      </div>

                      {company.membershipRole === "OWNER" && (
                        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                          {[
                            ["Active authorizations", "activeProperties"],
                            ["Pending", "pendingProperties"],
                            ["Rejected", "rejectedProperties"],
                            ["Revoked / removed", "revokedOrRemovedProperties"],
                            ["Expired", "expiredProperties"],
                            ["Distinct properties", "distinctProperties"],
                          ].map(([label, key]) => {
                            const stats = portfolioStats[company.id];
                            const value =
                              stats && typeof stats[key] === "number"
                                ? stats[key].toLocaleString()
                                : stats === null
                                  ? "Unavailable"
                                  : "Loading...";

                            return (
                              <div
                                key={key}
                                className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900/50"
                              >
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {label}
                                </p>
                                <p className="mt-1 text-lg font-bold text-[#01163f] dark:text-white">
                                  {value}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {company.membershipRole === "OWNER" && (
                        <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-700">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h4 className="text-sm font-bold text-[#01163f] dark:text-white">
                                Company property portfolio
                              </h4>
                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                View the complete authorization history for your company.
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  refreshCompanyPortfolio(company.id)
                                }
                                disabled={Boolean(
                                  portfolioRecordsLoading[company.id]
                                )}
                                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                              >
                                <RefreshCw
                                  size={14}
                                  className={
                                    portfolioRecordsLoading[company.id]
                                      ? "animate-spin"
                                      : ""
                                  }
                                />
                                Refresh
                              </button>

                              <button
                                type="button"
                                aria-expanded={
                                  expandedPortfolioCompanyId === company.id
                                }
                                onClick={() => {
                                  if (expandedPortfolioCompanyId === company.id) {
                                    setExpandedPortfolioCompanyId("");
                                    return;
                                  }

                                  setExpandedPortfolioCompanyId(company.id);

                                  if (
                                    !Object.prototype.hasOwnProperty.call(
                                      portfolioRecords,
                                      company.id
                                    )
                                  ) {
                                    refreshCompanyPortfolio(company.id);
                                  }
                                }}
                                className="rounded-lg bg-[#01163f] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#09265a] dark:bg-[#c9a227] dark:text-[#01163f]"
                              >
                                {expandedPortfolioCompanyId === company.id
                                  ? "Hide portfolio"
                                  : "Manage portfolio"}
                              </button>
                            </div>
                          </div>

                          {expandedPortfolioCompanyId === company.id && (
                            <div className="mt-4 space-y-3">
                              {portfolioRecordsLoading[company.id] && (
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                  Refreshing portfolio records...
                                </p>
                              )}

                              {portfolioRecordsError[company.id] && (
                                <div
                                  role="alert"
                                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                                >
                                  {portfolioRecordsError[company.id]}
                                </div>
                              )}

                              {portfolioRecords[company.id] === null && (
                                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
                                  Portfolio records are unavailable. Use Refresh to try again.
                                </div>
                              )}

                              {Array.isArray(portfolioRecords[company.id]) &&
                                portfolioRecords[company.id].length === 0 && (
                                  <div className="rounded-lg border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                                    No property authorization records have been created for this company yet.
                                  </div>
                                )}

                              {Array.isArray(portfolioRecords[company.id]) &&
                                portfolioRecords[company.id].map((record) => {
                                  const firstImage = Array.isArray(record.images)
                                    ? record.images.find((image) => image.url)
                                    : null;

                                  const location = [
                                    record.propertyAddress,
                                    record.propertyCity,
                                    record.propertyState,
                                    record.propertyCountry,
                                  ]
                                    .filter(Boolean)
                                    .join(", ");

                                  const price =
                                    record.propertyPrice !== null &&
                                    record.propertyPrice !== undefined &&
                                    record.propertyPrice !== ""
                                      ? `${record.propertyCurrency || ""} ${Number(
                                          record.propertyPrice
                                        ).toLocaleString()}`
                                      : "Price not available";

                                  return (
                                    <article
                                      key={record.authorizationId}
                                      className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900/50"
                                    >
                                      <div className="flex flex-col gap-3 sm:flex-row">
                                        {firstImage?.url ? (
                                          <Image
                                            src={firstImage.url}
                                            alt={
                                              firstImage.altText ||
                                              record.propertyTitle ||
                                              "Property image"
                                            }
                                            width={112}
                                            height={84}
                                            unoptimized
                                            className="h-24 w-full rounded-lg object-cover sm:w-28"
                                          />
                                        ) : (
                                          <div className="flex h-24 w-full items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400 sm:w-28 dark:bg-slate-800">
                                            No image
                                          </div>
                                        )}

                                        <div className="min-w-0 flex-1">
                                          <div className="flex flex-wrap items-start justify-between gap-2">
                                            <div>
                                              <h5 className="font-bold text-[#01163f] dark:text-white">
                                                {record.propertyTitle ||
                                                  "Untitled property"}
                                              </h5>
                                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                {location || "Location not available"}
                                              </p>
                                            </div>

                                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                              {String(
                                                record.authorizationStatus || "UNKNOWN"
                                              ).replaceAll("_", " ")}
                                            </span>
                                          </div>

                                          <p className="mt-2 text-sm font-semibold text-[#01163f] dark:text-white">
                                            {price}
                                          </p>

                                          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-500 sm:grid-cols-3 dark:text-slate-400">
                                            <p>
                                              <span className="font-semibold">Source:</span>{" "}
                                              {String(
                                                record.authorizationSource || "Not available"
                                              ).replaceAll("_", " ")}
                                            </p>
                                            <p>
                                              <span className="font-semibold">Property:</span>{" "}
                                              {String(
                                                record.propertyStatus || "Unknown"
                                              ).replaceAll("_", " ")}
                                            </p>
                                            <p>
                                              <span className="font-semibold">Availability:</span>{" "}
                                              {String(
                                                record.availabilityStatus || "Unknown"
                                              ).replaceAll("_", " ")}
                                            </p>
                                            <p>
                                              <span className="font-semibold">Authorized:</span>{" "}
                                              {formatDate(record.authorizedAt)}
                                            </p>
                                            <p>
                                              <span className="font-semibold">Starts:</span>{" "}
                                              {formatDate(record.startsAt)}
                                            </p>
                                            <p>
                                              <span className="font-semibold">Expires:</span>{" "}
                                              {formatDate(record.endsAt)}
                                            </p>
                                            {record.revokedAt && (
                                              <p>
                                                <span className="font-semibold">Revoked:</span>{" "}
                                                {formatDate(record.revokedAt)}
                                              </p>
                                            )}
                                            {record.removedAt && (
                                              <p>
                                                <span className="font-semibold">Removed:</span>{" "}
                                                {formatDate(record.removedAt)}
                                              </p>
                                            )}
                                          </div>

                                          {record.revocationReason && (
                                            <p className="mt-2 text-xs text-red-600 dark:text-red-300">
                                              <span className="font-semibold">
                                                Revocation reason:
                                              </span>{" "}
                                              {record.revocationReason}
                                            </p>
                                          )}
                                        </div>
                                      </div>
                                    </article>
                                  );
                                })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {company.status === "PENDING_REVIEW" && (
                    <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">
                      Your company is awaiting administrator review.
                    </p>
                  )}

                  {company.status === "APPROVED" && (
                    <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-300">
                      Your company registration has been approved.
                    </p>
                  )}

                  {company.status === "REJECTED" && (
                    <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-300">
                      <p className="font-bold">Review feedback</p>
                      <p className="mt-1">
                        {company.rejectionReason ||
                          "Please contact the administrator for more information."}
                      </p>
                      <p className="mt-2 text-xs">
                        Contact the administrator before submitting a new
                        application.
                      </p>
                    </div>
                  )}

                  {company.status === "SUSPENDED" && (
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                      This company is currently suspended. Contact the
                      administrator for assistance.
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* AUTHORIZATIONS TAB */}
      {activeTab === "storefront" && (
        <CompanyStorefrontEditor companies={approvedOwnerCompanies} />
      )}

      {activeTab === "authorizations" && (
        <section
          id="panel-authorizations"
          role="tabpanel"
          aria-labelledby="tab-authorizations"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-700 dark:bg-[#131e30]"
        >
          <SectionHeading
            icon={ShieldCheck}
            title="Company property authorizations"
            description="Manage company permissions for properties you own or represent."
            action={
              <button
                type="button"
                onClick={loadAuthorizationData}
                disabled={authorizationLoading || authorizationBusy}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-[#c9a227] hover:bg-slate-50 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw
                  size={15}
                  className={authorizationLoading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            }
          />

          <div className="mb-5 flex flex-wrap gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {approvedOwnerCompanies.length} approved companies
            </span>

            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {incomingAuthorizations.length} incoming requests
            </span>
          </div>

          {authorizationError && (
            <AlertMessage>{authorizationError}</AlertMessage>
          )}

          {authorizationSuccess && (
            <AlertMessage type="success">
              {authorizationSuccess}
            </AlertMessage>
          )}

          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <h4 className="font-bold text-[#01163f] dark:text-white">
              Authorize a property for your company
            </h4>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Only approved companies where you are an OWNER can request or
              receive these permissions.
            </p>

            {approvedOwnerCompanies.length === 0 ? (
              <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                You need an approved company and OWNER membership before you
                can authorize properties.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="authorization-company"
                    className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Company
                  </label>

                  <select
                    id="authorization-company"
                    value={selectedCompanyId}
                    onChange={(event) =>
                      setSelectedCompanyId(event.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="">Select an approved company</option>

                    {approvedOwnerCompanies.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="authorization-property"
                    className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Eligible property
                  </label>

                  <select
                    id="authorization-property"
                    value={selectedPropertyId}
                    onChange={(event) =>
                      setSelectedPropertyId(event.target.value)
                    }
                    className={inputClass}
                    disabled={authorizationLoading}
                  >
                    <option value="">Select a property</option>

                    {eligibleProperties.map((property) => (
                      <option key={property.id} value={property.id}>
                        {property.title || "Untitled property"}
                        {" â€” "}
                        {property.authorizationSource === "DIRECT_OWNER"
                          ? "Personally owned"
                          : "Agent representation"}
                        {" â€” "}
                        {[property.city, property.state]
                          .filter(Boolean)
                          .join(", ")}
                      </option>
                    ))}
                  </select>

                  {eligibleProperties.length === 0 &&
                    !authorizationLoading && (
                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        No eligible properties were found. Personally owned
                        properties and properties covered by a valid active
                        representation agreement will appear here.
                      </p>
                    )}
                </div>

                {selectedProperty && (
                  <div className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/70">
                    {selectedProperty.authorizationSource ===
                    "AGENT_REPRESENTATION" ? (
                      <p className="text-slate-700 dark:text-slate-200">
                        <strong>Agent representation:</strong> The property
                        owner must approve this request. Any authorization
                        will be limited by the active representation
                        agreement.
                      </p>
                    ) : (
                      <p className="text-slate-700 dark:text-slate-200">
                        <strong>Direct ownership:</strong> You own this
                        property. Authorization will become active immediately
                        for 12 months.
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={submitCompanyAuthorization}
                  disabled={
                    authorizationBusy ||
                    authorizationLoading ||
                    !selectedCompanyId ||
                    !selectedPropertyId
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#01163f] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#09265b] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#c9a227] dark:text-[#01163f]"
                >
                  {authorizationBusy ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <ShieldCheck size={17} />
                  )}
                  Submit authorization
                </button>
              </div>
            )}
          </div>

          {/* Incoming authorization requests */}
          <div className="mt-7">
            <h4 className="font-bold text-[#01163f] dark:text-white">
              Incoming property authorization requests
            </h4>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Requests from companies seeking permission to market your
              properties.
            </p>

            {authorizationLoading ? (
              <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
                <LoaderCircle size={17} className="animate-spin" />
                Loading authorizations...
              </div>
            ) : incomingAuthorizations.length === 0 ? (
              <p className="mt-3 rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-600 dark:text-slate-400">
                You have no company property authorization records.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {incomingAuthorizations.map((authorization) => (
                  <article
                    key={authorization.id}
                    className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h5 className="font-bold text-[#01163f] dark:text-white">
                          {authorization.companyName}
                        </h5>

                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                          {authorization.propertyTitle}
                        </p>

                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {[
                            authorization.propertyCity,
                            authorization.propertyState,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </div>

                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {String(
                          authorization.authorizationStatus || "UNKNOWN"
                        ).replaceAll("_", " ")}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      {authorization.authorizationSource === "DIRECT_OWNER"
                        ? "Direct-owner authorization"
                        : "Agent-representation authorization"}
                      {" Â· Created "}
                      {formatDate(authorization.createdAt)}
                    </p>

                    {authorization.authorizationStatus ===
                      "PENDING_OWNER_APPROVAL" && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {authorization.authorizationSource ===
                        "AGENT_REPRESENTATION" ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                decideCompanyAuthorization(
                                  authorization.id,
                                  "APPROVE"
                                )
                              }
                              disabled={authorizationBusy}
                              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Approve
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                decideCompanyAuthorization(
                                  authorization.id,
                                  "REJECT"
                                )
                              }
                              disabled={authorizationBusy}
                              className="rounded-lg border border-red-300 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/30"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <p className="text-xs text-amber-700 dark:text-amber-300">
                            This request type cannot be approved through the
                            agent-representation decision workflow.
                          </p>
                        )}
                      </div>
                    )}

                    {authorization.authorizationStatus === "ACTIVE" && (
                      <div className="mt-3">
                        <p className="text-xs text-emerald-700 dark:text-emerald-300">
                          Authorized until {formatDate(authorization.endsAt)}
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            revokeCompanyAuthorization(authorization.id)
                          }
                          disabled={authorizationBusy}
                          className="mt-3 rounded-lg border border-red-300 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/30"
                        >
                          Revoke authorization
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>

          <p className="mt-6 text-xs leading-5 text-slate-500 dark:text-slate-400">
            Company marketing authorization does not transfer property
            ownership or replace an agent representation agreement. TALPLACE
            company verification also does not independently verify property
            title.
          </p>
        </section>
      )}

      {/* COMPANY TRANSACTIONS TAB */}
      {activeTab === "transactions" && (
        <section
          id="panel-transactions"
          role="tabpanel"
          aria-labelledby="tab-transactions"
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-700 dark:bg-[#131e30]"
        >
          <SectionHeading
            icon={Receipt}
            title="Company transactions"
            description="Record completed property transactions, provide supporting evidence, and track customer confirmation and verification."
          />

          {transactionError && (
            <AlertMessage>{transactionError}</AlertMessage>
          )}

          {transactionSuccess && (
            <AlertMessage type="success">
              {transactionSuccess}
            </AlertMessage>
          )}

          {approvedOwnerCompanies.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
              <Building2 className="mx-auto mb-3 text-slate-400" size={30} />
              <h4 className="font-bold text-[#01163f] dark:text-white">
                No approved company available
              </h4>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                You need an approved company with OWNER membership before you
                can record company transactions.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("companies")}
                className="mt-4 rounded-xl bg-[#01163f] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#102b59] dark:bg-[#c9a227] dark:text-[#01163f]"
              >
                View my companies
              </button>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <label
                  htmlFor="transaction-company"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Select company
                </label>

                <select
                  id="transaction-company"
                  value={transactionCompanyId}
                  onChange={(event) =>
                    handleTransactionCompanyChange(event.target.value)
                  }
                  className={inputClass}
                  disabled={transactionSubmitting}
                >
                  <option value="">Select an approved company</option>
                  {approvedOwnerCompanies.map((company) => (
                    <option key={company.id} value={company.id}>
                      {company.name}
                    </option>
                  ))}
                </select>
              </div>

              {transactionCompanyId && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      {
                        label: "Total transactions",
                        value: companyTransactionStats?.transactionCount ?? 0,
                      },
                      {
                        label: "Verified transactions",
                        value: companyTransactionStats?.verifiedCount ?? 0,
                      },
                      {
                        label: "Awaiting verification",
                        value:
                          companyTransactionStats?.pendingVerificationCount ?? 0,
                      },
                      {
                        label: "Disputed transactions",
                        value: companyTransactionStats?.disputedCount ?? 0,
                      },
                      {
                        label: "Rejected transactions",
                        value: companyTransactionStats?.rejectedCount ?? 0,
                      },
                      {
                        label: "Cancelled transactions",
                        value: companyTransactionStats?.cancelledCount ?? 0,
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/50"
                      >
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {stat.label}
                        </p>
                        <p className="mt-2 text-2xl font-bold text-[#01163f] dark:text-white">
                          {Number(stat.value).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700 sm:p-5">
                    <h4 className="font-bold text-[#01163f] dark:text-white">
                      Record a completed transaction
                    </h4>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Record only a transaction that has actually been
                      completed. The customer will be asked to confirm it.
                    </p>

                    <form
                      onSubmit={submitCompanyTransaction}
                      className="mt-5 space-y-4"
                    >
                      <div>
                        <label
                          htmlFor="transaction-authorization"
                          className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                        >
                          Authorized property
                        </label>

                        <select
                          id="transaction-authorization"
                          value={transactionForm.authorizationId}
                          onChange={(event) => {
                            const selectedRecord = (
                              portfolioRecords[transactionCompanyId] || []
                            ).find(
                              (record) =>
                                record.authorizationId === event.target.value
                            );

                            setTransactionForm((current) => ({
                              ...current,
                              authorizationId:
                                selectedRecord?.authorizationId || "",
                              propertyId: selectedRecord?.propertyId || "",
                            }));
                          }}
                          className={inputClass}
                          required
                          disabled={
                            Boolean(portfolioRecordsLoading[transactionCompanyId]) ||
                            transactionSubmitting
                          }
                        >
                          <option value="">
                            {portfolioRecordsLoading[transactionCompanyId]
                              ? "Loading company authorizations..."
                              : "Select an authorized property"}
                          </option>

                          {(portfolioRecords[transactionCompanyId] || []).map(
                            (record) => (
                              <option
                                key={record.authorizationId}
                                value={record.authorizationId}
                              >
                                {record.propertyTitle || "Untitled property"}
                                {" — "}
                                {String(
                                  record.authorizationStatus || "UNKNOWN"
                                ).replaceAll("_", " ")}
                                {" — "}
                                {String(
                                  record.authorizationSource || "UNKNOWN"
                                ).replaceAll("_", " ")}
                                {" — "}
                                {[
                                  record.propertyCity,
                                  record.propertyState,
                                ]
                                  .filter(Boolean)
                                  .join(", ")}
                              </option>
                            )
                          )}
                        </select>

                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                          Historical authorizations are included. The server
                          checks whether the selected authorization was valid
                          on the transaction completion date.
                        </p>

                        {!portfolioRecordsLoading[transactionCompanyId] &&
                          (portfolioRecords[transactionCompanyId] || [])
                            .length === 0 && (
                            <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                              No property authorization records were found for
                              this company. Authorize a property first.
                            </p>
                          )}
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="transaction-customer-email"
                            className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                          >
                            Customer TALPLACE email
                          </label>
                          <input
                            id="transaction-customer-email"
                            type="email"
                            autoComplete="email"
                            required
                            maxLength={255}
                            value={transactionForm.customerEmail}
                            onChange={(event) =>
                              setTransactionForm((current) => ({
                                ...current,
                                customerEmail: event.target.value,
                              }))
                            }
                            className={inputClass}
                            placeholder="customer@example.com"
                            disabled={transactionSubmitting}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="transaction-type"
                            className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                          >
                            Transaction type
                          </label>
                          <select
                            id="transaction-type"
                            required
                            value={transactionForm.transactionType}
                            onChange={(event) =>
                              setTransactionForm((current) => ({
                                ...current,
                                transactionType: event.target.value,
                              }))
                            }
                            className={inputClass}
                            disabled={transactionSubmitting}
                          >
                            <option value="">Select transaction type</option>
                            <option value="SALE">Property sale</option>
                            <option value="RENT">Property rental</option>
                            <option value="SHORT_LET">Short let</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="transaction-amount"
                            className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                          >
                            Completed transaction amount
                          </label>
                          <input
                            id="transaction-amount"
                            type="number"
                            min="0.01"
                            max="999999999999.99"
                            step="0.01"
                            required
                            value={transactionForm.amount}
                            onChange={(event) =>
                              setTransactionForm((current) => ({
                                ...current,
                                amount: event.target.value,
                              }))
                            }
                            className={inputClass}
                            placeholder="e.g. 25000000"
                            disabled={transactionSubmitting}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="transaction-currency"
                            className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                          >
                            Currency
                          </label>
                          <select
                            id="transaction-currency"
                            value={transactionForm.currency}
                            onChange={(event) =>
                              setTransactionForm((current) => ({
                                ...current,
                                currency: event.target.value,
                              }))
                            }
                            className={inputClass}
                            disabled={transactionSubmitting}
                          >
                            <option value="NGN">NGN — Nigerian Naira</option>
                            <option value="USD">USD — US Dollar</option>
                            <option value="GBP">GBP — British Pound</option>
                            <option value="EUR">EUR — Euro</option>
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="transaction-completed-at"
                            className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                          >
                            Transaction completion date
                          </label>
                          <input
                            id="transaction-completed-at"
                            type="date"
                            required
                            max={new Date().toISOString().slice(0, 10)}
                            value={transactionForm.completedAt}
                            onChange={(event) =>
                              setTransactionForm((current) => ({
                                ...current,
                                completedAt: event.target.value,
                              }))
                            }
                            className={inputClass}
                            disabled={transactionSubmitting}
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="company-transaction-evidence"
                          className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                        >
                          Supporting evidence (optional)
                        </label>
                        <input
                          id="company-transaction-evidence"
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                          multiple
                          onChange={(event) => {
                            const files = Array.from(event.target.files || []);
                            setTransactionEvidence(files.slice(0, 5));
                            if (files.length > 5) {
                              setTransactionError(
                                "Only the first five evidence files have been selected."
                              );
                            } else {
                              setTransactionError("");
                            }
                          }}
                          className={`${inputClass} file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold dark:file:bg-slate-700`}
                          disabled={transactionSubmitting}
                        />
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                          PDF, JPG or PNG. Maximum five files, 10 MB per file.
                          Evidence is stored privately.
                        </p>

                        {transactionEvidence.length > 0 && (
                          <ul className="mt-3 space-y-1">
                            {transactionEvidence.map((file, index) => (
                              <li
                                key={`${file.name}-${index}`}
                                className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300"
                              >
                                <FileText size={14} />
                                <span className="min-w-0 truncate">
                                  {file.name}
                                </span>
                                <span className="shrink-0 text-slate-400">
                                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                        Recording a transaction does not automatically verify
                        it. The customer must confirm it, or an administrator
                        must review the supporting evidence. Only verified
                        completed transactions qualify for company reviews.
                      </div>

                      <button
                        type="submit"
                        disabled={
                          transactionSubmitting ||
                          !transactionForm.authorizationId ||
                          !transactionForm.propertyId ||
                          (portfolioRecords[transactionCompanyId] || [])
                            .length === 0
                        }
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#01163f] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#102b59] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#c9a227] dark:text-[#01163f]"
                      >
                        {transactionSubmitting ? (
                          <>
                            <LoaderCircle size={17} className="animate-spin" />
                            Recording transaction...
                          </>
                        ) : (
                          <>
                            <Receipt size={17} />
                            Record transaction
                          </>
                        )}
                      </button>
                    </form>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-700">
                      <div>
                        <h4 className="font-bold text-[#01163f] dark:text-white">
                          Transaction history
                        </h4>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Transactions recorded for this company.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          loadCompanyTransactions(transactionCompanyId, 1)
                        }
                        disabled={transactionLoading}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <RefreshCw
                          size={14}
                          className={transactionLoading ? "animate-spin" : ""}
                        />
                        Refresh
                      </button>
                    </div>

                    {transactionLoading ? (
                      <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500 dark:text-slate-400">
                        <LoaderCircle size={18} className="animate-spin" />
                        Loading transactions...
                      </div>
                    ) : companyTransactions.length === 0 ? (
                      <div className="p-8 text-center">
                        <Receipt
                          size={30}
                          className="mx-auto mb-3 text-slate-400"
                        />
                        <p className="font-semibold text-slate-700 dark:text-slate-200">
                          No transactions recorded yet
                        </p>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          Completed transactions for this company will appear
                          here.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[850px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900/70 dark:text-slate-400">
                              <tr>
                                <th className="px-4 py-3">Property</th>
                                <th className="px-4 py-3">Customer</th>
                                <th className="px-4 py-3">Amount</th>
                                <th className="px-4 py-3">Completed</th>
                                <th className="px-4 py-3">Verification</th>
                                <th className="px-4 py-3">Review</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                              {companyTransactions.map((transaction) => (
                                <tr key={transaction.id}>
                                  <td className="px-4 py-4">
                                    <p className="font-semibold text-[#01163f] dark:text-white">
                                      {transaction.propertyTitleSnapshot ||
                                        "Untitled property"}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                      {String(
                                        transaction.transactionType || ""
                                      ).replaceAll("_", " ")}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                      {transaction.evidenceCount || 0} evidence
                                      file(s)
                                    </p>
                                  </td>
                                  <td className="px-4 py-4">
                                    <p className="font-medium text-slate-700 dark:text-slate-200">
                                      {transaction.customerName || "Customer"}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                      {transaction.customerEmail}
                                    </p>
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-700 dark:text-slate-200">
                                    {transaction.currency}{" "}
                                    {Number(transaction.amount).toLocaleString()}
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-4 text-slate-600 dark:text-slate-300">
                                    {formatDate(transaction.completedAt)}
                                  </td>
                                  <td className="px-4 py-4">
                                    <span
                                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                        transaction.verificationStatus ===
                                        "VERIFIED"
                                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
                                          : transaction.verificationStatus ===
                                              "DISPUTED" ||
                                            transaction.verificationStatus ===
                                              "REJECTED"
                                          ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
                                          : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                                      }`}
                                    >
                                      {String(
                                        transaction.verificationStatus ||
                                          "PENDING"
                                      ).replaceAll("_", " ")}
                                    </span>
                                  </td>
                                  <td className="px-4 py-4">
                                    {transaction.hasReview ? (
                                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                        {String(
                                          transaction.reviewStatus || "Submitted"
                                        ).replaceAll("_", " ")}
                                      </span>
                                    ) : (
                                      <span className="text-xs text-slate-400">
                                        No review
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 p-4 dark:border-slate-700">
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {transactionPagination?.total ?? companyTransactions.length}{" "}
                            transaction(s)
                            {transactionPagination?.totalPages
                              ? ` · Page ${transactionPagination.page} of ${transactionPagination.totalPages}`
                              : ""}
                          </p>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                loadCompanyTransactions(
                                  transactionCompanyId,
                                  transactionPage - 1
                                )
                              }
                              disabled={
                                transactionLoading || transactionPage <= 1
                              }
                              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-600 dark:text-slate-200"
                            >
                              Previous
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                loadCompanyTransactions(
                                  transactionCompanyId,
                                  transactionPage + 1
                                )
                              }
                              disabled={
                                transactionLoading ||
                                !transactionPagination ||
                                transactionPage >=
                                  transactionPagination.totalPages
                              }
                              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-600 dark:text-slate-200"
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </section>
      )}

      {/* REGISTER COMPANY TAB */}
      {activeTab === "registration" && (
        <section
          id="panel-registration"
          role="tabpanel"
          aria-labelledby="tab-registration"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-700 dark:bg-[#131e30]"
        >
          <SectionHeading
            icon={FileText}
            title="Register a company"
            description="Submit company information and registration documents for review."
          />

          {error && <AlertMessage>{error}</AlertMessage>}
          {success && <AlertMessage type="success">{success}</AlertMessage>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor="company-name"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Company name *
                </label>

                <input
                  id="company-name"
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  className={inputClass}
                  maxLength={150}
                  required
                  placeholder="Registered company name"
                />
              </div>

              <div>
                <label
                  htmlFor="company-registration-number"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Registration number
                </label>

                <input
                  id="company-registration-number"
                  name="registrationNumber"
                  value={form.registrationNumber}
                  onChange={updateField}
                  className={inputClass}
                  maxLength={100}
                  placeholder="CAC registration number"
                />
              </div>

              <div>
                <label
                  htmlFor="company-email"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Company email
                </label>

                <input
                  id="company-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={updateField}
                  className={inputClass}
                  maxLength={254}
                  placeholder="company@example.com"
                />
              </div>

              <div>
                <label
                  htmlFor="company-phone"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Company phone
                </label>

                <input
                  id="company-phone"
                  name="phone"
                  value={form.phone}
                  onChange={updateField}
                  className={inputClass}
                  maxLength={50}
                  placeholder="+234..."
                />
              </div>

              <div>
                <label
                  htmlFor="company-website"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Website
                </label>

                <input
                  id="company-website"
                  name="website"
                  type="url"
                  value={form.website}
                  onChange={updateField}
                  className={inputClass}
                  maxLength={255}
                  placeholder="https://example.com"
                />
              </div>

              <div>
                <label
                  htmlFor="company-city"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  City
                </label>

                <input
                  id="company-city"
                  name="city"
                  value={form.city}
                  onChange={updateField}
                  className={inputClass}
                  maxLength={100}
                  placeholder="City"
                />
              </div>

              <div>
                <label
                  htmlFor="company-state"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  State
                </label>

                <input
                  id="company-state"
                  name="state"
                  value={form.state}
                  onChange={updateField}
                  className={inputClass}
                  maxLength={100}
                  placeholder="State"
                />
              </div>

              <div>
                <label
                  htmlFor="company-country"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Country
                </label>

                <input
                  id="company-country"
                  name="country"
                  value={form.country}
                  onChange={updateField}
                  className={inputClass}
                  maxLength={100}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="company-address"
                className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Company address *
              </label>

              <textarea
                id="company-address"
                name="address"
                value={form.address}
                onChange={updateField}
                className={inputClass}
                rows={3}
                maxLength={2000}
                required
                placeholder="Full registered business address"
              />
            </div>

            <div>
              <label
                htmlFor="company-description"
                className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                About the company
              </label>

              <textarea
                id="company-description"
                name="description"
                value={form.description}
                onChange={updateField}
                className={inputClass}
                rows={4}
                maxLength={5000}
                placeholder="Briefly describe your company and its services."
              />
            </div>

            {/* Company documents */}
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor="company-logo"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Company logo (optional)
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600 hover:border-[#c9a227] dark:border-slate-600 dark:text-slate-300">
                  <Upload size={20} />

                  <span className="min-w-0 flex-1 break-all">
                    {logo ? logo.name : "Choose JPG or PNG logo"}
                  </span>

                  <input
                    id="company-logo"
                    type="file"
                    accept="image/jpeg,image/png"
                    className="sr-only"
                    onChange={(event) =>
                      setLogo(event.target.files?.[0] || null)
                    }
                  />
                </label>

                <p className="mt-1 text-xs text-slate-500">
                  Maximum 3 MB.
                </p>
              </div>

              <div>
                <label
                  htmlFor="company-certificate"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Registration certificate *
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600 hover:border-[#c9a227] dark:border-slate-600 dark:text-slate-300">
                  <FileText size={20} />

                  <span className="min-w-0 flex-1 break-all">
                    {certificate
                      ? certificate.name
                      : "Choose PDF, JPG or PNG"}
                  </span>

                  <input
                    id="company-certificate"
                    type="file"
                    accept="application/pdf,image/jpeg,image/png"
                    required
                    className="sr-only"
                    onChange={(event) =>
                      setCertificate(event.target.files?.[0] || null)
                    }
                  />
                </label>

                <p className="mt-1 text-xs text-slate-500">
                  Required. Maximum 10 MB.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="company-supporting-proof"
                className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Supporting proof documents (optional)
              </label>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600 hover:border-[#c9a227] dark:border-slate-600 dark:text-slate-300">
                <Upload size={20} />

                <span className="min-w-0 flex-1">
                  {supportingProof.length
                    ? `${supportingProof.length} file(s) selected`
                    : "Choose up to five PDF, JPG or PNG files"}
                </span>

                <input
                  id="company-supporting-proof"
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  multiple
                  className="sr-only"
                  onChange={(event) => {
                    const files = Array.from(event.target.files || []);

                    setSupportingProof(files.slice(0, 5));

                    if (files.length > 5) {
                      setError(
                        "Only the first five supporting documents were selected."
                      );
                    }
                  }}
                />
              </label>

              {supportingProof.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                  {supportingProof.map((file, index) => (
                    <li key={`${file.name}-${index}`}>{file.name}</li>
                  ))}
                </ul>
              )}

              <p className="mt-1 text-xs text-slate-500">
                Maximum five files, 10 MB each.
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              Your registration certificate and supporting documents are
              private and will only be available to authorized reviewers.
              Submitting this form does not automatically verify your agent
              account or change your account role.
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#01163f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#034361] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#c9a227] dark:text-[#01163f]"
            >
              {submitting ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Upload size={17} />
              )}

              {submitting
                ? "Submitting..."
                : "Submit company for review"}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}








