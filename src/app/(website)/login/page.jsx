
"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    ArrowLeft,
    Home,
    ShieldCheck,
    CheckCircle2,
    X,
    KeyRound,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";


export default function LoginPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-screen items-center justify-center">
                    Loading login...
                </div>
            }
        >
            <LoginPageContent />
        </Suspense>
    );
}
function LoginPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const requestedRedirect = searchParams.get("redirect");
    const redirectTo =
        requestedRedirect &&
        requestedRedirect.startsWith("/") &&
        !requestedRedirect.startsWith("//") &&
        !requestedRedirect.includes("\\")
            ? requestedRedirect
            : "/";

    const [showPassword, setShowPassword] = useState(false);
    const authError = searchParams.get("error");
    const initialResetToken = searchParams.get("resetToken") || "";
    const [error, setError] = useState(() => {
        if (authError === "account_inactive") return "Your account is inactive. Please contact support."; 
        if (authError === "google_auth_failed") return "Google sign-in failed. Please try again."; 
        if (authError === "google_cancelled") return "Google sign-in was cancelled."; 
        return "";
    });
    const [success, setSuccess] = useState(() =>
        searchParams.get("registered") === "1"
            ? "Your account was created successfully. Please sign in."
            : ""
    );
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);

    // Forgot password modal state
    const [forgotOpen, setForgotOpen] = useState(false);
    const [forgotEmail, setForgotEmail] = useState("");
    const [forgotLoading, setForgotLoading] = useState(false);
    const [forgotError, setForgotError] = useState("");
    const [forgotMessage, setForgotMessage] = useState("");

    // Reset password modal state
    const [resetOpen, setResetOpen] = useState(() => Boolean(initialResetToken));
    const [resetToken, setResetToken] = useState(initialResetToken);
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [resetLoading, setResetLoading] = useState(false);
    const [resetError, setResetError] = useState("");
    const [resetSuccess, setResetSuccess] = useState("");


    const apiUrl =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

    const [formData, setFormData] = useState({
        email: "",
        password: "",
        remember: false,
    });


    const updateField = (field, value) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    /* EMAIL / PASSWORD LOGIN */

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (loading || googleLoading) return;

        setError("");
        setSuccess("");
        setLoading(true);

        try {
            const response = await fetch(`${apiUrl}/api/auth/login`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: formData.email.trim(),
                    password: formData.password,
                    remember: formData.remember,
                }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                setError(data.message || "Invalid email or password.");
                return;
            }

            window.dispatchEvent(new Event("authChanged"));
            setSuccess("Login successful. Redirecting...");

            router.replace(redirectTo);
            router.refresh();
        } catch (err) {
            console.error("Login request failed:", err);

            setError(
                "Unable to connect to the server. Please make sure the Express backend is running."
            );
        } finally {
            setLoading(false);
        }
    };

    /* GOOGLE LOGIN */

    const handleGoogleLogin = () => {
        if (googleLoading || loading) return;

        setError("");
        setGoogleLoading(true);

        window.location.href = `${apiUrl}/api/auth/google?redirect=${encodeURIComponent(redirectTo)}`;
    };

    /* OPEN FORGOT PASSWORD MODAL */

    const openForgotModal = () => {
        setForgotEmail(formData.email);
        setForgotError("");
        setForgotMessage("");
        setForgotOpen(true);
    };

    /* REQUEST PASSWORD RESET LINK */

    const handleForgotPassword = async (e) => {
        e.preventDefault();

        if (forgotLoading) return;

        setForgotLoading(true);
        setForgotError("");
        setForgotMessage("");

        try {
            const response = await fetch(
                `${apiUrl}/api/auth/forgot-password`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        email: forgotEmail.trim(),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                setForgotError(
                    data.message || "Unable to request a reset link."
                );
                return;
            }

            setForgotMessage(
                data.message ||
                    "If an eligible account exists for that email, a reset link will be sent shortly."
            );
        } catch (err) {
            console.error("Forgot password request failed:", err);

            setForgotError(
                "Unable to connect to the server. Please try again."
            );
        } finally {
            setForgotLoading(false);
        }
    };

    /* RESET PASSWORD */

    const handleResetPassword = async (e) => {
        e.preventDefault();

        if (resetLoading) return;

        setResetError("");
        setResetSuccess("");

        if (newPassword.length < 8) {
            setResetError(
                "Your password must contain at least 8 characters."
            );
            return;
        }

        if (newPassword !== confirmPassword) {
            setResetError("Your passwords do not match.");
            return;
        }

        setResetLoading(true);

        try {
            const response = await fetch(
                `${apiUrl}/api/auth/reset-password`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        token: resetToken,
                        password: newPassword,
                        confirmPassword,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                setResetError(
                    data.message || "Unable to reset your password."
                );
                return;
            }

            setResetSuccess(
                data.message ||
                    "Your password has been reset successfully. You can now sign in."
            );

            setNewPassword("");
            setConfirmPassword("");

            // Remove the reset token from the visible URL.
            window.history.replaceState({}, "", "/login");
        } catch (err) {
            console.error("Reset password request failed:", err);

            setResetError(
                "Unable to connect to the server. Please try again."
            );
        } finally {
            setResetLoading(false);
        }
    };

    /* CLOSE MODALS */

    const closeForgotModal = () => {
        setForgotOpen(false);
        setForgotError("");
    };

    const closeResetModal = () => {
        if (resetLoading) return;

        setResetOpen(false);
        setResetToken("");
        setNewPassword("");
        setConfirmPassword("");
        setResetError("");
        setResetSuccess("");

        window.history.replaceState({}, "", "/login");
    };

    return (
        <main className="min-h-screen w-full bg-[#F8FAFB] text-gray-900 transition-colors duration-300 dark:bg-[#071321] dark:text-gray-100">
            <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
                <div className="mx-auto mb-6 flex max-w-6xl items-center justify-between">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#034361] transition hover:text-[#C9A227] dark:text-gray-300 dark:hover:text-[#E5C65B]"
                    >
                        <ArrowLeft size={17} />
                        Back to Home
                    </Link>

                    <div className="flex items-center gap-3">
                        <span className="hidden text-sm text-gray-500 dark:text-gray-400 sm:block">
                            Don&apos;t have an account?
                        </span>

                        <Link
                            href="/register"
                            className="rounded-xl border border-[#034361] px-4 py-2.5 text-sm font-semibold text-[#034361] transition hover:bg-[#034361] hover:text-white dark:border-[#C9A227]/70 dark:text-[#E5C65B] dark:hover:bg-[#C9A227] dark:hover:text-[#071321]"
                        >
                            Create Account
                        </Link>
                    </div>
                </div>

                <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl border border-transparent bg-white shadow-xl transition-colors duration-300 dark:border-white/10 dark:bg-[#102033] lg:grid-cols-2">
                    {/* LEFT SIDE */}

                    <div className="hidden bg-[#034361] p-10 dark:bg-[#0a2638] lg:flex lg:flex-col lg:justify-between xl:p-14">
                        <div>
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C9A227] text-white">
                                <ShieldCheck size={25} />
                            </div>

                            <h1 className="mt-8 max-w-md text-4xl font-bold leading-tight text-white">
                                Welcome back to your property journey.
                            </h1>

                            <p className="mt-5 max-w-md text-sm leading-7 text-blue-100">
                                Sign in to manage your saved properties,
                                enquiries and TalPlace activity from one place.
                            </p>
                        </div>

                        <div className="mt-12 space-y-5">
                            <LoginBenefit text="Access your saved properties" />
                            <LoginBenefit text="Manage your property enquiries" />
                            <LoginBenefit text="Keep your account information secure" />
                            <LoginBenefit text="Manage your listings as an agent" />
                        </div>

                        <div className="mt-12 border-t border-white/10 pt-6">
                            <p className="text-xs leading-5 text-blue-200">
                                Your TalPlace account gives you one place
                                to manage your property experience.
                            </p>
                        </div>
                    </div>

                    {/* RIGHT SIDE */}

                    <div className="p-6 sm:p-10 lg:p-12 xl:p-14">
                        <div className="mb-8 flex items-center justify-center lg:hidden">
                            <div className="flex items-center gap-2.5">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#034361] text-white">
                                    <Home size={19} />
                                </div>

                                <span className="text-xl font-bold text-[#034361] dark:text-gray-100">
                                    Tal<span className="text-[#C9A227]">Place</span>
                                </span>
                            </div>
                        </div>

                        <div>
                            <h2 className="text-2xl font-bold text-[#034361] dark:text-gray-100 sm:text-3xl">
                                Welcome back
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
                                Sign in to continue to your TalPlace account.
                            </p>
                        </div>

                        {error && (
                            <div
                                role="alert"
                                aria-live="polite"
                                className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-400/20 dark:bg-red-950/40 dark:text-red-300"
                            >
                                {error}
                            </div>
                        )}

                        {success && (
                            <div
                                role="status"
                                aria-live="polite"
                                className="mt-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-emerald-400/20 dark:bg-emerald-950/30 dark:text-emerald-300"
                            >
                                {success}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="mt-8">
                            {/* EMAIL */}

                            <div>
                                <label
                                    htmlFor="email"
                                    className="text-sm font-semibold text-[#034361] dark:text-gray-100"
                                >
                                    Email address
                                </label>

                                <div className="relative mt-2">
                                    <Mail
                                        size={18}
                                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
                                    />

                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        required
                                        autoComplete="email"
                                        value={formData.email}
                                        onChange={(e) =>
                                            updateField("email", e.target.value)
                                        }
                                        placeholder="Enter your email address"
                                        className="h-[52px] w-full rounded-xl border border-gray-200 bg-white pl-11 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0b1929] dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#C9A227] dark:focus:ring-[#C9A227]/10"
                                    />
                                </div>
                            </div>

                            {/* PASSWORD */}

                            <div className="mt-5">
                                <div className="flex items-center justify-between">
                                    <label
                                        htmlFor="password"
                                        className="text-sm font-semibold text-[#034361] dark:text-gray-100"
                                    >
                                        Password
                                    </label>

                                    <button
                                        type="button"
                                        onClick={openForgotModal}
                                        className="text-xs font-semibold text-[#034361] transition hover:text-[#C9A227] hover:underline dark:text-[#E5C65B] dark:hover:text-[#F0D77D]"
                                    >
                                        Forgot password?
                                    </button>
                                </div>

                                <div className="relative mt-2">
                                    <Lock
                                        size={18}
                                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
                                    />

                                    <input
                                        id="password"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        required
                                        autoComplete="current-password"
                                        value={formData.password}
                                        onChange={(e) =>
                                            updateField("password", e.target.value)
                                        }
                                        placeholder="Enter your password"
                                        className="h-[52px] w-full rounded-xl border border-gray-200 bg-white pl-11 pr-12 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0b1929] dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#C9A227] dark:focus:ring-[#C9A227]/10"
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword((prev) => !prev)
                                        }
                                        aria-label={
                                            showPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#034361] dark:text-gray-500 dark:hover:text-[#E5C65B]"
                                    >
                                        {showPassword ? (
                                            <EyeOff size={18} />
                                        ) : (
                                            <Eye size={18} />
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* REMEMBER ME */}

                            <div className="mt-5">
                                <label className="flex cursor-pointer items-center gap-2.5">
                                    <input
                                        type="checkbox"
                                        checked={formData.remember}
                                        onChange={(e) =>
                                            updateField("remember", e.target.checked)
                                        }
                                        className="h-4 w-4 rounded border-gray-300 accent-[#034361] focus:ring-[#034361] dark:border-white/20 dark:bg-[#0b1929] dark:accent-[#C9A227] dark:focus:ring-[#C9A227]"
                                    />

                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                        Remember me
                                    </span>
                                </label>
                            </div>

                            {/* LOGIN BUTTON */}

                            <button
                                type="submit"
                                disabled={loading || googleLoading}
                                className="mt-7 flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#034361] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#02364e] focus:outline-none focus:ring-2 focus:ring-[#034361]/30 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#C9A227] dark:text-[#071321] dark:hover:bg-[#E5C65B] dark:focus:ring-[#C9A227]/30 dark:focus:ring-offset-[#102033]"
                            >
                                {loading ? (
                                    <>
                                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white dark:border-[#071321]/30 dark:border-t-[#071321]" />
                                        Signing in...
                                    </>
                                ) : (
                                    <>
                                        Sign In
                                        <ArrowRight size={17} />
                                    </>
                                )}
                            </button>

                            {/* DIVIDER */}

                            <div className="my-7 flex items-center gap-4">
                                <div className="h-px flex-1 bg-gray-200 dark:bg-white/10" />
                                <span className="text-xs text-gray-400 dark:text-gray-500">
                                    OR
                                </span>
                                <div className="h-px flex-1 bg-gray-200 dark:bg-white/10" />
                            </div>

                            {/* GOOGLE */}

                            <button
                                type="button"
                                onClick={handleGoogleLogin}
                                disabled={loading || googleLoading}
                                className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-[#034361] transition hover:border-[#034361]/20 hover:bg-[#F8FAFB] disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-[#0b1929] dark:text-gray-100 dark:hover:border-[#C9A227]/50 dark:hover:bg-[#14263a]"
                            >
                                {googleLoading ? (
                                    <>
                                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-[#034361] dark:border-white/20 dark:border-t-[#C9A227]" />
                                        Connecting to Google...
                                    </>
                                ) : (
                                    <>
                                        <GoogleIcon />
                                        Continue with Google
                                    </>
                                )}
                            </button>

                            {/* REGISTER */}

                            <p className="mt-7 text-center text-sm text-gray-500 dark:text-gray-400">
                                Don&apos;t have a TalPlace account?{" "}
                                <Link
                                    href="/register"
                                    className="font-semibold text-[#034361] transition hover:text-[#C9A227] hover:underline dark:text-[#E5C65B] dark:hover:text-[#F0D77D]"
                                >
                                    Create one
                                </Link>
                            </p>
                        </form>

                        {/* SECURITY NOTE */}

                        <div className="mt-8 flex items-start gap-3 rounded-xl bg-[#FBF7E8] p-4 dark:border dark:border-[#C9A227]/20 dark:bg-[#2a281c]">
                            <ShieldCheck
                                size={18}
                                className="mt-0.5 shrink-0 text-[#C9A227]"
                            />

                            <p className="text-xs leading-5 text-gray-600 dark:text-gray-300">
                                Your account security is important to us.
                                Never share your password with anyone.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* FORGOT PASSWORD MODAL */}

            {forgotOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            closeForgotModal();
                        }
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="forgot-title"
                        className="my-auto w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#102033] sm:p-8"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FBF7E8] text-[#C9A227] dark:bg-[#2a281c]">
                                    <Mail size={23} />
                                </div>

                                <h2
                                    id="forgot-title"
                                    className="text-xl font-bold text-[#034361] dark:text-gray-100"
                                >
                                    Forgot your password?
                                </h2>

                                <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
                                    Enter your email address and we&apos;ll send
                                    you a secure reset link.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeForgotModal}
                                aria-label="Close forgot password modal"
                                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:hover:bg-white/10"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form
                            onSubmit={handleForgotPassword}
                            className="mt-6 space-y-4"
                        >
                            <div>
                                <label
                                    htmlFor="forgot-email"
                                    className="text-sm font-semibold text-[#034361] dark:text-gray-100"
                                >
                                    Email address
                                </label>

                                <input
                                    id="forgot-email"
                                    type="email"
                                    required
                                    autoComplete="email"
                                    value={forgotEmail}
                                    onChange={(e) =>
                                        setForgotEmail(e.target.value)
                                    }
                                    placeholder="Enter your account email"
                                    className="mt-2 h-12 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none transition focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0b1929] dark:text-gray-100"
                                />
                            </div>

                            {forgotError && (
                                <p
                                    role="alert"
                                    className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/40 dark:text-red-300"
                                >
                                    {forgotError}
                                </p>
                            )}

                            {forgotMessage && (
                                <p
                                    role="status"
                                    className="rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                                >
                                    {forgotMessage}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={forgotLoading}
                                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#034361] px-4 text-sm font-semibold text-white transition hover:bg-[#02364e] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#C9A227] dark:text-[#071321]"
                            >
                                {forgotLoading
                                    ? "Sending link..."
                                    : "Send Reset Link"}
                                {!forgotLoading && <ArrowRight size={17} />}
                            </button>

                            <button
                                type="button"
                                onClick={closeForgotModal}
                                className="w-full py-2 text-sm font-semibold text-gray-500 hover:text-[#034361] dark:text-gray-400 dark:hover:text-[#E5C65B]"
                            >
                                Back to login
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* RESET PASSWORD MODAL */}

            {resetOpen && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="reset-title"
                        className="my-auto w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#102033] sm:p-8"
                    >
                        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FBF7E8] text-[#C9A227] dark:bg-[#2a281c]">
                            {resetSuccess ? (
                                <CheckCircle2 size={24} />
                            ) : (
                                <KeyRound size={24} />
                            )}
                        </div>

                        <h2
                            id="reset-title"
                            className="text-xl font-bold text-[#034361] dark:text-gray-100"
                        >
                            {resetSuccess
                                ? "Password updated"
                                : "Create a new password"}
                        </h2>

                        <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
                            {resetSuccess
                                ? "Your TalPlace password has been updated."
                                : "Choose a strong password with at least 8 characters."}
                        </p>

                        {resetSuccess ? (
                            <div className="mt-6 space-y-4">
                                <p
                                    role="status"
                                    className="rounded-xl bg-green-50 p-4 text-sm text-green-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                                >
                                    {resetSuccess}
                                </p>

                                <button
                                    type="button"
                                    onClick={closeResetModal}
                                    className="h-12 w-full rounded-xl bg-[#034361] font-semibold text-white transition hover:bg-[#02364e] dark:bg-[#C9A227] dark:text-[#071321]"
                                >
                                    Continue to Login
                                </button>
                            </div>
                        ) : (
                            <form
                                onSubmit={handleResetPassword}
                                className="mt-6 space-y-4"
                            >
                                <div>
                                    <label
                                        htmlFor="new-password"
                                        className="text-sm font-semibold text-[#034361] dark:text-gray-100"
                                    >
                                        New password
                                    </label>

                                    <input
                                        id="new-password"
                                        type="password"
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                        value={newPassword}
                                        onChange={(e) =>
                                            setNewPassword(e.target.value)
                                        }
                                        placeholder="Enter new password"
                                        className="mt-2 h-12 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none transition focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1929] dark:text-gray-100"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="confirm-new-password"
                                        className="text-sm font-semibold text-[#034361] dark:text-gray-100"
                                    >
                                        Confirm new password
                                    </label>

                                    <input
                                        id="confirm-new-password"
                                        type="password"
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                        value={confirmPassword}
                                        onChange={(e) =>
                                            setConfirmPassword(e.target.value)
                                        }
                                        placeholder="Confirm new password"
                                        className="mt-2 h-12 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none transition focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1929] dark:text-gray-100"
                                    />
                                </div>

                                {resetError && (
                                    <p
                                        role="alert"
                                        className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/40 dark:text-red-300"
                                    >
                                        {resetError}
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    disabled={resetLoading || !resetToken}
                                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#034361] px-4 text-sm font-semibold text-white transition hover:bg-[#02364e] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#C9A227] dark:text-[#071321]"
                                >
                                    {resetLoading
                                        ? "Resetting password..."
                                        : "Reset Password"}
                                    {!resetLoading && (
                                        <ArrowRight size={17} />
                                    )}
                                </button>

                                {!resetToken && (
                                    <p className="text-xs text-red-500">
                                        No reset token was found. Please use
                                        the link from your password reset email.
                                    </p>
                                )}
                            </form>
                        )}
                    </div>
                </div>
            )}

            {/* FOOTER */}

            <footer className="pb-8 text-center">
                <p className="text-xs text-gray-400 dark:text-gray-500">
                    Â© {new Date().getFullYear()} TalPlace. All rights reserved.
                </p>
            </footer>
        </main>
    );
}

function LoginBenefit({ text }) {
    return (
        <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10">
                <CheckCircle2 size={16} className="text-[#C9A227]" />
            </div>
            <span className="text-sm text-blue-100">{text}</span>
        </div>
    );
}

function GoogleIcon() {
    return (
        <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            aria-hidden="true"
        >
            <path
                fill="#4285F4"
                d="M21.35 12.27c0-.71-.06-1.4-.18-2.05H12v3.88h5.23a4.47 4.47 0 0 1-1.94 2.93v2.43h3.14c1.84-1.69 2.92-4.18 2.92-7.19Z"
            />
            <path
                fill="#34A853"
                d="M12 21.7c2.63 0 4.84-.87 6.45-2.34l-3.14-2.43c-.87.58-1.98.92-3.31.92-2.54 0-4.69-1.72-5.46-4.03H3.3v2.51A9.74 9.74 0 0 0 12 21.7Z"
            />
            <path
                fill="#FBBC05"
                d="M6.54 13.82A5.86 5.86 0 0 1 6.23 12c0-.63.11-1.24.31-1.82V7.67H3.3A9.74 9.74 0 0 0 2.27 12c0 1.57.38 3.05 1.03 4.33l3.24-2.51Z"
            />
            <path
                fill="#EA4335"
                d="M12 6.15c1.43 0 2.71.49 3.72 1.45l2.79-2.79C16.84 3.27 14.63 2.3 12 2.3a9.74 9.74 0 0 0-8.7 5.37l3.24 2.51c.77-2.31 2.92-4.03 5.46-4.03Z"
            />
        </svg>
    );
}

