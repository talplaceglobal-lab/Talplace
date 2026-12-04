
"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock3,
  Mail,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
} from "lucide-react";

const contactOptions = [
  {
    icon: MessageCircle,
    title: "General enquiries",
    description:
      "Questions about TALPLACE, our services, or how the platform works?",
    action: "Send us a message",
    href: "#contact-form",
  },
  {
    icon: Building2,
    title: "Property enquiries",
    description:
      "Interested in a property or need help navigating your property search?",
    action: "Explore properties",
    href: "/verified-properties",
  },
  {
    icon: ShieldCheck,
    title: "Verification & support",
    description:
      "Need clarification about a listing or have a concern you would like us to review?",
    action: "Contact our team",
    href: "#contact-form",
  },
];

const faqs = [
  {
    question: "How can I enquire about a property?",
    answer:
      "Browse our property listings and use the available enquiry options to express your interest. You can also contact us with the property details so we can better understand your request.",
  },
  {
    question: "How do I report a property listing concern?",
    answer:
      "Use the contact form to describe the listing and the concern. Include the property link or reference, if available, so our team can identify it more easily.",
  },
  {
    question: "Can I list my property on TALPLACE?",
    answer:
      "If you would like to discuss listing a property, send us a message with your location, property type, and preferred contact details. Our team can advise you on the next steps.",
  },
  {
    question: "How long does it take to receive a response?",
    answer:
      "Response times may vary depending on the nature of your enquiry and our team's availability. Please provide clear details so we can direct your message appropriately.",
  },
];

const initialFormData = {
  name: "",
  email: "",
  phone: "",
  subject: "General Enquiry",
  message: "",
};

const allowedSubjects = [
  "General Enquiry",
  "Property Enquiry",
  "List a Property",
  "Partnership",
  "Technical Support",
  "Report a Listing",
  "Media Enquiry",
  "Other",
];

export default function ContactPage() {
  const [formData, setFormData] = useState(initialFormData);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const updateField = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: "",
    }));

    setSubmitted(false);
    setSubmitError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    const name = formData.name.trim();
    const email = formData.email.trim();
    const message = formData.message.trim();
    const nextErrors = {};

    if (!name) {
      nextErrors.name = "Please enter your name.";
    } else if (name.length > 150) {
      nextErrors.name = "Name must not exceed 150 characters.";
    }

    if (!email) {
      nextErrors.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Please enter a valid email address.";
    } else if (email.length > 255) {
      nextErrors.email = "Email must not exceed 255 characters.";
    }

    if (formData.phone.trim().length > 40) {
      nextErrors.phone = "Phone number must not exceed 40 characters.";
    }

    if (!allowedSubjects.includes(formData.subject)) {
      nextErrors.subject = "Please select a valid enquiry type.";
    }

    if (!message) {
      nextErrors.message = "Please enter a message.";
    } else if (message.length > 10000) {
      nextErrors.message = "Message must not exceed 10,000 characters.";
    }

    setErrors(nextErrors);
    setSubmitted(false);
    setSubmitError("");

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          phone: formData.phone.trim(),
          subject: formData.subject,
          message,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "We could not submit your enquiry. Please try again."
        );
      }

      setSubmitted(true);
      setFormData({ ...initialFormData });
      setErrors({});
    } catch (error) {
      console.error("Contact form submission failed:", error);

      setSubmitError(
        error.message ||
          "Unable to connect to TALPLACE. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (hasError = false) =>
    `w-full rounded-lg border ${
      hasError
        ? "border-red-500"
        : "border-gray-200 dark:border-gray-700"
    } bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500`;

  return (
    <main className="min-h-screen bg-white text-[#111827] transition-colors duration-300 dark:bg-gray-950 dark:text-gray-100">
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-[#111827]">
        <div className="absolute inset-0 -z-10">
          <Image
            src="/house.png"
            alt="Modern residential property"
            fill
            priority
            className="object-cover opacity-25"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#111827] via-[#111827]/95 to-[#111827]/65" />
        </div>

        <div className="mx-auto grid max-w-[1600px] items-center gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-2 lg:px-12 lg:py-28 xl:px-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#C9A227]/40 bg-[#C9A227]/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#E7C85A]">
              <MessageCircle size={15} />
              We are here to help
            </span>

            <h1 className="mt-7 max-w-2xl text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Let&apos;s talk about your{" "}
              <span className="text-[#C9A227]">next move.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-gray-300 sm:text-lg">
              Whether you are searching for a property, exploring a
              partnership, or simply have a question, we would love to hear
              from you.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href="#contact-form"
                className="inline-flex items-center gap-2 rounded-lg bg-[#C9A227] px-6 py-3.5 font-semibold text-[#111827] transition hover:bg-[#dfb832]"
              >
                Send us a message
                <ArrowRight size={18} />
              </a>

              <Link
                href="/verified-properties"
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-6 py-3.5 font-semibold text-white transition hover:border-[#C9A227] hover:text-[#E7C85A]"
              >
                Browse properties
                <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="relative h-[400px] overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
              <Image
                src="/house.png"
                alt="Contemporary home and property exterior"
                fill
                className="object-cover"
                sizes="(min-width: 1024px) 550px, 100vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/80 via-transparent to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-8">
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#E7C85A]">
                  Your property journey
                </p>
                <h2 className="mt-3 max-w-md text-2xl font-bold leading-snug text-white">
                  Better conversations. More confident decisions.
                </h2>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-5 -z-10 h-32 w-32 rounded-2xl border border-[#C9A227]/40" />
          </div>
        </div>
      </section>

      {/* CONTACT OPTIONS */}
      <section className="mx-auto max-w-[1600px] px-2 py-14 sm:px-8 lg:px-12 lg:py-20 xl:px-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#A88416] dark:text-[#E7C85A]">
            How can we help?
          </p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
            Get in touch with TALPLACE
          </h2>
          <p className="mt-4 leading-7 text-gray-600 dark:text-gray-300">
            Choose the option that best describes what you need, and we will
            help you find the right next step.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {contactOptions.map((option) => {
            const Icon = option.icon;

            return (
              <div
                key={option.title}
                className="rounded-2xl border border-gray-200 p-6 transition hover:-translate-y-1 hover:border-[#C9A227]/70 hover:shadow-lg dark:border-gray-800 dark:hover:border-[#C9A227]/60 sm:p-7"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C9A227]/15 text-[#8A6B0B] dark:text-[#E7C85A]">
                  <Icon size={23} />
                </div>

                <h3 className="mt-5 text-xl font-bold">{option.title}</h3>
                <p className="mt-3 min-h-[72px] text-sm leading-7 text-gray-600 dark:text-gray-300">
                  {option.description}
                </p>

                <Link
                  href={option.href}
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#8A6B0B] transition hover:text-[#C9A227] dark:text-[#E7C85A] dark:hover:text-[#F5D976]"
                >
                  {option.action}
                  <ArrowRight size={16} />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* FORM AND CONTACT INFORMATION */}
      <section
        id="contact-form"
        className="scroll-mt-20 bg-gray-50 py-16 transition-colors duration-300 dark:bg-gray-900 sm:py-20"
      >
        <div className="mx-auto grid max-w-[1600px] gap-10 px-2 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:px-12 xl:px-20">
          {/* FORM */}
          <div className="rounded-2xl border border-gray-100 bg-white px-2 py-6 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:px-9 sm:py-9">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#A88416] dark:text-[#E7C85A]">
              Send an enquiry
            </p>
            <h2 className="mt-3 text-3xl font-bold">Write to our team</h2>
            <p className="mt-3 text-sm leading-7 text-gray-600 dark:text-gray-300">
              Complete the form below with a few details about your enquiry.
              Fields marked with * are required.
            </p>

            {submitted && (
              <div
                role="status"
                className="mt-6 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-6 text-green-800 dark:border-green-800 dark:bg-green-950/30 dark:text-green-300"
              >
                <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">
                    Enquiry submitted successfully!
                  </p>
                  <p className="mt-1">
                    Your message has been received. Thank you for contacting
                    TALPLACE.
                  </p>
                </div>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300"
              >
                {submitError}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="mt-8 space-y-5"
              noValidate
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block text-sm font-semibold"
                  >
                    Full name *
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    maxLength={150}
                    required
                    value={formData.name}
                    onChange={updateField}
                    placeholder="Your full name"
                    aria-invalid={Boolean(errors.name)}
                    className={inputClass(Boolean(errors.name))}
                  />
                  {errors.name && (
                    <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold"
                  >
                    Email address *
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={255}
                    required
                    value={formData.email}
                    onChange={updateField}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errors.email)}
                    className={inputClass(Boolean(errors.email))}
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="phone"
                    className="mb-2 block text-sm font-semibold"
                  >
                    Phone number
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={40}
                    value={formData.phone}
                    onChange={updateField}
                    placeholder="Your phone number"
                    aria-invalid={Boolean(errors.phone)}
                    className={inputClass(Boolean(errors.phone))}
                  />
                  {errors.phone && (
                    <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="subject"
                    className="mb-2 block text-sm font-semibold"
                  >
                    Enquiry type *
                  </label>
                  <select
                    id="subject"
                    name="subject"
                    required
                    value={formData.subject}
                    onChange={updateField}
                    aria-invalid={Boolean(errors.subject)}
                    className={inputClass(Boolean(errors.subject))}
                  >
                    {allowedSubjects.map((subject) => (
                      <option key={subject} value={subject}>
                        {subject}
                      </option>
                    ))}
                  </select>
                  {errors.subject && (
                    <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                      {errors.subject}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="message"
                  className="mb-2 block text-sm font-semibold"
                >
                  Your message *
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={6}
                  maxLength={10000}
                  required
                  value={formData.message}
                  onChange={updateField}
                  placeholder="Tell us how we can help..."
                  aria-invalid={Boolean(errors.message)}
                  className={`${inputClass(Boolean(errors.message))} resize-y`}
                />
                {errors.message && (
                  <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                    {errors.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#C9A227] px-6 py-4 font-semibold text-[#111827] transition hover:bg-[#dfb832] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {submitting ? "Submitting enquiry..." : "Send your message"}
                {!submitting && <Send size={17} />}
              </button>

              <p className="text-xs leading-6 text-gray-500 dark:text-gray-400">
                Your enquiry will be submitted to TALPLACE for review.
              </p>
            </form>
          </div>

          {/* CONTACT DETAILS */}
          <aside className="space-y-6">
            <div className="rounded-2xl bg-[#111827] p-7 text-white sm:p-9">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#E7C85A]">
                Contact information
              </p>
              <h2 className="mt-3 text-2xl font-bold">
                We would love to hear from you.
              </h2>
              <p className="mt-4 text-sm leading-7 text-gray-300">
                Reach out with your questions, feedback, or property-related
                enquiries.
              </p>

              <div className="mt-8 space-y-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#E7C85A]">
                    <Mail size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Email us</p>
                    <a
                      href="mailto:talplaceglobal@gmail.com"
                      className="mt-1 inline-block break-all text-sm text-gray-300 transition hover:text-[#E7C85A]"
                    >
                      talplaceglobal@gmail.com
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#E7C85A]">
                    <Clock3 size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Response times</p>
                    <p className="mt-1 text-sm leading-6 text-gray-300">
                      Response times vary by enquiry. We will aim to direct
                      your message to the appropriate team.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#E7C85A]">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Location</p>
                    <p className="mt-1 text-sm leading-6 text-gray-300">
                      Contact us for our current business address and service
                      locations.
                    </p>
                  </div>
                </div>
              </div>

              <a
                href="mailto:hello@talplace.com?subject=General%20Enquiry%20-%20TALPLACE"
                className="mt-9 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-5 py-3.5 text-sm font-semibold transition hover:border-[#C9A227] hover:text-[#E7C85A]"
              >
                Email TALPLACE
                <ArrowUpRight size={17} />
              </a>
            </div>

            <div className="rounded-2xl border border-[#C9A227]/30 bg-[#C9A227]/5 p-6 dark:bg-[#C9A227]/[0.07] sm:p-7">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C9A227]/15 text-[#8A6B0B] dark:text-[#E7C85A]">
                  <ShieldCheck size={21} />
                </div>
                <div>
                  <h3 className="font-bold">Have a property concern?</h3>
                  <p className="mt-2 text-sm leading-7 text-gray-600 dark:text-gray-300">
                    If you have questions about a listing, include its link or
                    reference in your message to help us identify the property.
                  </p>
                  <Link
                    href="/verified-properties"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#8A6B0B] hover:text-[#C9A227] dark:text-[#E7C85A] dark:hover:text-[#F5D976]"
                  >
                    View property listings
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-5 py-16 sm:px-8 lg:py-20">
        <div className="text-center">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#A88416] dark:text-[#E7C85A]">
            Frequently asked questions
          </p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
            Quick answers to common questions
          </h2>
          <p className="mt-4 leading-7 text-gray-600 dark:text-gray-300">
            Here are a few things you may want to know before contacting us.
          </p>
        </div>

        <div className="mt-10 divide-y divide-gray-200 border-y border-gray-200 dark:divide-gray-800 dark:border-gray-800">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-left font-semibold marker:content-none">
                <span>{faq.question}</span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-200 text-lg text-[#8A6B0B] transition group-open:rotate-45 group-open:border-[#C9A227] dark:border-gray-700 dark:text-[#E7C85A]">
                  +
                </span>
              </summary>
              <p className="max-w-3xl pr-8 pt-4 text-sm leading-7 text-gray-600 dark:text-gray-300">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="border-t border-gray-100 bg-gray-50 transition-colors duration-300 dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12 xl:px-20">
          <div>
            <h2 className="text-2xl font-bold">
              Ready to find your next property?
            </h2>
            <p className="mt-2 text-sm leading-7 text-gray-600 dark:text-gray-300">
              Start exploring property opportunities on TALPLACE.
            </p>
          </div>
          <Link
            href="/verified-properties"
            className="inline-flex w-fit items-center gap-2 rounded-lg bg-[#111827] px-6 py-3.5 font-semibold text-white transition hover:bg-[#273449] dark:bg-[#C9A227] dark:text-[#111827] dark:hover:bg-[#dfb832]"
          >
            Explore properties
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </main>
  );
}
