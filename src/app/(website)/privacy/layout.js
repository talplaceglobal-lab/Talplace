export const metadata = {
  title: "Privacy Policy | TalPlace",
  description:
    "Read the TalPlace Privacy Policy to understand how personal information is collected, used, stored and shared when you use our Nigerian real estate platform.",
  openGraph: {
    type: "website",
    title: "TalPlace Privacy Policy",
    description:
      "Learn how TalPlace handles personal information and protects privacy across its real estate platform.",
  },
  twitter: {
    card: "summary",
    title: "TalPlace Privacy Policy",
    description:
      "Read how TalPlace collects, uses and protects personal information.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function PrivacyLayout({ children }) {
  return children;
}
