export const metadata = {
  title: "Real Estate Companies in Nigeria",
  description:
    "Discover real estate companies in Nigeria on TalPlace. Explore company profiles, property listings and services, and connect with property businesses.",
  keywords: [
    "real estate companies in Nigeria",
    "property companies",
    "real estate firms",
    "property developers in Nigeria",
    "property listings",
    "TalPlace companies",
  ],
  openGraph: {
    type: "website",
    title: "Real Estate Companies in Nigeria",
    description:
      "Explore real estate company profiles, property listings and services across Nigeria on TalPlace.",
  },
  twitter: {
    card: "summary",
    title: "Real Estate Companies in Nigeria",
    description:
      "Discover property companies and real estate businesses across Nigeria on TalPlace.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function CompaniesLayout({ children }) {
  return children;
}
