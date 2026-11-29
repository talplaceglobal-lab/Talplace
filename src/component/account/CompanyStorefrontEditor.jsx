"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  Globe,
  Save,
  Send,
  Upload,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  Eye,
} from "lucide-react";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

const EMPTY_CONTENT = {
  hero: {
    headline: "",
    subtitle: "",
    ctaLabel: "Explore our properties",
    ctaUrl: "#properties",
    imageUrl: "",
  },
  about: {
    heading: "About our company",
    body: "",
    mission: "",
    vision: "",
    history: "",
    values: "",
    imageUrl: "",
  },
  services: [],
  sections: [],
  contact: {
    email: "",
    phone: "",
    address: "",
    website: "",
  },
};

function normalizeContent(value) {
  const source = value && typeof value === "object" ? value : {};

  return {
    ...EMPTY_CONTENT,
    ...source,
    hero: { ...EMPTY_CONTENT.hero, ...(source.hero || {}) },
    about: { ...EMPTY_CONTENT.about, ...(source.about || {}) },
    contact: { ...EMPTY_CONTENT.contact, ...(source.contact || {}) },
    services: Array.isArray(source.services) ? source.services : [],
    sections: Array.isArray(source.sections) ? source.sections : [],
  };
}

function StatusPill({ status }) {
  const styles = {
    PENDING_REVIEW: "bg-amber-100 text-amber-800",
    APPROVED: "bg-emerald-100 text-emerald-800",
    CHANGES_REQUESTED: "bg-orange-100 text-orange-800",
    REJECTED: "bg-red-100 text-red-800",
  };

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${styles[status] || "bg-slate-100 text-slate-700"}`}>
      {(status || "UNKNOWN").replaceAll("_", " ")}
    </span>
  );
}

function Field({ label, value, onChange, multiline = false, placeholder = "" }) {
  const className = "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-[#c9a227] focus:ring-2 focus:ring-[#c9a227]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white";

  return (
    <label className="block space-y-2">
      <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</span>
      {multiline ? (
        <textarea
          rows={4}
          value={value || ""}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={className}
        />
      ) : (
        <input
          value={value || ""}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={className}
        />
      )}
    </label>
  );
}

export default function CompanyStorefrontEditor({ companies = [] }) {
  const [companyId, setCompanyId] = useState("");
  const [content, setContent] = useState(EMPTY_CONTENT);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadStorefront = useCallback(async (id, signal) => {
    if (!id) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/companies/${encodeURIComponent(id)}/storefront`,
        {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
          signal,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to load the storefront.");
      }

      setContent(normalizeContent(data.storefront?.draftContent));
      setVersions(Array.isArray(data.versions) ? data.versions : []);
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message || "Unable to load the storefront.");
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!companyId) return undefined;

    const controller = new AbortController();

    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        loadStorefront(companyId, controller.signal);
      }
    });

    return () => controller.abort();
  }, [companyId, loadStorefront]);

  const updateGroup = (group, field, value) => {
    setContent((current) => ({
      ...current,
      [group]: { ...current[group], [field]: value },
    }));
  };

  const updateItem = (group, index, field, value) => {
    setContent((current) => ({
      ...current,
      [group]: current[group].map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const addItem = (group) => {
    const item = group === "services"
      ? { title: "", description: "" }
      : { id: crypto.randomUUID(), title: "", body: "", imageUrl: "" };

    setContent((current) => ({
      ...current,
      [group]: [...current[group], item],
    }));
  };

  const removeItem = (group, index) => {
    setContent((current) => ({
      ...current,
      [group]: current[group].filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const moveItem = (group, index, direction) => {
    setContent((current) => {
      const items = [...current[group]];
      const target = index + direction;

      if (target < 0 || target >= items.length) return current;

      [items[index], items[target]] = [items[target], items[index]];

      return { ...current, [group]: items };
    });
  };

  const uploadImage = async (file, target, index = -1) => {
    if (!file || !companyId) return;

    setUploading(target);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch(
        `${API_URL}/api/companies/${encodeURIComponent(companyId)}/storefront/images`,
        {
          method: "POST",
          credentials: "include",
          body: formData,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false || !data.image?.url) {
        throw new Error(data.message || "Image upload failed.");
      }

      if (target === "hero") {
        updateGroup("hero", "imageUrl", data.image.url);
      } else if (target === "about") {
        updateGroup("about", "imageUrl", data.image.url);
      } else {
        updateItem("sections", index, "imageUrl", data.image.url);
      }

      setSuccess("Image uploaded. Save your draft to keep this change.");
    } catch (err) {
      setError(err.message || "Image upload failed.");
    } finally {
      setUploading("");
    }
  };

  const saveDraft = async () => {
    if (!companyId) return false;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/companies/${encodeURIComponent(companyId)}/storefront/draft`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ content }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to save your draft.");
      }

      setSuccess("Your storefront draft has been saved.");
      return true;
    } catch (err) {
      setError(err.message || "Unable to save your draft.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const submitForReview = async () => {
    if (!companyId) return;

    const confirmed = window.confirm(
      "Submit this storefront version for admin review? Your currently published website will remain visible until the new version is approved."
    );

    if (!confirmed) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/companies/${encodeURIComponent(companyId)}/storefront/draft`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ content }),
        }
      );

      const saved = await response.json().catch(() => ({}));

      if (!response.ok || saved.success === false) {
        throw new Error(saved.message || "Unable to save the draft before submission.");
      }

      const submitResponse = await fetch(
        `${API_URL}/api/companies/${encodeURIComponent(companyId)}/storefront/submit`,
        {
          method: "POST",
          credentials: "include",
          headers: { Accept: "application/json" },
        }
      );

      const submitted = await submitResponse.json().catch(() => ({}));

      if (!submitResponse.ok || submitted.success === false) {
        throw new Error(submitted.message || "Unable to submit the storefront.");
      }

      setSuccess(submitted.message || "Your storefront has been submitted for review.");
      await loadStorefront(companyId);
    } catch (err) {
      setError(err.message || "Unable to submit the storefront.");
    } finally {
      setSubmitting(false);
    }
  };

  const latestVersion = versions[0];
  const pendingReview = versions.some((version) => version.status === "PENDING_REVIEW");

  return (
    <section id="panel-storefront" role="tabpanel" aria-labelledby="tab-storefront" className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-[#131e30]">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#01163f] text-white dark:bg-[#c9a227] dark:text-[#01163f]">
            <Globe size={22} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#01163f] dark:text-white">Company storefront editor</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Build and submit your public company website.</p>
          </div>
        </div>

        {companies.length === 0 ? (
          <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
            You need an approved company that you own before you can create a storefront.
          </p>
        ) : (
          <label className="block max-w-xl space-y-2">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Choose a company</span>
            <select
              value={companyId}
              onChange={(event) => setCompanyId(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            >
              <option value="">Select your company</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>{company.name}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle size={18} className="shrink-0" /> {error}
        </div>
      )}

      {success && (
        <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          <CheckCircle2 size={18} className="shrink-0" /> {success}
        </div>
      )}

      {companyId && loading && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 p-5 text-sm text-slate-500 dark:border-slate-700">
          <LoaderCircle size={18} className="animate-spin" /> Loading storefront...
        </div>
      )}

      {companyId && !loading && (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-[#131e30]">
            <h4 className="mb-4 text-base font-bold text-[#01163f] dark:text-white">Hero section</h4>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Main headline" value={content.hero.headline} onChange={(value) => updateGroup("hero", "headline", value)} />
              <Field label="Subtitle" value={content.hero.subtitle} onChange={(value) => updateGroup("hero", "subtitle", value)} />
              <Field label="Button text" value={content.hero.ctaLabel} onChange={(value) => updateGroup("hero", "ctaLabel", value)} />
              <Field label="Button link" value={content.hero.ctaUrl} onChange={(value) => updateGroup("hero", "ctaUrl", value)} />
            </div>

            <div className="mt-5 space-y-3">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">Hero background image</label>
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploading)} onChange={(event) => uploadImage(event.target.files?.[0], "hero")} className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:font-semibold dark:text-slate-300 dark:file:bg-slate-700" />
              {uploading === "hero" && <p className="text-xs text-slate-500">Uploading image...</p>}
              {content.hero.imageUrl && <Image src={content.hero.imageUrl} alt="Storefront hero preview" width={1600} height={900} unoptimized className="h-48 w-full rounded-xl object-cover" />}
              <p className="text-xs text-slate-500">JPG, PNG or WEBP. Maximum 8 MB.</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-[#131e30]">
            <h4 className="mb-4 text-base font-bold text-[#01163f] dark:text-white">About your company</h4>

            <div className="mb-6 space-y-3">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                About section image
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={Boolean(uploading)}
                onChange={(event) => {
                  uploadImage(event.target.files?.[0], "about");
                  event.target.value = "";
                }}
                className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:font-semibold file:text-slate-700 dark:text-slate-300 dark:file:bg-slate-700 dark:file:text-white"
              />

              {uploading === "about" && (
                <p className="text-xs text-slate-500">Uploading About image...</p>
              )}

              {content.about.imageUrl && (
                <div className="space-y-2">
                  <Image
                    src={content.about.imageUrl}
                    alt="About company preview"
                    width={1200}
                    height={900}
                    unoptimized
                    className="h-48 w-full max-w-md rounded-xl object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => updateGroup("about", "imageUrl", "")}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={14} />
                    Remove About image
                  </button>
                </div>
              )}

              <p className="text-xs text-slate-500">
                JPG, PNG or WEBP. Maximum 8 MB.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Section heading" value={content.about.heading} onChange={(value) => updateGroup("about", "heading", value)} />
              <Field label="Company history" value={content.about.history} onChange={(value) => updateGroup("about", "history", value)} multiline />
              <Field label="About description" value={content.about.body} onChange={(value) => updateGroup("about", "body", value)} multiline />
              <Field label="Mission" value={content.about.mission} onChange={(value) => updateGroup("about", "mission", value)} multiline />
              <Field label="Vision" value={content.about.vision} onChange={(value) => updateGroup("about", "vision", value)} multiline />
              <Field label="Values" value={content.about.values} onChange={(value) => updateGroup("about", "values", value)} multiline />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-[#131e30]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h4 className="text-base font-bold text-[#01163f] dark:text-white">Services</h4>
              <button type="button" onClick={() => addItem("services")} className="inline-flex items-center gap-2 rounded-lg bg-[#01163f] px-3 py-2 text-xs font-bold text-white dark:bg-[#c9a227] dark:text-[#01163f]"><Plus size={15} /> Add service</button>
            </div>
            {content.services.length === 0 && <p className="text-sm text-slate-500">Add the services your company provides.</p>}
            <div className="space-y-4">
              {content.services.map((service, index) => (
                <div key={index} className="grid gap-3 rounded-xl border border-slate-200 p-4 md:grid-cols-2 dark:border-slate-700">
                  <Field label="Service title" value={service.title} onChange={(value) => updateItem("services", index, "title", value)} />
                  <Field label="Description" value={service.description} onChange={(value) => updateItem("services", index, "description", value)} multiline />
                  <div className="flex items-center gap-2 md:col-span-2">
                    <button type="button" disabled={index === 0} onClick={() => moveItem("services", index, -1)} className="rounded-lg border p-2 disabled:opacity-30 dark:border-slate-600" aria-label="Move service up"><ChevronUp size={16} /></button>
                    <button type="button" disabled={index === content.services.length - 1} onClick={() => moveItem("services", index, 1)} className="rounded-lg border p-2 disabled:opacity-30 dark:border-slate-600" aria-label="Move service down"><ChevronDown size={16} /></button>
                    <button type="button" onClick={() => removeItem("services", index)} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600"><Trash2 size={14} /> Remove</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-[#131e30]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h4 className="text-base font-bold text-[#01163f] dark:text-white">Additional website sections</h4>
              <button type="button" onClick={() => addItem("sections")} className="inline-flex items-center gap-2 rounded-lg bg-[#01163f] px-3 py-2 text-xs font-bold text-white dark:bg-[#c9a227] dark:text-[#01163f]"><Plus size={15} /> Add section</button>
            </div>
            <p className="mb-4 text-xs text-slate-500">Create sections such as Why Choose Us, Our Approach, or Our Achievements.</p>
            <div className="space-y-4">
              {content.sections.map((section, index) => (
                <div key={section.id || index} className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                  <Field label="Section title" value={section.title} onChange={(value) => updateItem("sections", index, "title", value)} />
                  <Field label="Section content" value={section.body} onChange={(value) => updateItem("sections", index, "body", value)} multiline />
                  <label className="block space-y-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Section image
                    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploading)} onChange={(event) => uploadImage(event.target.files?.[0], `section-${index}`, index)} className="block w-full text-sm font-normal" />
                  </label>
                  {uploading === `section-${index}` && <p className="text-xs text-slate-500">Uploading image...</p>}
                  {section.imageUrl && <Image src={section.imageUrl} alt={section.title || "Section preview"} width={1200} height={675} unoptimized className="h-40 w-full rounded-xl object-cover" />}
                  <div className="flex items-center gap-2">
                    <button type="button" disabled={index === 0} onClick={() => moveItem("sections", index, -1)} className="rounded-lg border p-2 disabled:opacity-30 dark:border-slate-600" aria-label="Move section up"><ChevronUp size={16} /></button>
                    <button type="button" disabled={index === content.sections.length - 1} onClick={() => moveItem("sections", index, 1)} className="rounded-lg border p-2 disabled:opacity-30 dark:border-slate-600" aria-label="Move section down"><ChevronDown size={16} /></button>
                    <button type="button" onClick={() => removeItem("sections", index)} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600"><Trash2 size={14} /> Remove</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-[#131e30]">
            <h4 className="mb-4 text-base font-bold text-[#01163f] dark:text-white">Contact information</h4>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Contact email" value={content.contact.email} onChange={(value) => updateGroup("contact", "email", value)} />
              <Field label="Phone number" value={content.contact.phone} onChange={(value) => updateGroup("contact", "phone", value)} />
              <Field label="Office address" value={content.contact.address} onChange={(value) => updateGroup("contact", "address", value)} multiline />
              <Field label="Website URL" value={content.contact.website} onChange={(value) => updateGroup("contact", "website", value)} />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-[#131e30]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-base font-bold text-[#01163f] dark:text-white">Submission history</h4>
              {latestVersion && <StatusPill status={latestVersion.status} />}
            </div>
            {versions.length === 0 ? (
              <p className="text-sm text-slate-500">No storefront versions have been submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {versions.map((version) => (
                  <div key={version.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-800 dark:text-white">Version {version.version}</span>
                      <StatusPill status={version.status} />
                    </div>
                    {version.reviewNote && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Reviewer feedback: {version.reviewNote}</p>}
                    {version.submittedAt && <p className="mt-1 text-xs text-slate-500">Submitted: {new Date(version.submittedAt).toLocaleString()}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {pendingReview && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              A version is already awaiting review. You can continue editing and saving your draft, but another submission must wait until this review is completed.
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={saveDraft} disabled={saving || submitting || Boolean(uploading)} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-white">
              {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}
              {saving ? "Saving..." : "Save draft"}
            </button>
            <button type="button" onClick={submitForReview} disabled={saving || submitting || Boolean(uploading) || pendingReview} className="inline-flex items-center gap-2 rounded-xl bg-[#01163f] px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#c9a227] dark:text-[#01163f]">
              {submitting ? <LoaderCircle size={17} className="animate-spin" /> : <Send size={17} />}
              {submitting ? "Submitting..." : "Submit for approval"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}