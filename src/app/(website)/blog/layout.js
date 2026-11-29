export const metadata = {
  title: "Nigeria Real Estate Blog | Property Tips and Guides",
  description:
    "Read the latest real estate guides and practical advice on buying, selling, renting and investing in property in Nigeria. Get property insights from TalPlace.",
  keywords: [
    "Nigeria real estate blog",
    "property tips Nigeria",
    "buying property in Nigeria",
    "selling property in Nigeria",
    "renting property in Nigeria",
    "real estate investment Nigeria",
    "property guides",
  ],
  openGraph: {
    type: "website",
    title: "TalPlace Real Estate Blog",
    description:
      "Explore property guides, real estate insights and practical advice for buyers, sellers, renters and investors in Nigeria.",
  },
  twitter: {
    card: "summary",
    title: "TalPlace Real Estate Blog",
    description:
      "Read property guides and real estate insights for Nigeria on TalPlace.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function BlogLayout({ children }) {
  return children;
}
