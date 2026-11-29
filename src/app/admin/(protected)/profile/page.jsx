
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
    UserRound,
    Camera,
    Upload,
    Save,
    ArrowLeft,
    Mail,
    Phone,
    ShieldCheck,
    CheckCircle2,
    X,
} from "lucide-react";

const defaultProfile = {
    name: "",
    email: "",
    phone: "",
    role: "",
    bio: "",
    photo: "",
};

async function adminProfileRequest(url, options = {}) {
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
        throw new Error(
            data.message || "Something went wrong. Please try again."
        );
    }

    return data;
}

export default function AdminProfilePage() {
    const [profile, setProfile] = useState(defaultProfile);
    const [savedProfile, setSavedProfile] = useState(defaultProfile);
    const [photoPreview, setPhotoPreview] = useState("");
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);
    const fileRef = useRef(null);

    useEffect(() => {
        let cancelled = false;

        async function loadProfile() {
            setLoading(true);
            setMessage("");

            try {
                const data = await adminProfileRequest(
                    "/api/admin/profile"
                );

                if (cancelled) return;

                const loadedProfile = {
                    ...defaultProfile,
                    ...data.profile,
                };

                setProfile(loadedProfile);
                setSavedProfile(loadedProfile);
                setPhotoPreview(loadedProfile.photo || "");
            } catch (error) {
                if (!cancelled) {
                    setMessage(
                        error.message || "Unable to load your profile."
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        loadProfile();

        return () => {
            cancelled = true;
        };
    }, []);

    function handleChange(event) {
        const { name, value } = event.target;

        setProfile((previous) => ({
            ...previous,
            [name]: value,
        }));

        setMessage("");
    }

    function handlePhotoChange(event) {
        const file = event.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            setMessage("Please select a JPG, PNG, or WebP image.");
            event.target.value = "";
            return;
        }

        if (file.size > 1.5 * 1024 * 1024) {
            setMessage("Please choose an image smaller than 1.5 MB.");
            event.target.value = "";
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            const image = String(reader.result || "");

            setPhotoPreview(image);
            setProfile((previous) => ({
                ...previous,
                photo: image,
            }));
            setMessage("");
        };

        reader.onerror = () => {
            setMessage(
                "Could not read the selected image. Please try again."
            );
        };

        reader.readAsDataURL(file);
    }

    async function handleSave(event) {
        event.preventDefault();

        const updatedProfile = {
            ...profile,
            name: profile.name.trim(),
            email: profile.email.trim(),
            phone: profile.phone.trim(),
            bio: profile.bio.trim(),
        };

        if (!updatedProfile.name || !updatedProfile.email) {
            setMessage("Name and email are required.");
            return;
        }

        setSaving(true);
        setMessage("");

        try {
            const data = await adminProfileRequest(
                "/api/admin/profile",
                {
                    method: "PATCH",
                    body: JSON.stringify(updatedProfile),
                }
            );

            const saved = {
                ...defaultProfile,
                ...data.profile,
            };

            setProfile(saved);
            setSavedProfile(saved);
            setPhotoPreview(saved.photo || "");
            setMessage(data.message || "Profile saved successfully.");

            if (fileRef.current) {
                fileRef.current.value = "";
            }

            window.dispatchEvent(
                new Event("talplace-admin-profile-updated")
            );
        } catch (error) {
            setMessage(
                error.message || "Could not save your profile."
            );
        } finally {
            setSaving(false);
        }
    }

    function handleCancel() {
        setProfile({ ...savedProfile });
        setPhotoPreview(savedProfile.photo || "");
        setMessage("");

        if (fileRef.current) {
            fileRef.current.value = "";
        }
    }

    function removePhoto() {
        setProfile((previous) => ({
            ...previous,
            photo: "",
        }));

        setPhotoPreview("");

        if (fileRef.current) {
            fileRef.current.value = "";
        }

        setMessage("");
    }

    const initials = (profile.name || "")
        .split(" ")
        .filter(Boolean)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

    const isSuccess = message.toLowerCase().includes("successfully");

    return (
        <main className="min-h-screen bg-gray-50 px-4 py-6 text-gray-900 dark:bg-[#0b1728] dark:text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-5xl space-y-6">
                {/* Page heading */}
                <div>
                    <Link
                        href="/admin"
                        className="mb-4 inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-[#034361] dark:hover:text-[#D4AF37]"
                    >
                        <ArrowLeft size={16} />
                        Back to dashboard
                    </Link>

                    <h1 className="text-2xl font-extrabold sm:text-3xl">
                        Admin Profile
                    </h1>

                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        Manage your profile photo and administrator information.
                    </p>
                </div>

                {loading ? (
                    <section className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-[#102033]">
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Loading administrator profile...
                        </p>
                    </section>
                ) : (
                    <>
                        {/* Profile overview */}
                        <section className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#102033]">
                            <div className="h-32 bg-gradient-to-r from-[#034361] via-[#07516d] to-[#C9A227] sm:h-40" />

                            <div className="px-5 pb-6 sm:px-8">
                                <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end">
                                    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-[#034361] text-2xl font-extrabold text-white shadow-lg dark:border-[#102033] sm:h-28 sm:w-28">
                                        {photoPreview ? (
                                            <img
                                                src={photoPreview}
                                                alt="Administrator profile"
                                                className="h-full w-full rounded-[12px] object-cover"
                                            />
                                        ) : (
                                            initials || (
                                                <UserRound size={38} />
                                            )
                                        )}

                                        <button
                                            type="button"
                                            onClick={() =>
                                                fileRef.current?.click()
                                            }
                                            aria-label="Upload profile photo"
                                            className="absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#C9A227] text-[#102033] shadow dark:border-[#102033]"
                                        >
                                            <Camera size={17} />
                                        </button>
                                    </div>

                                    <div className="mb-5 min-w-0 flex-1 pb-1">
                                        <h2 className="break-words text-xl font-extrabold text-gray-900 dark:text-white">
                                            {profile.name || "Administrator"}
                                        </h2>

                                        <p className="mt-1 break-all text-xs text-gray-500 dark:text-gray-400">
                                            {profile.email}
                                        </p>

                                        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                                            <ShieldCheck size={14} />
                                            {profile.role || "Administrator"}
                                        </span>
                                    </div>
                                </div>

                                <div className="mt-6 flex flex-wrap items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            fileRef.current?.click()
                                        }
                                        className="inline-flex items-center gap-2 rounded-xl bg-[#034361] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#07516d]"
                                    >
                                        <Upload size={16} />
                                        Upload photo
                                    </button>

                                    {photoPreview && (
                                        <button
                                            type="button"
                                            onClick={removePhoto}
                                            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5"
                                        >
                                            <X size={16} />
                                            Remove photo
                                        </button>
                                    )}

                                    <span className="text-xs text-gray-400">
                                        JPG, PNG or WebP · Maximum 1.5 MB
                                    </span>
                                </div>

                                <input
                                    ref={fileRef}
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={handlePhotoChange}
                                    className="hidden"
                                />
                            </div>
                        </section>

                        {/* Editable profile form */}
                        <form
                            onSubmit={handleSave}
                            className="space-y-6"
                        >
                            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-8">
                                <div className="mb-6 border-b border-gray-100 pb-5 dark:border-white/10">
                                    <h2 className="text-lg font-extrabold">
                                        Personal information
                                    </h2>

                                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                        Update the details associated with your administrator profile.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                    <div>
                                        <label
                                            htmlFor="name"
                                            className="mb-2 block text-sm font-semibold"
                                        >
                                            Full name{" "}
                                            <span className="text-red-500">
                                                *
                                            </span>
                                        </label>

                                        <input
                                            id="name"
                                            name="name"
                                            required
                                            maxLength={150}
                                            value={profile.name}
                                            onChange={handleChange}
                                            placeholder="Enter your full name"
                                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728] dark:focus:border-[#C9A227]"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="email"
                                            className="mb-2 block text-sm font-semibold"
                                        >
                                            Email address{" "}
                                            <span className="text-red-500">
                                                *
                                            </span>
                                        </label>

                                        <div className="relative">
                                            <Mail
                                                size={17}
                                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                            />

                                            <input
                                                id="email"
                                                name="email"
                                                type="email"
                                                required
                                                maxLength={254}
                                                value={profile.email}
                                                onChange={handleChange}
                                                placeholder="admin@talplace.com"
                                                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728] dark:focus:border-[#C9A227]"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="phone"
                                            className="mb-2 block text-sm font-semibold"
                                        >
                                            Phone number
                                        </label>

                                        <div className="relative">
                                            <Phone
                                                size={17}
                                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                            />

                                            <input
                                                id="phone"
                                                name="phone"
                                                type="tel"
                                                maxLength={40}
                                                value={profile.phone}
                                                onChange={handleChange}
                                                placeholder="+234..."
                                                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728] dark:focus:border-[#C9A227]"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="role"
                                            className="mb-2 block text-sm font-semibold"
                                        >
                                            Administrator role
                                        </label>

                                        <input
                                            id="role"
                                            name="role"
                                            value={profile.role}
                                            readOnly
                                            className="w-full cursor-not-allowed rounded-xl border border-gray-200 bg-gray-100 px-4 py-3 text-sm text-gray-500 outline-none dark:border-white/10 dark:bg-white/5 dark:text-gray-400"
                                        />

                                        <p className="mt-1.5 text-xs text-gray-400">
                                            Roles are managed through your access-control system.
                                        </p>
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label
                                            htmlFor="bio"
                                            className="mb-2 block text-sm font-semibold"
                                        >
                                            About me
                                        </label>

                                        <textarea
                                            id="bio"
                                            name="bio"
                                            rows={4}
                                            maxLength={500}
                                            value={profile.bio}
                                            onChange={handleChange}
                                            placeholder="Write a short introduction..."
                                            className="w-full resize-y rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728] dark:focus:border-[#C9A227]"
                                        />

                                        <p className="mt-1 text-right text-xs text-gray-400">
                                            {profile.bio.length}/500 characters
                                        </p>
                                    </div>
                                </div>
                            </section>

                            {message && (
                                <div
                                    role="status"
                                    className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${
                                        isSuccess
                                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
                                            : "border-red-200 bg-red-50 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
                                    }`}
                                >
                                    {isSuccess && (
                                        <CheckCircle2
                                            size={18}
                                            className="shrink-0"
                                        />
                                    )}
                                    {message}
                                </div>
                            )}

                            <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={handleCancel}
                                    disabled={saving}
                                    className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-50 disabled:opacity-60 dark:border-white/10 dark:bg-[#102033] dark:text-gray-300 dark:hover:bg-white/5"
                                >
                                    Cancel changes
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#07516d] disabled:opacity-60"
                                >
                                    <Save size={17} />
                                    {saving ? "Saving..." : "Save profile"}
                                </button>
                            </div>
                        </form>
                    </>
                )}
            </div>
        </main>
    );
}
