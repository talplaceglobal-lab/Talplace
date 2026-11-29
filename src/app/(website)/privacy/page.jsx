
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  LockKeyhole,
  Eye,
  Mail,
} from "lucide-react";

const sections = [
  {
    id: "information",
    title: "1. Information We May Collect",
    content: [
      "Depending on the features you use, TALPLACE may collect information you provide directly, such as your name, email address, phone number, account details, enquiries, and messages sent through the platform.",
      "Property listing information may include property descriptions, photographs, locations, prices, and contact details supplied by the relevant listing provider.",
      "When you use the website, technical information such as your browser type, device information, IP address, and website usage data may be processed where applicable.",
      "Only describe information that TALPLACE actually collects or processes. Do not enable additional data collection without an appropriate purpose and lawful basis.",
    ],
  },
  {
    id: "use",
    title: "2. How We Use Information",
    content: [
      "Information may be used to operate and maintain the platform, display property listings, respond to enquiries, provide customer support, and manage accounts where those features are available.",
      "Where applicable, information may also be used to protect platform security, investigate suspected fraud, resolve disputes, maintain records, and meet legal obligations.",
      "We will identify the appropriate lawful basis for each processing purpose and obtain consent where required by applicable law.",
    ],
  },
  {
    id: "sharing",
    title: "3. How Information May Be Shared",
    content: [
      "Information may be shared with a property agent or listing provider when necessary to respond to an enquiry or provide a requested service.",
      "Where needed, information may be processed by service providers that support website hosting, communications, security, or other platform operations, subject to appropriate safeguards.",
      "Information may also be disclosed where required by law or through a valid legal process.",
      "TALPLACE should not sell personal information or share it for unrelated purposes without an appropriate legal basis and any required consent.",
    ],
  },
  {
    id: "security",
    title: "4. Data Security",
    content: [
      "TALPLACE should implement appropriate technical and organisational measures to protect personal information against unauthorised access, loss, misuse, alteration, or disclosure.",
      "No online system can be guaranteed completely secure. Users should protect their account credentials and avoid sending passwords, PINs, or one-time verification codes through enquiries.",
      "Any suspected personal-data breach should be assessed and handled in accordance with applicable legal requirements.",
    ],
  },
  {
    id: "retention",
    title: "5. Data Retention",
    content: [
      "Personal information should be kept only for as long as necessary for the purposes for which it was collected, unless a longer period is required or permitted by law.",
      "Retention periods may vary depending on the type of information, the service provided, security needs, dispute resolution, and applicable recordkeeping requirements.",
    ],
  },
  {
    id: "rights",
    title: "6. Your Privacy Rights",
    content: [
      "Subject to applicable law, you may have rights to request access to your personal information, correct inaccurate information, request deletion, object to certain processing, or request restriction of processing.",
      "You may also have the right to withdraw consent where processing relies on consent. Withdrawal does not affect the lawfulness of processing carried out before withdrawal.",
      "Some requests may be subject to legal exceptions or identity verification. Contact TALPLACE to ask how to submit a privacy request.",
    ],
  },
  {
    id: "cookies",
    title: "7. Cookies and Similar Technologies",
    content: [
      "The website may use cookies or similar technologies to support essential functionality, remember preferences, understand website usage, or provide other features.",
      "Any non-essential cookies or tracking technologies should be used in accordance with applicable law and any consent requirements. The website should provide appropriate controls where required.",
    ],
  },
  {
    id: "third-parties",
    title: "8. Third-Party Websites",
    content: [
      "TALPLACE may link to external websites or services. Those third parties operate under their own privacy practices, which may differ from ours.",
      "Review the relevant third-party privacy policy before providing personal information through an external website.",
    ],
  },
  {
    id: "children",
    title: "9. Children's Privacy",
    content: [
      "TALPLACE is intended for people who are legally permitted to use the relevant property services.",
      "If you believe a child has provided personal information inappropriately, contact TALPLACE so the situation can be assessed and handled in accordance with applicable law.",
    ],
  },
  {
    id: "changes",
    title: "10. Changes to This Policy",
    content: [
      "This Privacy Policy may be updated when our services, data practices, or legal obligations change.",
      "The latest version will be published on this page with its revision date. Significant changes will be communicated where required by law.",
    ],
  },
  {
    id: "contact",
    title: "11. Contact and Privacy Requests",
    content: [
      "For questions about this policy, requests concerning your personal information, or privacy concerns, contact TALPLACE through the official contact page.",
      "Before publishing this policy, TALPLACE should provide a monitored privacy contact address or other reliable contact channel and identify any applicable data-protection contact or representative.",
    ],
  },
];

export default function PrivacyPage() {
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
              <ShieldCheck size={20} />
              YOUR PRIVACY MATTERS
            </div>

            <h1 className="mt-7 text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
              Privacy
              <span className="block text-[#D6B347]">Policy</span>
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-gray-300">
              Learn how TALPLACE may collect, use, protect, and share
              personal information when you use our property platform.
            </p>

            <p className="mt-5 text-sm text-gray-400">
              Last updated: October 10, 2026
            </p>
          </div>
        </div>
      </section>

      {/* Privacy Content */}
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
              <LockKeyhole
                size={25}
                className="text-[#96730F] dark:text-[#E7C85A]"
              />
              <p className="mt-3 text-sm leading-6 text-gray-700 dark:text-gray-300">
                Never share your password, banking PIN, or one-time
                verification code through a property enquiry.
              </p>
            </div>
          </aside>

          {/* Main Content */}
          <div className="space-y-5">
            {/* Introduction */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 transition-colors duration-300 dark:border-gray-800 dark:bg-gray-900 sm:p-9">
              <div className="flex items-center gap-3">
                <Eye
                  size={24}
                  className="text-[#A88416] dark:text-[#E7C85A]"
                />
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  Our Approach to Privacy
                </h2>
              </div>

              <p className="mt-4 leading-8 text-gray-600 dark:text-gray-300">
                TALPLACE aims to handle personal information
                responsibly and transparently. This policy describes
                the intended privacy practices of the platform.
                Actual practices must match the features, systems,
                and service providers TALPLACE uses.
              </p>
            </div>

            {/* Policy Sections */}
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

            {/* Contact */}
            <div className="rounded-2xl border border-[#C9A227]/30 bg-[#F8F5EB] p-6 transition-colors duration-300 dark:bg-gray-900 sm:p-8">
              <div className="flex items-start gap-4">
                <Mail
                  size={26}
                  className="mt-1 shrink-0 text-[#96730F] dark:text-[#E7C85A]"
                />

                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                    Have a privacy question?
                  </h2>

                  <p className="mt-2 leading-7 text-gray-600 dark:text-gray-300">
                    Contact our team if you have questions about
                    your information or wish to make a privacy request.
                  </p>

                  <Link
                    href="/contact"
                    className="mt-4 inline-flex items-center gap-2 font-bold text-[#85660D] transition hover:gap-3 dark:text-[#E7C85A]"
                  >
                    Contact TALPLACE
                    <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>

            {/* Related Pages */}
            <div className="flex flex-wrap gap-4 pt-3">
              <Link
                href="/terms"
                className="inline-flex items-center gap-2 rounded-xl bg-[#111827] px-5 py-3 font-semibold text-white transition hover:bg-gray-700 dark:bg-[#C9A227] dark:text-gray-950 dark:hover:bg-[#E7C85A]"
              >
                Read Terms of Use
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

