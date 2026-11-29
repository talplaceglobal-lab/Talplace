
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Scale,
  ShieldCheck,
  FileText,
  Mail,
} from "lucide-react";

const sections = [
  {
    id: "acceptance",
    title: "1. Acceptance of Terms",
    content: [
      "These Terms of Use govern your access to and use of the TALPLACE website and its related services.",
      "By accessing or using TALPLACE, you agree to comply with these terms. If you do not agree, please discontinue use of the platform.",
    ],
  },
  {
    id: "about",
    title: "2. About TALPLACE",
    content: [
      "TALPLACE is a property platform designed to help users discover property opportunities and access related information.",
      "Unless expressly agreed otherwise in a separate written agreement, a listing on TALPLACE should not be treated as a guarantee of ownership, availability, property condition, or the authority of the person advertising it.",
    ],
  },
  {
    id: "accounts",
    title: "3. User Accounts",
    content: [
      "Where account registration is available, you must provide accurate information and keep your account details up to date.",
      "You are responsible for protecting your login credentials and for activity carried out through your account, subject to applicable law.",
      "Notify TALPLACE promptly if you suspect unauthorised access to your account.",
    ],
  },
  {
    id: "listings",
    title: "4. Property Listings and Enquiries",
    content: [
      "Property information may be provided by agents, owners, developers, or other third parties. Information should be independently checked before you make a property decision.",
      "Users should verify ownership, title documents, property availability, prices, fees, and the authority of the relevant property representative before paying or signing an agreement.",
      "TALPLACE does not guarantee a property transaction or the accuracy of every third-party listing unless expressly stated in a separate written commitment.",
    ],
  },
  {
    id: "conduct",
    title: "5. Acceptable Use",
    content: [
      "You must not use TALPLACE to publish fraudulent listings, impersonate another person, mislead users, distribute unlawful content, or engage in scams.",
      "You must not attempt to disrupt the platform, access restricted systems without permission, or misuse another user's personal information.",
      "TALPLACE may investigate suspected misuse and take appropriate action, subject to applicable law and any relevant agreements.",
    ],
  },
  {
    id: "payments",
    title: "6. Property Payments and Fees",
    content: [
      "Confirm the amount, purpose, recipient, and payment terms for any property transaction before transferring money.",
      "Any platform fees, agent fees, deposits, rent, or purchase payments must be clearly communicated by the relevant party. Do not assume that a listing price includes every applicable charge.",
      "Keep payment receipts and written records of agreements. Do not rely solely on an online listing as proof of ownership or entitlement to receive payment.",
    ],
  },
  {
    id: "third-parties",
    title: "7. Third-Party Services",
    content: [
      "TALPLACE may provide links or information relating to third-party websites, agents, or service providers.",
      "Third parties may operate under their own terms and privacy policies. Review those policies and verify their identity before sharing information or entering into an agreement.",
    ],
  },
  {
    id: "disclaimer",
    title: "8. Disclaimers and Liability",
    content: [
      "To the extent permitted by applicable law, TALPLACE does not warrant that the platform will always be available, uninterrupted, or free from errors.",
      "Nothing in these terms excludes or limits a right, warranty, or liability that cannot lawfully be excluded or limited. Any limitation of liability must be interpreted subject to applicable law.",
      "Users remain responsible for carrying out appropriate checks and obtaining independent legal or professional advice where necessary.",
    ],
  },
  {
    id: "termination",
    title: "9. Suspension and Termination",
    content: [
      "Where permitted by law and applicable agreements, TALPLACE may restrict access to the platform or suspend an account if there are reasonable grounds to suspect fraud, abuse, security risks, or a breach of these terms.",
      "Where appropriate, users may contact TALPLACE to request clarification or review of an account restriction.",
    ],
  },
  {
    id: "changes",
    title: "10. Changes to These Terms",
    content: [
      "TALPLACE may update these terms when its services, operational practices, or legal requirements change.",
      "The revised terms will be published on this page with an updated revision date. Where required by law, significant changes will be communicated through an appropriate notice or consent process.",
    ],
  },
  {
    id: "law",
    title: "11. Governing Law",
    content: [
      "These terms are subject to the applicable laws of Nigeria, to the extent relevant and legally permissible. Any dispute will be handled by a court or other dispute-resolution body with appropriate jurisdiction.",
    ],
  },
];

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#F7F8FA] text-[#111827] transition-colors duration-300 dark:bg-gray-950 dark:text-gray-100">
      {/* Hero */}
      <section className="bg-[#111827] text-white dark:bg-gray-900">
        <div className="mx-auto px-5 py-16 sm:px-8 sm:py-20 lg:px-23">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-300 transition hover:text-[#E7B63F]"
          >
            <ArrowLeft size={18} />
            Back to Home
          </Link>

          <div className="mt-10 max-w-3xl">
            <div className="inline-flex items-center gap-3 rounded-full border border-[#C9A227]/40 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-[#E3C66B]">
              <Scale size={20} />
              LEGAL INFORMATION
            </div>

            <h1 className="mt-7 text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
              Terms of
              <span className="block text-[#D6B347]">Use</span>
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-gray-300">
              Please review the rules and responsibilities that apply
              when using TALPLACE and exploring property opportunities
              through our platform.
            </p>

            <p className="mt-5 text-sm text-gray-400">
              Last updated: October 10, 2026
            </p>
          </div>
        </div>
      </section>

      {/* Terms Content */}
      <section className="mx-auto px-5 py-12 sm:px-8 sm:py-16 lg:px-23">
        <div className="grid items-start gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
          {/* Sidebar */}
          <aside className="rounded-2xl border border-gray-200 bg-white p-6 transition-colors duration-300 dark:border-gray-800 dark:bg-gray-900 lg:sticky lg:top-8">
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
              On this page
            </h2>

            <nav className="mt-4 space-y-1">
              {sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="block rounded-lg px-3 py-2 text-sm leading-6 text-gray-600 transition hover:bg-[#F8F1D9] hover:text-[#795D0B] dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-[#E7C85A]"
                >
                  {section.title}
                </a>
              ))}
            </nav>

            <div className="mt-6 rounded-xl bg-[#F8F5EB] p-4 dark:bg-gray-800">
              <ShieldCheck size={25} className="text-[#96730F] dark:text-[#E7C85A]" />
              <p className="mt-3 text-sm leading-6 text-gray-700 dark:text-gray-300">
                Always verify property information and review
                agreements before making a commitment.
              </p>
            </div>
          </aside>

          {/* Main Content */}
          <div className="space-y-5">
            {/* Introduction */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 transition-colors duration-300 dark:border-gray-800 dark:bg-gray-900 sm:p-9">
              <div className="flex items-center gap-3">
                <FileText size={24} className="text-[#A88416] dark:text-[#E7C85A]" />
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  Introduction
                </h2>
              </div>

              <p className="mt-4 leading-8 text-gray-600 dark:text-gray-300">
                These terms explain the conditions for using TALPLACE.
                Please read them carefully, particularly the sections
                on property listings, user conduct, payments, and
                liability.
              </p>
            </div>

            {/* Terms Sections */}
            {sections.map((section) => (
              <article
                key={section.id}
                id={section.id}
                className="scroll-mt-8 rounded-2xl border border-gray-200 bg-white p-6 transition-colors duration-300 dark:border-gray-800 dark:bg-gray-900 sm:p-9"
              >
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 sm:text-2xl">
                  {section.title}
                </h2>

                <div className="mt-4 space-y-4">
                  {section.content.map((paragraph, index) => (
                    <p
                      key={index}
                      className="text-base leading-8 text-gray-600 dark:text-gray-300"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </article>
            ))}

            {/* Contact Support */}
            <div className="rounded-2xl border border-[#C9A227]/30 bg-[#F8F5EB] p-6 transition-colors duration-300 dark:bg-gray-900 sm:p-8">
              <div className="flex items-start gap-4">
                <Mail
                  size={26}
                  className="mt-1 shrink-0 text-[#96730F] dark:text-[#E7C85A]"
                />

                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                    Questions about these terms?
                  </h2>

                  <p className="mt-2 leading-7 text-gray-600 dark:text-gray-300">
                    Contact the TALPLACE team if you need clarification
                    about these terms or your use of the platform.
                  </p>

                  <Link
                    href="/contact"
                    className="mt-4 inline-flex items-center gap-2 font-bold text-[#85660D] transition hover:gap-3 dark:text-[#E7C85A]"
                  >
                    Contact Support
                    <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>

            {/* Related Pages */}
            <div className="flex flex-wrap gap-4 pt-3">
              <Link
                href="/privacy"
                className="inline-flex items-center gap-2 rounded-xl bg-[#111827] px-5 py-3 font-semibold text-white transition hover:bg-gray-700 dark:bg-[#C9A227] dark:text-gray-950 dark:hover:bg-[#E7C85A]"
              >
                Read Privacy Policy
                <ArrowRight size={18} />
              </Link>

              <Link
                href="/help-center"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 font-semibold text-gray-800 transition hover:border-[#C9A227] hover:text-[#85660D] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-[#C9A227] dark:hover:text-[#E7C85A]"
              >
                Visit Help Center
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

