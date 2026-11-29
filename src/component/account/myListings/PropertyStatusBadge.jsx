"use client";

import {
    CheckCircle2,
    FilePenLine,
    AlertCircle,
    Archive,
    Clock,
} from "lucide-react";

const statusConfig = {
    PUBLISHED: {
        label: "Published",
        icon: CheckCircle2,
        className:
            "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900",
    },
    APPROVED: {
        label: "Approved",
        icon: CheckCircle2,
        className:
            "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900",
    },
    PENDING_REVIEW: {
        label: "Pending Review",
        icon: Clock,
        className:
            "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900",
    },
    DRAFT: {
        label: "Draft",
        icon: FilePenLine,
        className:
            "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900",
    },
    REJECTED: {
        label: "Rejected",
        icon: AlertCircle,
        className:
            "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900",
    },
    ARCHIVED: {
        label: "Archived",
        icon: Archive,
        className:
            "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    },
};

export default function PropertyStatusBadge({
    status = "DRAFT",
    showIcon = true,
    size = "default",
}) {
    const normalizedStatus = String(status).toUpperCase();

    const config = statusConfig[normalizedStatus] || {
        label: normalizedStatus.replaceAll("_", " "),
        icon: Clock,
        className:
            "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    };

    const Icon = config.icon;

    return (
        <span
            className={`inline-flex w-fit items-center gap-1.5 rounded-full border font-semibold ${
                size === "small"
                    ? "px-2 py-1 text-[10px]"
                    : "px-3 py-1.5 text-xs"
            } ${config.className}`}
        >
            {showIcon && <Icon size={size === "small" ? 12 : 14} />}
            {config.label}
        </span>
    );
}