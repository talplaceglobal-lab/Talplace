export const metadata = {
  title: "About TalPlace | Nigeria Real Estate Platform",
  description:
    "Learn about TalPlace, a Nigerian real estate platform connecting property seekers, owners, companies and agents. Discover our mission and commitment to a more transparent property market.",
  keywords: [
    "about TalPlace",
    "TalPlace Nigeria",
    "Nigerian real estate platform",
    "property marketplace Nigeria",
    "real estate technology Nigeria",
    "property buyers and sellers",
  ],
  openGraph: {
    type: "website",
    title: "About TalPlace",
    description:
      "Discover TalPlace, our mission and how we connect property seekers with owners, companies and real estate agents across Nigeria.",
  },
  twitter: {
    card: "summary",
    title: "About TalPlace",
    description:
      "Learn about TalPlace and our mission to improve property discovery and real estate connections in Nigeria.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function AboutLayout({ children }) {
  return children;
}
