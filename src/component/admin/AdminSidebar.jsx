"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
    LayoutDashboard,
    Building2,
    Users,
    UserRoundCheck,
    UserRound,
    ShieldCheck,
    CalendarDays,
    Flag,
    Settings,
    ChevronLeft,
    ChevronDown,
    Menu,
    Headset,
    X,
    House,
    Building,
    FileText,
    Images,
    CircleHelp,
    Star,
    Shield,
    Megaphone,
} from "lucide-react";

import { useAdmin } from "@/component/admin/AdminContext";

const navigation = [
    {
        label: "MAIN",
        items: [
            { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
            { name: "Properties", href: "/admin/properties", icon: Building2 },
            { name: "Users", href: "/admin/users", icon: Users },
            { name: "Agents", href: "/admin/agents", icon: UserRoundCheck },
            {
                name: "Agent Applications",
                href: "/admin/agent-applications",
                icon: FileText,
            },
            { name: "Owners", href: "/admin/owners", icon: UserRound },
        ],
    },
    {
        label: "MANAGEMENT",
        items: [
            {
                name: "Verification",
                href: "/admin/verification",
                icon: ShieldCheck,
            },
            {
                name: "Agent Reposts",
                href: "/admin/agent-reposts",
                icon: Megaphone,
            },
            {
                name: "Company Management",
                href: "/admin/companies",
                icon: Building2,
            },
            {
                name: "Storefront Approvals",
                href: "/admin/companies/storefronts",
                icon: Images,
            },
            {
                name: "Inspections",
                href: "/admin/inspections",
                icon: CalendarDays,
            },
            {
                name: "Reports",
                href: "/admin/reports",
                icon: Flag,
            },
            {
                name: "Customer Support",
                href: "/admin/support",
                icon: Headset,
            },
            {
                name: "Misconduct Reports",
                href: "/admin/misconduct-reports",
                icon: Flag,
            },
        ],
    },
    {
        label: "CONTENT",
        items: [
            {
                name: "Blog",
                href: "/admin/blog",
                icon: FileText,
            },
            {
                name: "Hero Slides",
                href: "/admin/hero-slides",
                icon: Images,
            },
            {
                name: "FAQs",
                href: "/admin/faqs",
                icon: CircleHelp,
            },
            {
                name: "Management Team",
                href: "/admin/management-team",
                icon: Users,
            },
        ],
    },
    {
        label: "REVIEWS",
        items: [
            {
                name: "Reviews & Ratings",
                icon: Star,
                children: [
                    {
                        name: "Customer Reviews",
                        href: "/admin/reviews/customer",
                    },
                    {
                        name: "Agent Reviews",
                        href: "/admin/reviews/agents",
                    },
                    {
                        name: "Owner Reviews",
                        href: "/admin/reviews/owners",
                    },
                    {
                        name: "Property Reviews",
                        href: "/admin/reviews/properties",
                    },
                    {
                        name: "Company Reviews",
                        href: "/admin/reviews/companies",
                    },
                ],
            },
        ],
    },
    {
        label: "SETTINGS",
        items: [
            {
                name: "General Settings",
                href: "/admin/settings",
                icon: Settings,
            },
            {
                name: "Company Profile",
                href: "/admin/company-profile",
                icon: Building,
            },
            {
                name: "Roles & Permissions",
                href: "/admin/roles-permissions",
                icon: Shield,
            },
        ],
    },
];

export default function AdminSidebar({
    mobileOpen,
    setMobileOpen,
}) {

    const pathname = usePathname();
    const { collapsed, setCollapsed } = useAdmin();
    const [reviewsOpen, setReviewsOpen] = useState(
        pathname.startsWith("/admin/reviews")
    );

    const closeMobileSidebar = () => setMobileOpen(false);

    return (
        <>
            {/* Mobile overlay */}
            {mobileOpen && (
                <button
                    type="button"
                    aria-label="Close sidebar"
                    onClick={closeMobileSidebar}
                    className="fixed inset-0 z-40 bg-black/50 lg:hidden"
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex flex-col overflow-hidden bg-[#1d2d42] text-white transition-[width,transform] duration-300 ease-in-out
                    ${collapsed ? "w-[82px]" : "w-60"}
                    ${mobileOpen
                        ? "translate-x-0"
                        : "-translate-x-full lg:translate-x-0"
                    }`}
            >
                {/* Logo and collapse controls */}
                <div
                    className={`relative flex h-[86px] shrink-0 items-center border-b border-white/10 ${collapsed
                        ? "justify-center px-2"
                        : "justify-between px-4"
                        }`}
                >
                    <Link
                        href="/admin"
                        onClick={closeMobileSidebar}
                        className="flex min-w-0 items-center gap-2 overflow-hidden"
                    >
                        <div className="my-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white p-2">
                            <img
                                src="/logo.png"
                                alt="TALPLACE"
                                className="h-full w-full object-contain"
                            />
                        </div>

                        {!collapsed && (
                            <span className="whitespace-nowrap text-xl font-bold tracking-wide">
                                TAL<span className="text-[#a78bfa]">PLACE</span>
                            </span>
                        )}
                    </Link>

                    {/* Close button on mobile */}
                    <button
                        type="button"
                        aria-label="Close mobile sidebar"
                        onClick={closeMobileSidebar}
                        className="ml-2 rounded p-1 hover:bg-white/10 lg:hidden"
                    >
                        <X size={20} />
                    </button>

                    {/* Collapse button on desktop */}
                    <button
                        type="button"
                        aria-label={
                            collapsed ? "Expand sidebar" : "Collapse sidebar"
                        }
                        onClick={() => setCollapsed(!collapsed)}
                        className={`hidden rounded p-1 text-gray-300 transition hover:bg-white/10 lg:block ${collapsed
                            ? "absolute right-1 top-6"
                            : "shrink-0"
                            }`}
                    >
                        <ChevronLeft
                            size={18}
                            className={`transition-transform -mr-2 duration-300 ${collapsed ? "rotate-180" : ""
                                }`}
                        />
                    </button>
                </div>

                {/* Scrollable navigation */}
                <div className="admin-sidebar min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-6">
                    {navigation.map((section) => (
                        <div key={section.label} className="mb-7">
                            {!collapsed && (
                                <p className="mb-3 whitespace-nowrap px-3 text-[10px] font-bold tracking-[0.18em] text-slate-400">
                                    {section.label}
                                </p>
                            )}

                            <nav className="space-y-1">
                                {section.items.map((item) => {
                                    const Icon = item.icon;

                                    {/* Expandable Reviews & Ratings menu */ }
                                    if (item.children) {
                                        const childActive = item.children.some(
                                            (child) =>
                                                pathname === child.href ||
                                                pathname.startsWith(
                                                    `${child.href}/`
                                                )
                                        );

                                        return (
                                            <div key={item.name}>
                                                <button
                                                    type="button"
                                                    title={
                                                        collapsed
                                                            ? item.name
                                                            : undefined
                                                    }
                                                    onClick={() => {
                                                        if (collapsed) {
                                                            setCollapsed(false);
                                                            setReviewsOpen(true);
                                                        } else {
                                                            setReviewsOpen(
                                                                !reviewsOpen
                                                            );
                                                        }
                                                    }}
                                                    className={`flex w-full items-center rounded-lg py-3 text-sm transition ${collapsed
                                                        ? "justify-center px-0"
                                                        : "justify-between gap-3 px-3"
                                                        } ${childActive
                                                            ? "bg-white/10 font-semibold text-white"
                                                            : "text-slate-300 hover:bg-white/10 hover:text-white"
                                                        }`}
                                                >
                                                    <span className="flex min-w-0 items-center gap-3">
                                                        <Icon
                                                            size={19}
                                                            className="shrink-0"
                                                        />
                                                        {!collapsed && (
                                                            <span className="truncate">
                                                                {item.name}
                                                            </span>
                                                        )}
                                                    </span>

                                                    {!collapsed && (
                                                        <ChevronDown
                                                            size={16}
                                                            className={`shrink-0 transition-transform ${reviewsOpen
                                                                ? "rotate-180"
                                                                : ""
                                                                }`}
                                                        />
                                                    )}
                                                </button>

                                                {!collapsed && reviewsOpen && (
                                                    <div className="ml-5 mt-1 space-y-1 border-l border-white/15 pl-3">
                                                        {item.children.map(
                                                            (child) => {
                                                                const active =
                                                                    pathname ===
                                                                    child.href ||
                                                                    pathname.startsWith(
                                                                        `${child.href}/`
                                                                    );

                                                                return (
                                                                    <Link
                                                                        key={
                                                                            child.href
                                                                        }
                                                                        href={
                                                                            child.href
                                                                        }
                                                                        onClick={
                                                                            closeMobileSidebar
                                                                        }
                                                                        className={`block rounded-lg px-3 py-2.5 text-xs transition ${active
                                                                            ? "bg-gradient-to-r from-[#6366f1] to-[#9333ea] font-semibold text-white"
                                                                            : "text-slate-300 hover:bg-white/10 hover:text-white"
                                                                            }`}
                                                                    >
                                                                        {
                                                                            child.name
                                                                        }
                                                                    </Link>
                                                                );
                                                            }
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    }

                                    const active =
                                        pathname === item.href ||
                                        (item.href !== "/admin" &&
                                            pathname.startsWith(
                                                `${item.href}/`
                                            ));

                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            title={
                                                collapsed
                                                    ? item.name
                                                    : undefined
                                            }
                                            onClick={closeMobileSidebar}
                                            className={`flex items-center rounded-lg py-3 text-sm transition ${collapsed
                                                ? "justify-center px-0"
                                                : "gap-3 px-3"
                                                } ${active
                                                    ? "bg-gradient-to-r from-[#6366f1] to-[#9333ea] font-semibold text-white shadow-md"
                                                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                                                }`}
                                        >
                                            <Icon
                                                size={19}
                                                className="shrink-0"
                                            />

                                            {!collapsed && (
                                                <span className="truncate">
                                                    {item.name}
                                                </span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </nav>
                        </div>
                    ))}
                </div>

                {/* Sidebar footer */}
                <div
                    className={`shrink-0 border-t border-white/10 py-4 ${collapsed ? "px-2 text-center" : "px-4"
                        }`}
                >
                    {!collapsed && (
                        <p className="text-xs text-slate-400">
                            TALPLACE Admin Panel
                        </p>
                    )}

                    {collapsed && (
                        <House
                            size={18}
                            className="mx-auto text-slate-400"
                        />
                    )}
                </div>
            </aside>

            {/* Mobile navigation button */}
            <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setMobileOpen(true)}
                className="fixed bottom-5 left-5 z-30 rounded-full bg-[#7c3aed] p-3 text-white shadow-lg lg:hidden"
            >
                <Menu size={22} />
            </button>
        </>
    );
}

