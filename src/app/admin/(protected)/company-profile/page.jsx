
"use client";

import { useEffect, useState } from "react";
import { Building2, Save, LoaderCircle, CheckCircle2, AlertCircle } from "lucide-react";

const API_URL = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const initialProfile = {
    companyName: "TALPLACE",
    email: "",
    phone: "",
    website: "",
    address: "",
    description: "",
};

async function profileRequest(options = {}) {
    const response = await fetch(`${API_URL}/api/admin/company-profile`, {
        ...options,
        credentials: "include",
        headers: {
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...options.headers,
        },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
        throw new Error(
            data.message || `Request failed (${response.status}).`
        );
    }

    return data;
}

export default function CompanyProfilePage() {
    const [profile, setProfile] = useState(initialProfile);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        let cancelled = false;

        async function loadProfile() {
            setLoading(true);
            setError("");

            try {
                const data = await profileRequest();

                if (!cancelled) {
                    setProfile({
                        ...initialProfile,
                        ...data.profile,
                    });
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.message ||
                            "Unable to load the company profile."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadProfile();

        return () => {
            cancelled = true;
        };
    }, []);

    const updateField = (event) => {
        const { name, value } = event.target;

        setProfile((current) => ({
            ...current,
            [name]: value,
        }));

        setSaved(false);
        setError("");
        setNotice("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setSaving(true);
        setSaved(false);
        setError("");
        setNotice("");

        try {
            const data = await profileRequest({
                method: "PUT",
                body: JSON.stringify(profile),
            });

            setProfile({
                ...initialProfile,
                ...data.profile,
            });

            setSaved(true);
            setNotice(data.message || "Company profile saved successfully.");
        } catch (err) {
            setError(
                err.message || "Unable to save the company profile."
            );
        } finally {
            setSaving(false);
        }
    };

    const inputClass =
        "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-[#0b1727] dark:text-white";

    const busy = loading || saving;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
                    Company Profile
                </h1>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    Manage the company information displayed across TALPLACE.
                </p>
            </div>

            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
                >
                    <AlertCircle size={19} className="mt-0.5 shrink-0" />
                    <div>
                        <p className="font-semibold">Something went wrong</p>
                        <p className="mt-1">{error}</p>
                    </div>
                </div>
            )}

            {saved && (
                <div
                    role="status"
                    className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
                >
                    <CheckCircle2 size={19} className="shrink-0" />
                    <span>{notice}</span>
                </div>
            )}

            {loading ? (
                <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#102033]">
                    <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                        <LoaderCircle size={20} className="animate-spin" />
                        Loading company profile...
                    </div>
                </div>
            ) : (
                <form
                    onSubmit={handleSubmit}
                    className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033] sm:p-7"
                >
                    <div className="mb-6 flex items-center gap-3">
                        <div className="rounded-xl bg-[#034361]/10 p-3 text-[#034361] dark:text-[#D4AF37]">
                            <Building2 size={23} />
                        </div>

                        <div>
                            <h2 className="font-semibold text-slate-900 dark:text-white">
                                Company Information
                            </h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                Enter your official business details.
                            </p>
                        </div>
                    </div>

                    <fieldset disabled={busy} className="min-w-0">
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                Company name *
                                <input
                                    name="companyName"
                                    value={profile.companyName}
                                    onChange={updateField}
                                    required
                                    maxLength={150}
                                    className={inputClass}
                                />
                            </label>

                            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                Company email
                                <input
                                    name="email"
                                    type="email"
                                    value={profile.email}
                                    onChange={updateField}
                                    placeholder="hello@example.com"
                                    maxLength={255}
                                    className={inputClass}
                                />
                            </label>

                            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                Phone number
                                <input
                                    name="phone"
                                    type="tel"
                                    value={profile.phone}
                                    onChange={updateField}
                                    placeholder="Company phone number"
                                    maxLength={50}
                                    className={inputClass}
                                />
                            </label>

                            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                Website
                                <input
                                    name="website"
                                    type="url"
                                    value={profile.website}
                                    onChange={updateField}
                                    placeholder="https://example.com"
                                    maxLength={255}
                                    className={inputClass}
                                />
                            </label>

                            <label className="text-sm font-medium text-slate-700 dark:text-slate-200 md:col-span-2">
                                Office address
                                <input
                                    name="address"
                                    value={profile.address}
                                    onChange={updateField}
                                    placeholder="Enter company address"
                                    className={inputClass}
                                />
                            </label>

                            <label className="text-sm font-medium text-slate-700 dark:text-slate-200 md:col-span-2">
                                About the company
                                <textarea
                                    name="description"
                                    value={profile.description}
                                    onChange={updateField}
                                    rows={5}
                                    placeholder="Write a short description about TALPLACE..."
                                    className={inputClass}
                                />
                            </label>
                        </div>
                    </fieldset>

                    <div className="mt-7 flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {saving
                                ? "Saving company information..."
                                : saved
                                  ? "Your company details have been saved to the database."
                                  : "Complete your company information and save."}
                        </p>

                        <button
                            type="submit"
                            disabled={busy}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#02334a] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving ? (
                                <LoaderCircle
                                    size={17}
                                    className="animate-spin"
                                />
                            ) : (
                                <Save size={17} />
                            )}
                            {saving ? "Saving..." : "Save Profile"}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}
