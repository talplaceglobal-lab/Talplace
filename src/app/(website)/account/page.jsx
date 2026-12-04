
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    UserRound,
    Palette,
    Bell,
    ShieldCheck,
    ArrowLeft,
    Moon,
    Sun,
    Monitor,
    Check,
    Save,
    LogOut,
    ChevronRight,
    Camera,
    ImagePlus,
    LoaderCircle,
    AlertCircle,
    Menu,
    X,
} from "lucide-react";
import { useTheme } from "@/app/ThemeProvider";
import AppLoadingScreen from "@/component/layout/AppLoadingScreen";
import AccountSidebar from "@/component/account/AccountSidebar";

import CompanyRegistrationPanel from "@/component/account/CompanyRegistrationPanel";
import MyListingsDashboard from "@/component/account/myListings/MyListingsDashboard";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

const sections = [
    { id: "profile", label: "My profile", icon: UserRound },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: ShieldCheck },
];

const themeOptions = [
    {
        id: "light",
        title: "Light mode",
        description: "A bright, clean appearance.",
        icon: Sun,
    },
    {
        id: "dark",
        title: "Dark mode",
        description: "A darker appearance for low-light environments.",
        icon: Moon,
    },
    {
        id: "system",
        title: "Use system settings",
        description: "Follow your device's appearance preference.",
        icon: Monitor,
    },
];

const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-1.5 py-3 text-sm text-slate-900 outline-none transition focus:border-[#c9a227] focus:ring-2 focus:ring-[#c9a227]/20 dark:border-slate-600 dark:bg-[#0b1220] dark:text-white";

function getInitials(name = "") {
    return name.trim().charAt(0).toUpperCase() || "?";
}

async function readResponse(response) {
    const responseText = await response.text();

    let data = {};

    try {
        data = responseText ? JSON.parse(responseText) : {};
    } catch {
        console.error("API returned a non-JSON response:", {
            url: response.url,
            status: response.status,
            response: responseText.slice(0, 500),
        });

        throw new Error("The server returned an invalid response.");
    }

    console.log("API response details:", {
        url: response.url,
        status: response.status,
        ok: response.ok,
        success: data.success,
        message: data.message,
        error: data.error,
    });

    if (!response.ok || data.success === false) {
        throw new Error(
            data.message ||
            data.error ||
            `Request failed with status ${response.status}`
        );
    }

    return data;
}


function SettingToggle({
    label,
    description,
    enabled,
    onChange,
}) {
    return (
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 py-5 last:border-b-0 dark:border-slate-700">
            <div>
                <p className="font-semibold text-[#01163f] dark:text-slate-100">
                    {label}
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {description}
                </p>
            </div>

            <button
                type="button"
                role="switch"
                aria-checked={enabled}
                aria-label={label}
                onClick={() => onChange(!enabled)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${enabled
                    ? "bg-[#c9a227]"
                    : "bg-slate-300 dark:bg-slate-600"
                    }`}
            >
                <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${enabled ? "left-6" : "left-1"
                        }`}
                />
            </button>
        </div>
    );
}

export default function AccountPage() {
    const router = useRouter();
    const { theme, setTheme, mounted } = useTheme();

    const [activeSection, setActiveSection] = useState("profile");
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const handleSectionChange = (section) => {
        setActiveSection(section);
        setIsSidebarOpen(false);
    };

    const [userId, setUserId] = useState("");
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [accountType, setAccountType] = useState("buyer");
    const [profileImage, setProfileImage] = useState("");

    const [loadingProfile, setLoadingProfile] = useState(true);
    const [savingProfile, setSavingProfile] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [userRole, setUserRole] = useState("");

    const [saved, setSaved] = useState(false);
    const [pageError, setPageError] = useState("");
    const [pageMessage, setPageMessage] = useState("");

    const [notificationSettings, setNotificationSettings] = useState({
        messages: true,
        enquiries: true,
        savedProperties: true,
        accountActivity: true,
    });

    const displayName = fullName || email || "My account";

    const notifyNavbar = useCallback((updatedUser) => {
        if (typeof window === "undefined") return;

        window.dispatchEvent(
            new CustomEvent("profileUpdated", {
                detail: { user: updatedUser },
            })
        );

        window.dispatchEvent(new Event("authChanged"));
    }, []);

    const loadProfile = useCallback(async () => {
        setLoadingProfile(true);
        setPageError("");

        try {
            const response = await fetch(
                `${API_URL}/api/auth/me`,
                {
                    method: "GET",
                    credentials: "include",
                    cache: "no-store",
                }
            );

            const data = await readResponse(response);
            const user = data.user;
            console.log("Logged-in user:", user);
            console.log("User role:", user.role);
            setUserRole(String(user.role || "").toUpperCase());

            if (!user) {
                throw new Error("Your account details could not be loaded.");
            }

            setUserId(user.id || "");
            setFullName(user.name || user.fullName || "");
            setEmail(user.email || "");
            setPhone(user.phone || user.phoneNumber || "");
            setProfileImage(
                user.profileImage || user.image || user.avatar || ""
            );

            // Map existing backend roles to the account page options.
            const role = String(user.role || "").toLowerCase();

            if (role === "agent") {
                setAccountType("agent");
            } else if (
                role === "landlord" ||
                role === "owner" ||
                role === "landlord_owner"
            ) {
                setAccountType("landlord");
            } else if (
                role === "renter" ||
                role === "tenant"
            ) {
                setAccountType("renter");
            } else {
                setAccountType("buyer");
            }

            notifyNavbar({
                ...user,
                profileImage:
                    user.profileImage || user.image || user.avatar || "",
            });
        } catch (error) {
            console.error("Load account error:", error);
            setPageError(error.message || "Unable to load your account.");

            if (
                error.message?.toLowerCase().includes("log in") ||
                error.message?.toLowerCase().includes("unauthorized") ||
                error.message?.toLowerCase().includes("authentication")
            ) {
                router.replace("/login");
            }
        } finally {
            setLoadingProfile(false);
        }
    }, [notifyNavbar, router]);

    useEffect(() => {
        Promise.resolve().then(() => loadProfile());
    }, [loadProfile]);

    async function handleSave(event) {
        event.preventDefault();

        setSavingProfile(true);
        setPageError("");
        setPageMessage("");
        setSaved(false);

        try {
            const response = await fetch(`${API_URL}/api/auth/profile`, {
                method: "PUT",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    fullName: fullName.trim(),
                    phone: phone.trim(),
                }),
            });

            const data = await readResponse(response);
            const savedUser = data.user || {};

            const updatedUser = {
                ...savedUser,
                id: savedUser.id || userId,
                name: savedUser.name || savedUser.fullName || fullName,
                email: savedUser.email || email,
                phone: savedUser.phone ?? phone,
                profileImage:
                    savedUser.profileImage ||
                    savedUser.image ||
                    profileImage ||
                    "",
            };

            setFullName(updatedUser.name);
            setEmail(updatedUser.email);
            setPhone(updatedUser.phone || "");
            setProfileImage(updatedUser.profileImage);

            notifyNavbar(updatedUser);

            setSaved(true);
            setPageMessage("Your profile has been updated successfully.");

        } catch (error) {
            console.error("Save profile error:", error);

            setPageError(
                error.message || "Unable to update your profile."
            );
        } finally {
            setSavingProfile(false);
        }

    }

    async function handleProfileImageUpload(event) {
        const file = event.target.files?.[0];

        // Allow the same file to be selected again later.
        event.target.value = "";

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif",
        ];

        if (!allowedTypes.includes(file.type)) {
            setPageError("Choose a JPG, PNG, WEBP or GIF image.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setPageError("Your profile picture must be 5 MB or smaller.");
            return;
        }

        setUploadingImage(true);
        setPageError("");
        setPageMessage("");

        try {
            const formData = new FormData();
            formData.append("profileImage", file);

            const response = await fetch(
                `${API_URL}/api/auth/profile/photo`,
                {
                    method: "POST",
                    credentials: "include",
                    body: formData,
                }
            );

            const data = await readResponse(response);
            const user = data.user || {};

            const imageUrl =
                user.profileImage || user.image || user.avatar;

            if (!imageUrl) {
                throw new Error(
                    "The server did not return the saved profile image. Check the upload endpoint."
                );
            }

            setProfileImage(imageUrl);

            if (user.name) setFullName(user.name);
            if (user.email) setEmail(user.email);
            if (user.phone !== undefined) setPhone(user.phone || "");

            notifyNavbar({
                id: user.id || userId,
                name: user.name || fullName,
                email: user.email || email,
                phone: user.phone ?? phone,
                role: user.role,
                ...user,
                profileImage: imageUrl,
            });

            setPageMessage("Profile picture updated successfully.");
        } catch (error) {
            console.error("Profile picture upload error:", error);
            setPageError(
                error.message || "Unable to upload your profile picture."
            );
        } finally {
            setUploadingImage(false);
        }
    }

    async function handleLogout() {
        setLoggingOut(true);
        setPageError("");

        try {
            const response = await fetch(
                `${API_URL}/api/auth/logout`,
                {
                    method: "POST",
                    credentials: "include",
                }
            );

            await readResponse(response);

            window.dispatchEvent(new Event("authChanged"));
            router.replace("/login");
            router.refresh();
        } catch (error) {
            console.error("Logout error:", error);
            setPageError(
                error.message || "Unable to log out. Please try again."
            );
        } finally {
            setLoggingOut(false);
        }
    }

    function updateNotificationSetting(key, value) {
        setNotificationSettings((previous) => ({
            ...previous,
            [key]: value,
        }));
    }

    if (loadingProfile) {
        return <AppLoadingScreen />;
    }

    return (
        <div className="min-h-screen bg-[#f5f8fa] px-1.5 py-8 transition-colors dark:bg-[#0b1220] sm:px-6 lg:px-10">
            <div className="mx-auto ">
                <Link
                    href="/"
                    className="mb-6 inline-flex mt-6  items-center gap-2 text-sm font-semibold text-[#034361] hover:text-[#c9a227] dark:text-slate-300"
                >
                    <ArrowLeft size={18} />
                    Back to TalPlace
                </Link>

                <div className="mb-8">
                    <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#c9a227]">
                        Your account
                    </p>

                    <h1 className="mt-2 text-3xl font-extrabold text-[#01163f] dark:text-white sm:text-4xl">
                        Account settings
                    </h1>

                    <p className="mt-3 max-w-2xl text-slate-600 dark:text-slate-400">
                        Manage your profile and personalize your TALPLACE experience.
                    </p>
                </div>

                {(pageError || pageMessage) && (
                    <div
                        role={pageError ? "alert" : "status"}
                        className={`mb-6 flex items-start gap-3 rounded-xl border p-4 text-sm ${pageError
                            ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
                            }`}
                    >
                        {pageError ? (
                            <AlertCircle size={19} className="mt-0.5 shrink-0" />
                        ) : (
                            <Check size={19} className="mt-0.5 shrink-0" />
                        )}
                        <span>{pageError || pageMessage}</span>
                    </div>
                )}


                {/* Mobile Sidebar Toggle */}
                <div className="mb-5 lg:hidden">
                    <button
                        type="button"
                        onClick={() => setIsSidebarOpen((previous) => !previous)}
                        aria-expanded={isSidebarOpen}
                        aria-controls="mobile-account-sidebar"
                        className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold text-[#01163f] shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131e30] dark:text-white"
                    >
                        <span className="flex items-center gap-3">
                            {isSidebarOpen ? (
                                <X size={21} />
                            ) : (
                                <Menu size={21} />
                            )}

                            {isSidebarOpen ? "Close account menu" : "Account menu"}
                        </span>

                        <ChevronRight
                            size={19}
                            className={`transition-transform ${isSidebarOpen ? "rotate-90" : ""
                                }`}
                        />
                    </button>

                    {/* Mobile Sidebar */}
                    {isSidebarOpen && (
                        <div
                            id="mobile-account-sidebar"
                            className="mt-3 overflow-hidden rounded-2xl"
                        >
                            <AccountSidebar
                                profileImage={profileImage}
                                displayName={displayName}
                                role={userRole}
                                activeSection={activeSection}
                                onSectionChange={handleSectionChange}
                                onLogout={handleLogout}
                                loggingOut={loggingOut}
                            />
                        </div>
                    )}
                </div>

                {/* Main Account Layout */}
                <div className="grid gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">

                    {/* Desktop Sidebar */}
                    <aside className="hidden lg:block">
                        <AccountSidebar
                            profileImage={profileImage}
                            displayName={displayName}
                            role={userRole}
                            activeSection={activeSection}
                            onSectionChange={setActiveSection}
                            onLogout={handleLogout}
                            loggingOut={loggingOut}
                        />
                    </aside>

                    {/* Account Content */}
                    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white py-4 px-2 shadow-sm dark:border-slate-700 dark:bg-[#131e30] sm:py-8 sm:px-8">

                        {activeSection === "profile" && (
                            <div>
                                <div className="mb-7">
                                    <h2 className="text-xl font-bold text-[#01163f] dark:text-white">
                                        Personal information
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                        Update the details associated with your account.
                                    </p>
                                </div>

                                <form onSubmit={handleSave} className="space-y-5">
                                    <div className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
                                        <div className="relative">
                                            {profileImage ? (
                                                <img
                                                    src={profileImage}
                                                    alt="Your profile picture"
                                                    className="h-20 w-20 rounded-full border-2 border-white object-cover shadow dark:border-slate-600"
                                                />
                                            ) : (
                                                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#01163f] text-2xl font-bold text-white">
                                                    {getInitials(fullName)}
                                                </div>
                                            )}

                                            <label
                                                htmlFor="profileImageUpload"
                                                title="Change profile picture"
                                                className={`absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#c9a227] text-[#01163f] shadow transition hover:bg-[#d9b43b] dark:border-[#131e30] ${uploadingImage
                                                    ? "pointer-events-none opacity-60"
                                                    : ""
                                                    }`}
                                            >
                                                {uploadingImage ? (
                                                    <AppLoadingScreen size={16} className="animate-spin" />
                                                ) : (
                                                    <Camera size={16} />
                                                )}
                                            </label>

                                            <input
                                                id="profileImageUpload"
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp,image/gif"
                                                onChange={handleProfileImageUpload}
                                                disabled={uploadingImage}
                                                className="hidden"
                                            />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="font-semibold text-[#01163f] dark:text-white">
                                                Profile picture
                                            </p>
                                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                                Upload a JPG, PNG, WEBP or GIF image. Maximum size: 5 MB.
                                            </p>

                                            <label
                                                htmlFor="profileImageUpload"
                                                className={`mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700 ${uploadingImage
                                                    ? "pointer-events-none opacity-60"
                                                    : ""
                                                    }`}
                                            >
                                                <ImagePlus size={16} />
                                                {uploadingImage
                                                    ? "Uploading..."
                                                    : profileImage
                                                        ? "Change photo"
                                                        : "Upload photo"}
                                            </label>
                                        </div>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="fullName"
                                            className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                                        >
                                            Full name
                                        </label>
                                        <input
                                            id="fullName"
                                            value={fullName}
                                            onChange={(event) => {
                                                setFullName(event.target.value);
                                                setSaved(false);
                                                setPageMessage("");
                                            }}

                                            maxLength={120}
                                            placeholder="Enter your full name"
                                            className={inputClass}
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="email"
                                            className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                                        >
                                            Email address
                                        </label>

                                        <input
                                            id="email"
                                            type="email"
                                            value={email}
                                            onChange={(event) => {
                                                setEmail(event.target.value);
                                                setSaved(false);
                                                setPageMessage("");
                                            }}
                                            maxLength={150}
                                            placeholder="Enter your email address"
                                            className={inputClass}
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="phone"
                                            className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                                        >
                                            Phone number
                                        </label>
                                        <input
                                            id="phone"
                                            type="tel"
                                            value={phone}
                                            onChange={(event) => {
                                                setPhone(event.target.value);
                                                setSaved(false);
                                                setPageMessage("");
                                            }}
                                            maxLength={30}
                                            placeholder="Enter your phone number"
                                            className={inputClass}
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="accountType"
                                            className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                                        >
                                            Account type
                                        </label>
                                        <div>
                                            <label
                                                htmlFor="accountType"
                                                className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                                            >
                                                Account type
                                            </label>

                                            <select
                                                id="accountType"
                                                value={accountType}
                                                onChange={(event) => {
                                                    setAccountType(event.target.value);
                                                    setSaved(false);
                                                    setPageMessage("");
                                                }}
                                                className={inputClass}
                                            >
                                                <option value="buyer">Property buyer</option>
                                                <option value="renter">Property renter</option>
                                                <option value="agent">Property agent</option>
                                                <option value="landlord">Landlord / property owner</option>
                                            </select>

                                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                Select the account type you want to use.
                                            </p>
                                        </div>
                                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                            Account type is managed by your registered account role.
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3 pt-2">
                                        <button
                                            type="submit"
                                            disabled={savingProfile || uploadingImage}
                                            className="inline-flex items-center gap-2 rounded-xl bg-[#01163f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#034361] disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {savingProfile ? (
                                                <LoaderCircle size={17} className="animate-spin" />
                                            ) : (
                                                <Save size={17} />
                                            )}
                                            {savingProfile ? "Saving..." : "Save changes"}
                                        </button>

                                        {saved && (
                                            <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-600">
                                                <Check size={17} />
                                                Saved successfully
                                            </p>
                                        )}
                                    </div>
                                </form>
                            </div>
                        )}



                        {[
                            "overview",
                            "all",
                            "my-properties",
                            "marketing-authorizations",
                            "published",
                            "drafts",
                            "rejected",
                            "archived",
                        ].includes(activeSection) && (
                                <MyListingsDashboard
                                    activeSection={activeSection}
                                />
                            )}



                        {["companies", "storefront", "authorizations", "transactions", "registration"].includes(
                            activeSection
                        ) && (
                                <CompanyRegistrationPanel
                                    activeSection={activeSection}
                                    onSectionChange={handleSectionChange}
                                />
                            )}

                        {activeSection === "appearance" && (
                            <div>
                                <div className="mb-7">
                                    <h2 className="text-xl font-bold text-[#01163f] dark:text-white">
                                        Appearance
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                        Choose how TALPLACE looks on this device.
                                    </p>
                                </div>

                                <div className="space-y-3">
                                    {themeOptions.map(
                                        ({ id, title, description, icon: Icon }) => {
                                            const selected = mounted && theme === id;

                                            return (
                                                <button
                                                    key={id}
                                                    type="button"
                                                    onClick={() => setTheme(id)}
                                                    aria-pressed={selected}
                                                    className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${selected
                                                        ? "border-[#c9a227] bg-[#fffaf0] ring-1 ring-[#c9a227]/30 dark:bg-[#332b17]"
                                                        : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-500"
                                                        }`}
                                                >
                                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#01163f] text-white">
                                                        <Icon size={21} />
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <p className="font-semibold text-[#01163f] dark:text-white">
                                                            {title}
                                                        </p>
                                                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                                            {description}
                                                        </p>
                                                    </div>

                                                    <span
                                                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${selected
                                                            ? "border-[#c9a227] bg-[#c9a227] text-white"
                                                            : "border-slate-300 dark:border-slate-600"
                                                            }`}
                                                    >
                                                        {selected && <Check size={15} />}
                                                    </span>
                                                </button>
                                            );
                                        }
                                    )}
                                </div>

                                <div className="mt-7 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                                    <div className="flex items-start gap-3">
                                        <Moon size={20} className="mt-0.5 text-[#c9a227]" />
                                        <div>
                                            <p className="font-semibold text-[#01163f] dark:text-white">
                                                Your theme, your choice
                                            </p>
                                            <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
                                                System mode follows your device&apos;s light or dark preference.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeSection === "notifications" && (
                            <div>
                                <div className="mb-5">
                                    <h2 className="text-xl font-bold text-[#01163f] dark:text-white">
                                        Notifications
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                        Choose which updates you want to receive.
                                    </p>
                                </div>

                                <SettingToggle
                                    label="New messages"
                                    description="When someone sends you a message."
                                    enabled={notificationSettings.messages}
                                    onChange={(value) => updateNotificationSetting("messages", value)}
                                />
                                <SettingToggle
                                    label="Property enquiries"
                                    description="Updates about enquiries on your listings."
                                    enabled={notificationSettings.enquiries}
                                    onChange={(value) => updateNotificationSetting("enquiries", value)}
                                />
                                <SettingToggle
                                    label="Saved property updates"
                                    description="Changes to properties you have saved."
                                    enabled={notificationSettings.savedProperties}
                                    onChange={(value) => updateNotificationSetting("savedProperties", value)}
                                />
                                <SettingToggle
                                    label="Account activity"
                                    description="Important account and security updates."
                                    enabled={notificationSettings.accountActivity}
                                    onChange={(value) => updateNotificationSetting("accountActivity", value)}
                                />

                                <p className="mt-5 text-xs leading-5 text-slate-500 dark:text-slate-400">
                                    These preferences currently apply to this page only. Connect a preferences endpoint to persist them across devices.
                                </p>
                            </div>
                        )}

                        {activeSection === "security" && (
                            <div>
                                <div className="mb-7">
                                    <h2 className="text-xl font-bold text-[#01163f] dark:text-white">
                                        Security and privacy
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                        Manage access to your TALPLACE account.
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                                        <ShieldCheck className="mt-0.5 text-[#c9a227]" size={22} />
                                        <div className="flex-1">
                                            <p className="font-semibold text-[#01163f] dark:text-white">
                                                Password and sign-in
                                            </p>
                                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                                Password changes should use your configured authentication system.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                                        <UserRound className="mt-0.5 text-[#c9a227]" size={22} />
                                        <div className="flex-1">
                                            <p className="font-semibold text-[#01163f] dark:text-white">
                                                Account privacy
                                            </p>
                                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                                Your account details are available to authenticated services according to your account permissions.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-red-200 p-4 dark:border-red-900">
                                        <div className="flex flex-wrap items-center justify-between gap-4">
                                            <div>
                                                <p className="font-semibold text-red-700 dark:text-red-400">
                                                    Sign out of TALPLACE
                                                </p>
                                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                                    End your current authenticated session.
                                                </p>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={handleLogout}
                                                disabled={loggingOut}
                                                className="inline-flex items-center gap-2 rounded-xl border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/30"
                                            >
                                                {loggingOut ? (
                                                    <LoaderCircle size={17} className="animate-spin" />
                                                ) : (
                                                    <LogOut size={17} />
                                                )}
                                                {loggingOut ? "Logging out..." : "Log out"}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}

