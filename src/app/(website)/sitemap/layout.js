export const metadata = {
  title: "Website Sitemap",
  description:
    "Navigate TalPlace with our website sitemap. Find property listings, company and agent directories, help resources, contact information and legal policies.",
  openGraph: {
    type: "website",
    title: "TalPlace Website Sitemap",
    description:
      "Find your way around TalPlace, including property listings, agent and company directories, help resources and legal information.",
  },
  twitter: {
    card: "summary",
    title: "TalPlace Website Sitemap",
    description:
      "Navigate TalPlace and find property listings, help resources, directories and important website pages.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function SitemapLayout({ children }) {
  return children;
}
