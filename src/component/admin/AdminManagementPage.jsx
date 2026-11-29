
"use client";

import { useMemo, useState } from "react";
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    X,
    FileText,
} from "lucide-react";

export default function AdminManagementPage({
    title,
    description,
    singular,
    fields = [],
    initialItems = [],
}) {
    const [items, setItems] = useState(initialItems);
    const [search, setSearch] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({});

    const filteredItems = useMemo(() => {
        const query = search.toLowerCase().trim();

        if (!query) return items;

        return items.filter((item) =>
            Object.values(item).some((value) =>
                String(value ?? "").toLowerCase().includes(query)
            )
        );
    }, [items, search]);

    const openCreateModal = () => {
        setEditingId(null);
        setForm(
            Object.fromEntries(fields.map((field) => [field.name, ""]))
        );
        setModalOpen(true);
    };

    const openEditModal = (item) => {
        setEditingId(item.id);
        setForm(
            Object.fromEntries(
                fields.map((field) => [
                    field.name,
                    item[field.name] ?? "",
                ])
            )
        );
        setModalOpen(true);
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        if (editingId !== null) {
            setItems((current) =>
                current.map((item) =>
                    item.id === editingId ? { ...item, ...form } : item
                )
            );
        } else {
            setItems((current) => [
                {
                    id: `${Date.now()}-${Math.random()}`,
                    ...form,
                },
                ...current,
            ]);
        }

        setModalOpen(false);
        setEditingId(null);
        setForm({});
    };

    const handleDelete = (id) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete this ${singular.toLowerCase()}?`
        );

        if (confirmed) {
            setItems((current) => current.filter((item) => item.id !== id));
        }
    };

    const getItemTitle = (item) =>
        item.title ||
        item.name ||
        item.question ||
        item.subject ||
        item.customer ||
        item.agent ||
        item.owner ||
        item.email ||
        "Untitled";

    const getItemDescription = (item) =>
        item.description ||
        item.content ||
        item.answer ||
        item.comment ||
        item.message ||
        item.location ||
        "";

    return (
        <div className="min-w-0 space-y-6">
            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
                        {title}
                    </h1>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                        {description}
                    </p>
                </div>

                <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#02334a]"
                >
                    <Plus size={18} />
                    Add {singular}
                </button>
            </div>

            {/* Summary cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Total records
                    </p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                        {items.length}
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Showing
                    </p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                        {filteredItems.length}
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Section
                    </p>
                    <p className="mt-2 truncate text-xl font-bold text-[#034361] dark:text-[#D4AF37]">
                        {title}
                    </p>
                </div>
            </div>

            {/* Search */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#102033]">
                <div className="relative">
                    <Search
                        size={19}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder={`Search ${title.toLowerCase()}...`}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0b1727] dark:text-white"
                    />
                </div>
            </div>

            {/* Records */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#102033]">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-white/10">
                    <h2 className="font-semibold text-slate-900 dark:text-white">
                        {title} list
                    </h2>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        {filteredItems.length} record(s)
                    </span>
                </div>

                {filteredItems.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                        <FileText
                            size={36}
                            className="mx-auto text-slate-300"
                        />
                        <h3 className="mt-4 font-semibold text-slate-800 dark:text-white">
                            No records found
                        </h3>
                        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                            Add a record or try another search.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100 dark:divide-white/10">
                        {filteredItems.map((item) => (
                            <div
                                key={item.id}
                                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="break-words font-semibold text-slate-900 dark:text-white">
                                            {getItemTitle(item)}
                                        </h3>

                                        {item.status && (
                                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
                                                {item.status}
                                            </span>
                                        )}

                                        {item.rating !== undefined &&
                                            item.rating !== "" && (
                                                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
                                                    ★ {item.rating}/5
                                                </span>
                                            )}
                                    </div>

                                    {getItemDescription(item) && (
                                        <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-slate-500 dark:text-slate-400">
                                            {getItemDescription(item)}
                                        </p>
                                    )}

                                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                                        {fields
                                            .filter(
                                                (field) =>
                                                    ![
                                                        "title",
                                                        "name",
                                                        "question",
                                                        "subject",
                                                        "customer",
                                                        "agent",
                                                        "owner",
                                                        "description",
                                                        "content",
                                                        "answer",
                                                        "comment",
                                                        "message",
                                                    ].includes(field.name) &&
                                                    item[field.name] !==
                                                        undefined &&
                                                    item[field.name] !== ""
                                            )
                                            .map((field) => (
                                                <span
                                                    key={field.name}
                                                    className="break-all text-xs text-slate-500 dark:text-slate-400"
                                                >
                                                    <span className="font-medium">
                                                        {field.label}:
                                                    </span>{" "}
                                                    {String(item[field.name])}
                                                </span>
                                            ))}
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => openEditModal(item)}
                                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-[#034361] hover:text-[#034361] dark:border-white/10 dark:text-slate-300 dark:hover:text-white"
                                    >
                                        <Pencil size={15} />
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleDelete(item.id)}
                                        aria-label={`Delete ${getItemTitle(item)}`}
                                        className="rounded-lg border border-red-100 p-2.5 text-red-500 transition hover:bg-red-50 dark:border-red-400/20 dark:hover:bg-red-400/10"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Add / Edit modal */}
            {modalOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setModalOpen(false);
                        }
                    }}
                >
                    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-[#102033]">
                        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5 dark:border-white/10">
                            <div>
                                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                                    {editingId !== null ? "Edit" : "Add"}{" "}
                                    {singular}
                                </h2>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Fill in the information below.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                aria-label="Close modal"
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5 p-6">
                            {fields.map((field) => (
                                <div key={field.name}>
                                    <label
                                        htmlFor={field.name}
                                        className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200"
                                    >
                                        {field.label}
                                        {field.required && (
                                            <span className="ml-1 text-red-500">
                                                *
                                            </span>
                                        )}
                                    </label>

                                    {field.type === "textarea" ? (
                                        <textarea
                                            id={field.name}
                                            required={field.required}
                                            rows={4}
                                            value={form[field.name] ?? ""}
                                            onChange={(event) =>
                                                setForm((current) => ({
                                                    ...current,
                                                    [field.name]:
                                                        event.target.value,
                                                }))
                                            }
                                            placeholder={field.placeholder || ""}
                                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0b1727] dark:text-white"
                                        />
                                    ) : field.type === "select" ? (
                                        <select
                                            id={field.name}
                                            required={field.required}
                                            value={form[field.name] ?? ""}
                                            onChange={(event) =>
                                                setForm((current) => ({
                                                    ...current,
                                                    [field.name]:
                                                        event.target.value,
                                                }))
                                            }
                                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1727] dark:text-white"
                                        >
                                            <option value="">
                                                Select {field.label}
                                            </option>
                                            {field.options?.map((option) => (
                                                <option
                                                    key={option}
                                                    value={option}
                                                >
                                                    {option}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <input
                                            id={field.name}
                                            type={field.type || "text"}
                                            required={field.required}
                                            min={
                                                field.type === "number"
                                                    ? field.min
                                                    : undefined
                                            }
                                            max={
                                                field.type === "number"
                                                    ? field.max
                                                    : undefined
                                            }
                                            value={form[field.name] ?? ""}
                                            onChange={(event) =>
                                                setForm((current) => ({
                                                    ...current,
                                                    [field.name]:
                                                        event.target.value,
                                                }))
                                            }
                                            placeholder={field.placeholder || ""}
                                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0b1727] dark:text-white"
                                        />
                                    )}
                                </div>
                            ))}

                            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end dark:border-white/10">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="rounded-xl bg-[#034361] px-5 py-3 text-sm font-semibold text-white hover:bg-[#02334a]"
                                >
                                    {editingId !== null
                                        ? "Save Changes"
                                        : `Create ${singular}`}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <p className="text-xs text-slate-400">
                Demo mode: changes are stored in page state only and will reset
                when the page is refreshed.
            </p>
        </div>
    );
}
