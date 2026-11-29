
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    UserRound,
    Palette,
    Bell,
    ShieldCheck,
    ChevronRight,
    ChevronDown,
    Building2,
    LayoutDashboard,
    Home,
    CheckCircle2,
    FilePenLine,
    Archive,
    Plus,
    ArrowLeft,
    LogOut,
    LoaderCircle,
    Globe,
    Receipt,
    FileText,
    Megaphone,
} from "lucide-react";

const accountSections = [
    { id: "profile", label: "My profile", icon: UserRound },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: ShieldCheck },
];

const listingSections = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "published", label: "Published", icon: CheckCircle2 },
    { id: "drafts", label: "Drafts", icon: FilePenLine },
    { id: "rejected", label: "Rejected", icon: Bell },
    { id: "archived", label: "Archived", icon: Archive },
];

const propertySubsections = [
    { id: "all", label: "My Properties", icon: Home },
    {
        id: "marketing-authorizations",
        label: "Marketing Authorizations",
        icon: Megaphone,
    },
];

const companySections = [
    { id: "companies", label: "My Companies", icon: Building2 },
    { id: "storefront", label: "Storefront", icon: Globe },
    { id: "authorizations", label: "Authorizations", icon: ShieldCheck },
    { id: "transactions", label: "Transactions", icon: Receipt },
    { id: "registration", label: "Register Company", icon: FileText },
];

const companySectionIds = companySections.map(
    (section) => section.id
);

const propertySectionIds = propertySubsections.map(
    (section) => section.id
);

export default function AccountSidebar({
    profileImage = "",
    displayName = "My account",
    role = "",
    activeSection = "profile",
    onSectionChange,
    onLogout,
    loggingOut = false,
}) {
    const canManageListings = ["ADMIN", "AGENT", "LANDLORD"].includes(
        String(role || "").toUpperCase()
    );

    const isCompanySection = companySectionIds.includes(activeSection);

    const isPropertySection = propertySectionIds.includes(activeSection);

    const [companiesOpen, setCompaniesOpen] = useState(isCompanySection);
    const [propertiesOpen, setPropertiesOpen] = useState(isPropertySection);

    useEffect(() => {
        if (isCompanySection) {
            setCompaniesOpen(true);
        }
    }, [isCompanySection]);

    useEffect(() => {
        if (isPropertySection) {
            setPropertiesOpen(true);
        }
    }, [isPropertySection]);

    const renderMenuItem = ({ id, label, icon: Icon }) => {
        const active = activeSection === id;

        return (
            <button
                key={id}
                type="button"
                onClick={() => onSectionChange?.(id)}
                aria-current={active ? "page" : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                    active
                        ? "bg-[#fff4cf] text-[#01163f] dark:bg-[#332b17] dark:text-[#f6d978]"
                        : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
            >
                <Icon size={19} className="shrink-0" />
                <span className="flex-1">{label}</span>
                {active && <ChevronRight size={16} />}
            </button>
        );
    };

    const renderSubmenuItem = ({ id, label, icon: Icon }) => {
        const active = activeSection === id;

        return (
            <button
                key={id}
                type="button"
                onClick={() => onSectionChange?.(id)}
                aria-current={active ? "page" : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] transition ${
                    active
                        ? "bg-[#fff4cf] font-semibold text-[#01163f] dark:bg-[#332b17] dark:text-[#f6d978]"
                        : "font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
            >
                <Icon size={16} className="shrink-0" />
                <span className="flex-1">{label}</span>
                {active && <ChevronRight size={14} />}
            </button>
        );
    };

    return (
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-[#131e30]">

            {/* User information */}
            <div className="border-b border-slate-100 px-3 py-4 dark:border-slate-700">
                <div className="flex items-center gap-3">
                    {profileImage ? (
                        <img
                            src={profileImage}
                            alt="Profile"
                            className="h-12 w-12 rounded-full object-cover"
                        />
                    ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#01163f] text-lg font-bold text-white">
                            {displayName.trim().charAt(0).toUpperCase() || "?"}
                        </div>
                    )}

                    <div className="min-w-0">
                        <p className="truncate font-bold text-[#01163f] dark:text-white">
                            {displayName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            TALPLACE member
                        </p>
                    </div>
                </div>
            </div>

            {/* Personal settings */}
            <nav
                className="mt-4 space-y-1"
                aria-label="Account settings"
            >
                <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Personal
                </p>

                {accountSections.map(renderMenuItem)}
            </nav>

            {/* Company */}
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-700">
                <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Company
                </p>

                <button
                    type="button"
                    onClick={() => setCompaniesOpen((previous) => !previous)}
                    aria-expanded={companiesOpen}
                    aria-controls="company-sidebar-submenu"
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                        isCompanySection
                            ? "bg-[#fff4cf] text-[#01163f] dark:bg-[#332b17] dark:text-[#f6d978]"
                            : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                >
                    <Building2 size={19} className="shrink-0" />
                    <span className="flex-1">My Companies</span>

                    <ChevronDown
                        size={17}
                        className={`transition-transform duration-200 ${
                            companiesOpen ? "rotate-180" : ""
                        }`}
                    />
                </button>

                {companiesOpen && (
                    <nav
                        id="company-sidebar-submenu"
                        aria-label="Company management"
                        className="ml-4 mt-1 space-y-1 border-l border-slate-200 pl-3 dark:border-slate-700"
                    >
                        {companySections.map(renderSubmenuItem)}
                    </nav>
                )}
            </div>

            {/* My Listings */}
            {canManageListings && (
                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-700">

                    <div className="mb-2 flex items-center gap-2 px-3">
                        <Building2 size={16} className="text-[#c9a227]" />
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            My Listings
                        </p>
                    </div>

                    <nav className="space-y-1" aria-label="My listings">

                        {/* Overview */}
                        {renderMenuItem(listingSections[0])}

                        {/* All Properties dropdown */}
                        <button
                            type="button"
                            onClick={() =>
                                setPropertiesOpen((previous) => !previous)
                            }
                            aria-expanded={propertiesOpen}
                            aria-controls="property-sidebar-submenu"
                            className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                                isPropertySection
                                    ? "bg-[#fff4cf] text-[#01163f] dark:bg-[#332b17] dark:text-[#f6d978]"
                                    : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                            }`}
                        >
                            <Home size={19} className="shrink-0" />

                            <span className="flex-1">All Properties</span>

                            <ChevronDown
                                size={17}
                                className={`transition-transform duration-200 ${
                                    propertiesOpen ? "rotate-180" : ""
                                }`}
                            />
                        </button>

                        {propertiesOpen && (
                            <nav
                                id="property-sidebar-submenu"
                                aria-label="Property management"
                                className="ml-4 mt-1 space-y-1 border-l border-slate-200 pl-3 dark:border-slate-700"
                            >
                                {propertySubsections.map(renderSubmenuItem)}
                            </nav>
                        )}

                        {/* Other listing sections */}
                        {listingSections.slice(1).map(renderMenuItem)}

                        {/* Add property */}
                        <Link
                            href="/properties/create"
                            className="mt-2 flex w-full items-center gap-3 rounded-xl bg-[#01163f] px-3 py-3 text-sm font-semibold text-white transition hover:bg-[#034361] dark:bg-[#c9a227] dark:text-[#01163f] dark:hover:bg-[#d9b43b]"
                        >
                            <Plus size={19} />
                            Add property
                        </Link>
                    </nav>
                </div>
            )}

            {/* Bottom actions */}
            <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-700">
                <Link
                    href="/messages"
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                    <ArrowLeft size={18} />
                    Back to messages
                </Link>

                <button
                    type="button"
                    onClick={onLogout}
                    disabled={loggingOut}
                    className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                    {loggingOut ? (
                        <LoaderCircle size={18} className="animate-spin" />
                    ) : (
                        <LogOut size={18} />
                    )}

                    {loggingOut ? "Logging out..." : "Log out"}
                </button>
            </div>
        </aside>
    );
}
