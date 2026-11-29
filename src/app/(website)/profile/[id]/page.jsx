
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  MapPin,
  Building2,
  X,
  ZoomIn,
} from "lucide-react";
import { useMessages } from "@/app/(website)/messages/MessageContext";

export default function PersonProfilePage() {
  const params = useParams();
  const { conversations } = useMessages();

  const [isAvatarOpen, setIsAvatarOpen] = useState(false);

  const person = conversations.find(
    (conversation) =>
      String(conversation.personId ?? conversation.id) ===
      String(params.id)
  );

  useEffect(() => {
    if (!isAvatarOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsAvatarOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isAvatarOpen]);

  if (!person) {
    return (
      <main className="min-h-screen bg-[#f5f8fa] px-5 py-16">
        <div className="mx-auto max-w-3xl rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[#01163f]">
            Profile not found
          </h1>

          <p className="mt-2 text-base text-slate-500">
            This person's profile could not be found.
          </p>

          <Link
            href="/messages"
            className="mt-5 inline-flex items-center gap-2 font-semibold text-[#034361] transition hover:text-[#c9a227]"
          >
            <ArrowLeft size={18} />
            Back to messages
          </Link>
        </div>
      </main>
    );
  }

  const properties = person.postedProperties ?? [];

  return (
    <main className="min-h-screen  bg-[#f5f8fa] px-4 py-13 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        {/* Back navigation */}
        <Link
          href={`/messages/${person.id}`}
          className="mb-6 inline-flex items-center gap-2 text-base font-semibold text-[#034361] transition hover:text-[#c9a227]"
        >
          <ArrowLeft size={19} />
          Back to conversation
        </Link>

        {/* Profile card */}
        <section className="rounded-2xl border border-[#e1e9ee] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            {/* Clickable profile picture */}
            <button
              type="button"
              onClick={() => {
                if (person.avatar) {
                  setIsAvatarOpen(true);
                }
              }}
              disabled={!person.avatar}
              aria-label={
                person.avatar
                  ? `View ${person.name}'s profile picture`
                  : "No profile picture available"
              }
              className={`group relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#01163f] text-3xl font-bold text-white ring-4 ring-slate-100 transition ${
                person.avatar
                  ? "cursor-zoom-in hover:ring-[#c9a227]/50"
                  : "cursor-default"
              }`}
            >
              {person.avatar ? (
                <>
                  <img
                    src={person.avatar}
                    alt={`${person.name}'s profile`}
                    className="h-full w-full object-cover"
                  />

                  <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition duration-200 group-hover:bg-black/40 group-hover:opacity-100">
                    <ZoomIn size={25} />
                  </span>
                </>
              ) : (
                person.name?.charAt(0) || "U"
              )}
            </button>

            {/* Profile details */}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-[#01163f] sm:text-3xl">
                  {person.name}
                </h1>

                {person.verified && (
                  <ShieldCheck
                    size={22}
                    className="text-[#c9a227]"
                    aria-label="Verified account"
                  />
                )}
              </div>

              <p className="mt-1 text-base text-slate-500 sm:text-lg">
                {person.role || "Property professional"}
              </p>

              {person.location && (
                <p className="mt-2 flex items-center gap-2 text-sm text-slate-500 sm:text-base">
                  <MapPin size={17} />
                  {person.location}
                </p>
              )}

              {person.avatar && (
                <button
                  type="button"
                  onClick={() => setIsAvatarOpen(true)}
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#034361] transition hover:text-[#c9a227]"
                >
                  <ZoomIn size={15} />
                  View profile picture
                </button>
              )}
            </div>

            <Link
              href={`/messages/${person.id}`}
              className="inline-flex items-center justify-center rounded-xl bg-[#01163f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#034361] sm:text-base"
            >
              Message
            </Link>
          </div>

          {/* About */}
          {person.bio && (
            <div className="mt-7 border-t border-[#edf1f4] pt-6">
              <h2 className="text-lg font-bold text-[#01163f]">
                About
              </h2>

              <p className="mt-2 whitespace-pre-line text-base leading-7 text-slate-600">
                {person.bio}
              </p>
            </div>
          )}
        </section>

        {/* Property history */}
        <section className="mt-8">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#01163f] sm:text-2xl">
                Property history
              </h2>

              <p className="mt-1 text-sm text-slate-500 sm:text-base">
                Properties posted by {person.name}
              </p>
            </div>

            <span className="shrink-0 rounded-full bg-[#fff4cf] px-3 py-1.5 text-sm font-semibold text-[#80650b]">
              {properties.length}{" "}
              {properties.length === 1 ? "property" : "properties"}
            </span>
          </div>

          {properties.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {properties.map((property) => (
                <article
                  key={property.id}
                  className="overflow-hidden rounded-2xl border border-[#e1e9ee] bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md"
                >
                  {property.image ? (
                    <img
                      src={property.image}
                      alt={property.title || "Listed property"}
                      className="h-48 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-48 items-center justify-center bg-[#e8eff3] text-[#034361]">
                      <Building2 size={42} />
                    </div>
                  )}

                  <div className="p-5">
                    {property.status && (
                      <span className="inline-block rounded-full bg-[#fff4cf] px-3 py-1 text-xs font-semibold text-[#80650b]">
                        {property.status}
                      </span>
                    )}

                    <h3 className="mt-3 text-lg font-bold text-[#01163f]">
                      {property.title || "Untitled property"}
                    </h3>

                    {property.location && (
                      <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                        <MapPin size={16} />
                        {property.location}
                      </p>
                    )}

                    {property.price != null && (
                      <p className="mt-3 text-lg font-bold text-[#034361]">
                        {property.price}
                      </p>
                    )}

                    {property.postedAt && (
                      <p className="mt-2 text-sm text-slate-400">
                        Posted: {property.postedAt}
                      </p>
                    )}

                    {property.href && (
                      <Link
                        href={property.href}
                        className="mt-4 inline-flex items-center font-semibold text-[#034361] transition hover:text-[#c9a227]"
                      >
                        View property
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#cbd8df] bg-white px-6 py-12 text-center">
              <Building2
                size={36}
                className="mx-auto text-[#034361]"
              />

              <h3 className="mt-4 text-lg font-bold text-[#01163f]">
                No property history yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 sm:text-base">
                Properties posted by this person will appear here when
                their listing history is connected to their profile.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Full-screen profile picture preview */}
      {isAvatarOpen && person.avatar && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md sm:p-8"
          onClick={() => setIsAvatarOpen(false)}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={() => setIsAvatarOpen(false)}
            aria-label="Close profile picture"
            className="absolute right-5 top-5 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/70 sm:right-8 sm:top-8"
          >
            <X size={24} />
          </button>

          {/* Enlarged image and user information */}
          <div
            className="relative flex max-h-[90vh] max-w-full flex-col items-center"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`${person.name}'s profile picture`}
          >
            <img
              src={person.avatar}
              alt={`${person.name}'s profile picture`}
              className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl"
            />

            <div className="mt-5 text-center">
              <div className="flex items-center justify-center gap-2">
                <h2 className="text-lg font-semibold text-white sm:text-xl">
                  {person.name}
                </h2>

                {person.verified && (
                  <ShieldCheck
                    size={20}
                    className="text-[#c9a227]"
                    aria-label="Verified account"
                  />
                )}
              </div>

              <p className="mt-1 text-sm text-slate-300">
                {person.role || "Property professional"}
              </p>

              {person.location && (
                <p className="mt-2 flex items-center justify-center gap-2 text-sm text-slate-400">
                  <MapPin size={15} />
                  {person.location}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
