export const metadata = {
  title: "Terms of Use | TalPlace",
  description:
    "Read the TalPlace Terms of Use covering user accounts, property listings, enquiries, platform responsibilities and the conditions for using our Nigerian real estate platform.",
  openGraph: {
    type: "website",
    title: "TalPlace Terms of Use",
    description:
      "Understand the terms and conditions governing access to and use of the TalPlace real estate platform.",
  },
  twitter: {
    card: "summary",
    title: "TalPlace Terms of Use",
    description:
      "Review the rules and conditions for using TalPlace.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function TermsLayout({ children }) {
  return children;
}
