
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Building2,
  AlertCircle,
  LoaderCircle,
  X,
  CheckCircle2,
} from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-[#034361] focus:ring-4 focus:ring-[#034361]/10 dark:border-slate-700 dark:bg-[#102033] dark:text-white";

function Feedback({ error, message }) {
  if (error) {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
      >
        <AlertCircle size={19} className="mt-0.5 shrink-0" />
        <p>{error}</p>
      </div>
    );
  }

  if (message) {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
      >
        <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
        <p>{message}</p>
      </div>
    );
  }

  return null;
}

function AdminRecoveryModal({
  mode,
  onClose,
  initialEmail,
  token,
  onResetSuccess,
}) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [completed, setCompleted] = useState(false);

  const isReset = mode === "reset";

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape" && !loading) onClose();
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [loading, onClose]);

  async function handleForgotSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/admin/forgot-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to process your request.");
      }

      setMessage(
        data.message ||
          "If an eligible administrator account exists for that email, a reset link will be sent."
      );
    } catch (err) {
      setError(
        err.message || "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResetSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!token) {
      setError("The reset link is missing its token. Request a new link.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const strongPassword =
      /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{10,}$/;

    if (!strongPassword.test(password)) {
      setError(
        "Use at least 10 characters, including an uppercase letter, a number, and a special character. Spaces are not allowed."
      );
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/admin/reset-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            password,
            confirmPassword,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to reset your password.");
      }

      setCompleted(true);
      setMessage("Your password has been reset successfully. You can now sign in.");
      setPassword("");
      setConfirmPassword("");
      onResetSuccess();
    } catch (err) {
      setError(
        err.message || "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/65 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="recovery-title"
        className="relative my-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#102033] sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <X size={20} />
        </button>

        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#034361]/10 text-[#034361] dark:bg-[#c9a227]/10 dark:text-[#d8b442]">
          {isReset ? (
            <LockKeyhole size={24} />
          ) : (
            <Mail size={24} />
          )}
        </div>

        <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#a88416]">
          Admin portal
        </p>

        <h2
          id="recovery-title"
          className="pr-6 text-2xl font-bold text-slate-900 dark:text-white"
        >
          {isReset
            ? completed
              ? "Password updated"
              : "Create a new password"
            : "Forgot your password?"}
        </h2>

        <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
          {isReset
            ? "Choose a strong password to secure your administrator account."
            : "Enter your administrator email. If an eligible account exists, we will send you a secure reset link."}
        </p>

        {isReset && completed ? (
          <div className="mt-6 space-y-5">
            <Feedback message={message} />

            <button
              type="button"
              onClick={onClose}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#02354d] dark:bg-[#c9a227] dark:text-[#0b1728]"
            >
              Return to sign in <ArrowRight size={17} />
            </button>
          </div>
        ) : (
          <form
            onSubmit={isReset ? handleResetSubmit : handleForgotSubmit}
            className="mt-6 space-y-5"
          >
            {!isReset && (
              <div>
                <label
                  htmlFor="recovery-email"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Email address
                </label>

                <input
                  id="recovery-email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@example.com"
                  className={inputClass}
                />
              </div>
            )}

            {isReset && (
              <>
                <div>
                  <label
                    htmlFor="new-admin-password"
                    className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                  >
                    New password
                  </label>

                  <div className="relative">
                    <input
                      id="new-admin-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className={`${inputClass} pr-12`}
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="confirm-admin-password"
                    className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Confirm new password
                  </label>

                  <input
                    id="confirm-admin-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    className={inputClass}
                  />
                </div>

                <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                  At least 10 characters, one uppercase letter, one number,
                  and one special character. No spaces.
                </p>
              </>
            )}

            <Feedback error={error} message={message} />

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#02354d] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#c9a227] dark:text-[#0b1728]"
            >
              {loading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  {isReset ? "Updating password..." : "Sending reset link..."}
                </>
              ) : (
                <>
                  {isReset ? "Reset password" : "Send reset link"}
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        )}

        {!completed && (
          <button
            type="button"
            onClick={onClose}
            className="mt-5 flex w-full items-center justify-center gap-2 text-sm font-semibold text-[#034361] hover:underline dark:text-[#d8b442]"
          >
            <ArrowLeft size={16} />
            Back to admin login
          </button>
        )}
      </section>
    </div>
  );
}


export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading admin login...
        </div>
      }
    >
      <AdminLoginPageContent />
    </Suspense>
  );
}
function AdminLoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialResetToken = searchParams.get("token") || "";

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState(() => initialResetToken ? "reset" : null);
  const [resetToken, setResetToken] = useState(initialResetToken);


  useEffect(() => {
    if (modal) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
  }, [modal]);

  function closeModal() {
    setModal(null);
    setError("");
    setResetToken("");

    // Remove the token from the address bar after closing.
    if (searchParams.has("token")) {
      router.replace("/admin/login", { scroll: false });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email address and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          remember: rememberMe,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        setError(
          data.message || "Unable to sign in. Please check your credentials."
        );
        return;
      }

      window.location.href = "/admin";
    } catch (err) {
      console.error("Admin login error:", err);
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <main className="min-h-screen bg-[#f5f7fb] text-slate-900 transition-colors duration-300 dark:bg-[#0b1728] dark:text-slate-100">
        <div className="grid min-h-screen lg:grid-cols-2">
          {/* Left branding panel */}
          <section className="relative hidden overflow-hidden bg-[#0b1728] px-12 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
            <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-[#034361]/40 blur-3xl" />

            <Link href="/" className="relative z-10 flex w-fit items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#c9a227] text-[#0b1728] shadow-lg shadow-black/10">
                <Building2 size={25} strokeWidth={2.2} />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">TalPlace</h1>
                <p className="text-xs tracking-[0.2em] text-slate-400">REAL ESTATE</p>
              </div>
            </Link>

            <div className="relative z-10 max-w-xl py-12">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300">
                <ShieldCheck size={17} className="text-[#d8b442]" />
                Secure administration portal
              </div>

              <h2 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
                Manage your
                <span className="block text-[#d8b442]">properties.</span>
                Grow your business.
              </h2>

              <p className="mt-6 max-w-md text-base leading-7 text-slate-400">
                Access your administrative workspace to manage properties,
                monitor reports, support users, and keep your real estate
                operations running smoothly.
              </p>

              <div className="mt-10 grid max-w-md grid-cols-2 gap-4">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                  <ShieldCheck size={23} className="mb-4 text-[#d8b442]" />
                  <p className="font-semibold">Secure access</p>
                  <p className="mt-1 text-sm text-slate-400">Protected admin workspace</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                  <Building2 size={23} className="mb-4 text-[#d8b442]" />
                  <p className="font-semibold">One workspace</p>
                  <p className="mt-1 text-sm text-slate-400">Your operations in one place</p>
                </div>
              </div>
            </div>

            <p className="relative z-10 text-sm text-slate-500">
              Â© {new Date().getFullYear()} TalPlace. All rights reserved.
            </p>
          </section>

          {/* Login section */}
          <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10 lg:px-12">
            <div className="w-full max-w-md">
              <Link href="/" className="mb-10 flex w-fit items-center gap-3 lg:hidden">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#c9a227] text-[#0b1728]">
                  <Building2 size={23} />
                </div>
                <div>
                  <p className="text-lg font-bold">TalPlace</p>
                  <p className="text-[10px] tracking-[0.2em] text-slate-500 dark:text-slate-400">
                    ADMINISTRATION
                  </p>
                </div>
              </Link>

              <div className="mb-8">
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#034361] shadow-sm dark:border-slate-700 dark:bg-[#102033] dark:text-[#d8b442]">
                  <LockKeyhole size={27} />
                </div>
                <p className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-[#034361] dark:text-[#d8b442]">
                  Admin portal
                </p>
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  Welcome back
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Sign in with your administrator credentials to access your dashboard.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <Feedback error={error} />

                <div>
                  <label htmlFor="admin-email" className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="admin-email"
                      type="email"
                      name="email"
                      autoComplete="username"
                      placeholder="admin@example.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className={`${inputClass} pl-12`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label htmlFor="admin-password" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setModal("forgot");
                      }}
                      className="text-xs font-semibold text-[#034361] transition hover:text-[#c9a227] dark:text-[#d8b442] dark:hover:text-yellow-300"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <div className="relative">
                    <LockKeyhole size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className={`${inputClass} pl-12 pr-12`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700 dark:hover:text-white"
                    >
                      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>

                <label className="flex w-fit cursor-pointer items-center gap-3 py-1 text-sm text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-[#034361] dark:border-slate-600"
                  />
                  Remember me
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="group flex w-full items-center justify-center gap-3 rounded-xl bg-[#034361] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#034361]/15 transition hover:bg-[#02354d] focus:outline-none focus:ring-4 focus:ring-[#034361]/20 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-[#c9a227] dark:text-[#0b1728] dark:shadow-none dark:hover:bg-[#dfb638]"
                >
                  {loading ? (
                    <>
                      <LoaderCircle size={19} className="animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign in to dashboard
                      <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </form>

              <div className="my-7 flex items-center gap-4">
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                <span className="text-xs text-slate-400">AUTHORIZED PERSONNEL ONLY</span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              </div>

              <div className="flex items-start justify-center gap-2 text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#034361] dark:text-[#d8b442]" />
                <p>
                  This portal is intended for authorized administrators.
                  Unauthorized access is prohibited.
                </p>
              </div>

              <p className="mt-8 text-center text-xs text-slate-400 lg:hidden">
                Â© {new Date().getFullYear()} TalPlace. All rights reserved.
              </p>
            </div>
          </section>
        </div>
      </main>

      {modal && (
        <AdminRecoveryModal
          mode={modal}
          onClose={closeModal}
          initialEmail={email}
          token={resetToken}
          onResetSuccess={() => {
            // The reset modal stays open to show the success state.
          }}
        />
      )}
    </>
  );
}
