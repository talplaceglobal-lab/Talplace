
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import {
    Eye,
    EyeOff,
    CheckCircle2,
    ShieldCheck,
    User,
    Mail,
    Phone,
    ArrowRight,
    ArrowLeft,
    Search,
    Home,
} from "lucide-react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const router = useRouter();
    const [accountType, setAccountType] = useState("buyer");

    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [formData, setFormData] = useState({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
        agree: false,
    });

    /* =========================================================
       HANDLE FORM CHANGES
    ========================================================= */

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));

        setError("");
        setSuccess("");
    };
/* =========================================================
       NORMAL REGISTRATION
    ========================================================= */

   
const handleSubmit = async (e) => {
  e.preventDefault();

  setError("");
  setSuccess("");

  if (
    !formData.fullName.trim() ||
    !formData.email.trim() ||
    !formData.password ||
    !formData.confirmPassword
  ) {
    setError("Please fill in all required fields.");
    return;
  }

  if (formData.password.length < 8) {
    setError("Password must be at least 8 characters.");
    return;
  }

  if (formData.password !== formData.confirmPassword) {
    setError("Passwords do not match.");
    return;
  }

  if (!formData.agree) {
    setError("Please agree to the Terms of Service and Privacy Policy.");
    return;
  }

  setLoading(true);

  try {
    const response = await fetch(
      "http://localhost:5000/api/auth/register",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: formData.fullName.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          password: formData.password,
          accountType,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Registration failed.");
    }

    setSuccess(getSuccessMessage(accountType));

    // Give the success message a moment to appear before redirecting.
    window.setTimeout(() => {
      router.push("/login?registered=1");
    }, 1200);
  } catch (error) {
    setError(
      error.message ||
        "Something went wrong while creating your account."
    );
  } finally {
    setLoading(false);
  }
};


    /* =========================================================
       GOOGLE REGISTRATION / LOGIN
    ========================================================= */

   
const handleGoogleRegister = () => {
  if (googleLoading) return;

  setError("");
  setSuccess("");
  setGoogleLoading(true);

  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";



  window.location.href =
    `${apiUrl}/api/auth/google?accountType=${encodeURIComponent(accountType)}`;
};


    return (
        <main className="min-h-screen w-full bg-[#F8FAFB] text-gray-900 transition-colors duration-300 dark:bg-[#071321] dark:text-gray-100">

           

            {/* MAIN */}

            <section className="px-3 py-8 sm:px-5 sm:py-12 lg:px-7 lg:py-14 xl:px-10">

                {/* BACK TO HOME */}

                <div className="mx-auto pt-12 flex items-center justify-between mb-6 max-w-[1400px]">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#034361] transition hover:text-[#C9A227] dark:text-gray-300 dark:hover:text-[#E5C65B]"
                    >
                        <ArrowLeft size={17} />
                        Back to Home
                    </Link>

                     <div className="flex items-center gap-3">
                        <span className="hidden text-sm text-gray-50 sm:block">
                            Already have an account?
                        </span>

                        <Link
                            href="/login"
                            className="rounded-xl border border-[#484949] px-4 py-2.5 text-sm font-semibold text-[#0c0c0c] transition hover:bg-[#034361] hover:text-white dark:border-[#C9A227]/60 dark:text-[#E5C65B] dark:hover:bg-[#C9A227] dark:hover:text-[#071321]"
                        >
                            Sign In
                        </Link>
                    </div>
                </div>

                <div className="mx-auto max-w-[1400px]">

                    {/* PAGE INTRO */}

                    <div className="mb-8 max-w-3xl">
                        <span className="inline-flex items-center gap-2 rounded-full bg-[#EFF8F3] px-4 py-2 text-sm font-bold uppercase tracking-wider text-[#034361] dark:bg-[#153128] dark:text-[#9DE2C0]">
                            <ShieldCheck size={15} />
                            Join TalPlace
                        </span>

                        <h1 className="mt-5 text-3xl font-black tracking-tight text-[#172344] dark:text-gray-100 sm:text-4xl lg:text-5xl">
                            Create your TalPlace account
                        </h1>

                        <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-500 dark:text-gray-400 sm:text-base">
                            Create a free account to discover properties, save your favourites and connect with verified agents on TalPlace.
                        </p>
                    </div>


                    {/* REGISTRATION CARD */}

                    <div className="grid overflow-hidden rounded-[28px] border border-transparent bg-white shadow-xl transition-colors duration-300 dark:border-white/10 dark:bg-[#102033] lg:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)]">

                        {/* LEFT INFORMATION PANEL */}

                        <div className="hidden bg-[#034361] p-10 dark:bg-[#0a2638] lg:flex lg:flex-col lg:justify-between xl:p-14">
                            <div>
                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#C9A227] text-white">
                                    <Search size={27} />
                                </div>

                                <h2 className="mt-8 max-w-md text-4xl font-black leading-tight text-white xl:text-5xl">
                                    {getAccountTitle(accountType)}
                                </h2>

                                <p className="mt-5 max-w-md text-sm leading-7 text-blue-100">
                                    {getAccountDescription(accountType)}
                                </p>
                            </div>

                            <div className="mt-12 space-y-5">
                                {getBenefits(accountType).map(
                                    (benefit) => (
                                        <RegisterBenefit
                                            key={benefit}
                                            text={benefit}
                                        />
                                    )
                                )}
                            </div>

                            <div className="mt-12 border-t border-white/10 pt-6">
                                <p className="text-sm leading-6 text-blue-200">
                                    Your TalPlace account gives you one
                                    secure place to manage your property
                                    activities.
                                </p>
                            </div>
                        </div>

                        {/* FORM PANEL */}

                        <div className="p-6 sm:p-10 lg:p-12 xl:p-14">

                          

                            {/* ACCOUNT TYPE SELECTION */}

                            <div className="mb-7">
                                <h2 className="text-sm font-bold text-[#034361] dark:text-gray-100">
                                    How will you use TalPlace?
                                </h2>
                                <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                                    Choose the account that best describes you. You can complete your owner profile later.
                                </p>

                                <div className="mt-4 grid grid-cols-2 gap-3">
                                    <AccountTypeCard
                                        selected={accountType === "buyer"}
                                        onClick={() => setAccountType("buyer")}
                                        icon={Search}
                                        title="Property Seeker"
                                        description="Find properties, save favourites and connect with agents."
                                        features={[
                                            "Browse available properties",
                                            "Save your favourites",
                                            "Contact agents",
                                        ]}
                                    />

                                    <AccountTypeCard
                                        selected={accountType === "property_owner"}
                                        onClick={() => setAccountType("property_owner")}
                                        icon={Home}
                                        title="Property Owner"
                                        description="Create an account and manage properties you own or are authorised to advertise."
                                        features={[
                                            "Submit property listings",
                                            "Manage your properties",
                                            "Complete verification later",
                                        ]}
                                    />
                                </div>
                            </div>

                            {/* FORM TITLE */}

                            <div>
                                <div className="flex items-center gap-2 text-sm font-bold text-[#034361] dark:text-[#E5C65B]">
                                    {getAccountIcon(accountType)}
                                    <span>
                                        {getShortAccountTitle(accountType)}
                                    </span>
                                </div>

                                <h2 className="mt-3 text-2xl font-black text-[#034361] dark:text-gray-100 sm:text-3xl">
                                    Create your account
                                </h2>

                                <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
                                    Enter your details below to get started.
                                </p>
                            </div>

                            {/* ERROR MESSAGE */}

                            {error && (
                                <div
                                    role="alert"
                                    className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-600 dark:border-red-400/20 dark:bg-red-950/40 dark:text-red-300"
                                >
                                    {error}
                                </div>
                            )}

                            {/* SUCCESS MESSAGE */}

                            {success && (
                                <div
                                    role="status"
                                    className="mt-6 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-4 text-sm leading-6 text-green-700 dark:border-emerald-400/20 dark:bg-emerald-950/30 dark:text-emerald-300"
                                >
                                    <CheckCircle2
                                        size={19}
                                        className="mt-0.5 shrink-0"
                                    />

                                    <div>
                                        <p className="font-bold">
                                            Account created successfully
                                        </p>

                                        <p className="mt-1">{success}</p>
                                    </div>
                                </div>
                            )}

                            {/* REGISTRATION FORM */}

                            <form onSubmit={handleSubmit} className="mt-8">

                                {/* FULL NAME */}

                                <div>
                                    <label
                                        htmlFor="fullName"
                                        className="text-sm font-semibold text-[#034361] dark:text-gray-100"
                                    >
                                        Full name
                                    </label>

                                    <div className="relative mt-2">
                                        <User
                                            size={18}
                                            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
                                        />

                                        <input
                                            id="fullName"
                                            name="fullName"
                                            type="text"
                                            required
                                            value={formData.fullName}
                                            onChange={handleChange}
                                            placeholder="Enter your full name"
                                            autoComplete="name"
                                            className={inputClass}
                                        />
                                    </div>
                                </div>

                                {/* EMAIL AND PHONE */}

                                <div className="mt-5 grid gap-5 sm:grid-cols-2">

                                    <div>
                                        <label
                                            htmlFor="email"
                                            className={labelClass}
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
                                                value={formData.email}
                                                onChange={handleChange}
                                                placeholder="you@example.com"
                                                autoComplete="email"
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="phone"
                                            className={labelClass}
                                        >
                                            Phone number
                                        </label>

                                        <div className="relative mt-2">
                                            <Phone
                                                size={18}
                                                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
                                            />

                                            <input
                                                id="phone"
                                                name="phone"
                                                type="tel"
                                                value={formData.phone}
                                                onChange={handleChange}
                                                placeholder="+234 800 000 0000"
                                                autoComplete="tel"
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>
                                </div>


                                {/* PASSWORD */}

                                <div className="mt-5">
                                    <label
                                        htmlFor="password"
                                        className={labelClass}
                                    >
                                        Password
                                    </label>

                                    <div className="relative mt-2">
                                        <LockIcon />

                                        <input
                                            id="password"
                                            name="password"
                                            type={showPassword ? "text" : "password"}
                                            required
                                            value={formData.password}
                                            onChange={handleChange}
                                            placeholder="At least 8 characters"
                                            autoComplete="new-password"
                                            className={`${inputClass} pr-12`}
                                        />

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowPassword(!showPassword)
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

                                {/* CONFIRM PASSWORD */}

                                <div className="mt-5">
                                    <label
                                        htmlFor="confirmPassword"
                                        className={labelClass}
                                    >
                                        Confirm password
                                    </label>

                                    <div className="relative mt-2">
                                        <input
                                            id="confirmPassword"
                                            name="confirmPassword"
                                            type={
                                                showConfirmPassword
                                                    ? "text"
                                                    : "password"
                                            }
                                            required
                                            value={formData.confirmPassword}
                                            onChange={handleChange}
                                            placeholder="Re-enter your password"
                                            autoComplete="new-password"
                                            className={`${inputClass} px-4 pr-12`}
                                        />

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowConfirmPassword(
                                                    !showConfirmPassword
                                                )
                                            }
                                            aria-label={
                                                showConfirmPassword
                                                    ? "Hide confirm password"
                                                    : "Show confirm password"
                                            }
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#034361] dark:text-gray-500 dark:hover:text-[#E5C65B]"
                                        >
                                            {showConfirmPassword ? (
                                                <EyeOff size={18} />
                                            ) : (
                                                <Eye size={18} />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* TERMS AND PRIVACY */}

                                <label className="mt-5 flex cursor-pointer items-start gap-3">
                                    <input
                                        type="checkbox"
                                        name="agree"
                                        checked={formData.agree}
                                        onChange={handleChange}
                                        className="mt-1 h-4 w-4 rounded border-gray-300 accent-[#034361] focus:ring-[#034361] dark:border-white/20 dark:bg-[#0b1929] dark:accent-[#C9A227] dark:focus:ring-[#C9A227]"
                                    />

                                    <span className="text-sm leading-6 text-gray-500 dark:text-gray-400">
                                        I agree to the{" "}
                                        <Link
                                            href="/terms"
                                            className="font-semibold text-[#034361] hover:text-[#C9A227] hover:underline dark:text-[#E5C65B] dark:hover:text-[#F0D77D]"
                                        >
                                            Terms of Service
                                        </Link>{" "}
                                        and{" "}
                                        <Link
                                            href="/privacy"
                                            className="font-semibold text-[#034361] hover:text-[#C9A227] hover:underline dark:text-[#E5C65B] dark:hover:text-[#F0D77D]"
                                        >
                                            Privacy Policy
                                        </Link>.
                                    </span>
                                </label>

                                {/* SUBMIT */}

                                <button
                                    type="submit"
                                    disabled={loading || googleLoading}
                                    className="mt-7 flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#034361] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#02364e] focus:outline-none focus:ring-2 focus:ring-[#034361]/30 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#C9A227] dark:text-[#071321] dark:hover:bg-[#E5C65B] dark:focus:ring-[#C9A227]/30 dark:focus:ring-offset-[#102033]"
                                >
                                    {loading ? (
                                        <>
                                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white dark:border-[#071321]/30 dark:border-t-[#071321]" />
                                            Creating account...
                                        </>
                                    ) : (
                                        <>
                                            Create Account
                                            <ArrowRight size={17} />
                                        </>
                                    )}
                                </button>
                            </form>

                            {/* GOOGLE DIVIDER */}

                            <div className="my-7 flex items-center gap-4">
                                <div className="h-px flex-1 bg-gray-200 dark:bg-white/10" />

                                <span className="text-sm font-medium text-gray-400 dark:text-gray-500">
                                    OR
                                </span>

                                <div className="h-px flex-1 bg-gray-200 dark:bg-white/10" />
                            </div>

                            {/* GOOGLE REGISTRATION */}

                            <button
                                type="button"
                                onClick={handleGoogleRegister}
                                disabled={googleLoading || loading}
                                className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white px-6 text-sm font-semibold text-[#034361] transition hover:border-[#034361]/20 hover:bg-[#F8FAFB] disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-[#0b1929] dark:text-gray-100 dark:hover:border-[#C9A227]/50 dark:hover:bg-[#14263a]"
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

                            <p className="mt-3 text-center text-sm leading-5 text-gray-400 dark:text-gray-500">
                                Use your Google account to create or access
                                your TalPlace account.
                            </p>

                            {/* LOGIN LINK */}

                            <p className="mt-7 text-center text-sm text-gray-500 dark:text-gray-400">
                                Already have a TalPlace account?{" "}
                                <Link
                                    href="/login"
                                    className="font-semibold text-[#034361] hover:text-[#C9A227] hover:underline dark:text-[#E5C65B] dark:hover:text-[#F0D77D]"
                                >
                                    Sign in
                                </Link>
                            </p>

                            {/* SECURITY NOTE */}

                            <div className="mt-8 flex items-start gap-3 rounded-xl bg-[#FBF7E8] p-4 dark:border dark:border-[#C9A227]/20 dark:bg-[#2a281c]">
                                <ShieldCheck
                                    size={18}
                                    className="mt-0.5 shrink-0 text-[#C9A227]"
                                />

                                <p className="text-sm leading-6 text-gray-600 dark:text-gray-300">
                                    Your information is securely handled by
                                    TalPlace. We take your privacy and account
                                    security seriously.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* FOOTER */}

            <footer className="pb-8 text-center">
                <p className="text-sm text-gray-400 dark:text-gray-500">
                    Â© {new Date().getFullYear()} TalPlace. All rights
                    reserved.
                </p>
            </footer>
        </main>
    );
}

/* =========================================================
   SHARED INPUT STYLES
========================================================= */

const labelClass =
    "text-sm font-semibold text-[#034361] dark:text-gray-100";

const inputClass =
    "h-[52px] w-full rounded-xl border border-gray-200 bg-white pl-11 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0b1929] dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#C9A227] dark:focus:ring-[#C9A227]/10";

/* =========================================================
   ACCOUNT TYPE CARD
========================================================= */

function AccountTypeCard({
    selected,
    onClick,
    icon: Icon,
    title,
    description,
    features,
    recommended = false,
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selected}
            className={`relative w-full min-w-0 rounded-2xl border p-3 text-left transition duration-200 focus:outline-none focus:ring-2 focus:ring-[#034361]/20 dark:focus:ring-[#C9A227]/20 sm:rounded-[22px] sm:p-5 ${
                selected
                    ? "border-[#034361] bg-[#EFF8F3] shadow-md ring-2 ring-[#034361]/10 dark:border-[#C9A227] dark:bg-[#172b35] dark:ring-[#C9A227]/10"
                    : "border-gray-200 bg-white hover:border-[#034361]/30 hover:shadow-md dark:border-white/10 dark:bg-[#0b1929] dark:hover:border-[#C9A227]/50 dark:hover:bg-[#14263a] sm:hover:-translate-y-0.5"
            }`}
        >
            {/* RECOMMENDED BADGE */}
            {recommended && (
                <span className="absolute right-2 top-2 max-w-[calc(100%-16px)] rounded-full bg-[#C9A227] px-2 py-1 text-[8px] font-black uppercase tracking-wide text-[#172344] sm:right-4 sm:top-4 sm:px-3 sm:text-xs sm:tracking-wider">
                    Recommended
                </span>
            )}

            {/* ICON */}
            <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl sm:h-12 sm:w-12 sm:rounded-2xl ${
                    selected
                        ? "bg-[#034361] text-white dark:bg-[#C9A227] dark:text-[#071321]"
                        : "bg-[#EFF8F3] text-[#034361] dark:bg-[#193044] dark:text-[#E5C65B]"
                }`}
            >
                <Icon size={19} className="sm:hidden" />
                <Icon size={23} className="hidden sm:block" />
            </div>

            {/* TITLE */}
            <h3
                className={`mt-3 text-sm font-black leading-snug text-[#172344] dark:text-gray-100 sm:mt-5 sm:text-lg ${
                    recommended
                        ? "pr-2 pt-6 sm:pr-20 sm:pt-0"
                        : ""
                }`}
            >
                {title}
            </h3>

            {/* DESCRIPTION */}
            <p className="mt-1.5 text-xs leading-5 text-gray-500 dark:text-gray-400 sm:mt-2 sm:min-h-[48px] sm:text-sm sm:leading-6">
                {description}
            </p>

            {/* FEATURES */}
            <div className="mt-3 space-y-2 sm:mt-5 sm:space-y-2.5">
                {features.map((feature) => (
                    <div
                        key={feature}
                        className="flex min-w-0 items-start gap-1.5 sm:gap-2.5"
                    >
                        <CheckCircle2
                            size={14}
                            className={`mt-0.5 shrink-0 sm:h-4 sm:w-4 ${
                                selected
                                    ? "text-[#034361] dark:text-[#E5C65B]"
                                    : "text-gray-300 dark:text-gray-600"
                            }`}
                        />

                        <span className="min-w-0 break-words text-xs font-medium leading-5 text-gray-600 dark:text-gray-300 sm:text-sm">
                            {feature}
                        </span>
                    </div>
                ))}
            </div>

            {/* SELECTED INDICATOR */}
            <div className="mt-3 flex items-center gap-1.5 sm:mt-5 sm:gap-2">
                <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border sm:h-5 sm:w-5 ${
                        selected
                            ? "border-[#034361] bg-[#034361] dark:border-[#C9A227] dark:bg-[#C9A227]"
                            : "border-gray-300 bg-white dark:border-gray-600 dark:bg-[#0b1929]"
                    }`}
                >
                    {selected && (
                        <span className="h-1.5 w-1.5 rounded-full bg-white dark:bg-[#071321] sm:h-2 sm:w-2" />
                    )}
                </span>

                <span
                    className={`text-xs font-bold sm:text-sm ${
                        selected
                            ? "text-[#034361] dark:text-[#E5C65B]"
                            : "text-gray-400 dark:text-gray-500"
                    }`}
                >
                    {selected ? "Selected" : "Select this option"}
                </span>
            </div>
        </button>
    );
}

/* =========================================================
   REGISTER BENEFIT
========================================================= */

function RegisterBenefit({ text }) {
    return (
        <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10">
                <CheckCircle2
                    size={16}
                    className="text-[#C9A227]"
                />
            </div>

            <span className="text-sm text-blue-100">{text}</span>
        </div>
    );
}

/* =========================================================
   LOCK ICON
========================================================= */

function LockIcon() {
    return (
        <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2">
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="text-gray-400 dark:text-gray-500"
                aria-hidden="true"
            >
                <rect
                    x="3"
                    y="11"
                    width="18"
                    height="10"
                    rx="2"
                />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
        </div>
    );
}

/* =========================================================
   GOOGLE ICON
========================================================= */

function GoogleIcon() {
    return (
        <svg
            width="19"
            height="19"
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

/* =========================================================
   ACCOUNT HELPERS
========================================================= */

function getAccountTitle(accountType) {
    return accountType === "property_owner"
        ? "Manage your properties with TalPlace."
        : "Start your property journey with TalPlace.";
}

function getShortAccountTitle(accountType) {
    return accountType === "property_owner" ? "Property Owner" : "Property Seeker";
}

function getAccountDescription(accountType) {
    return accountType === "property_owner"
        ? "Create your owner account, submit properties and manage your listings. You can complete your profile and ownership verification when needed."
        : "Discover properties, save your favourites, contact agents and manage your property search from one secure account.";
}

function getBenefits(accountType) {
    return accountType === "property_owner"
        ? [
            "Submit properties for listing",
            "Manage your property listings",
            "Complete your owner profile later",
            "Request verification when ready",
        ]
        : [
            "Browse available properties",
            "Save properties you love",
            "Connect directly with agents",
            "Manage your property enquiries",
        ];
}

function getAccountIcon(accountType) {
    return accountType === "property_owner"
        ? <Home size={17} />
        : <Search size={17} />;
}

function getSuccessMessage(accountType) {
    return accountType === "property_owner"
        ? "Your property owner account has been created. You can log in and complete your owner profile when you're ready."
        : "Your TalPlace account has been created. You can now start discovering properties.";
}



