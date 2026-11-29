export const metadata = {
  title: "Featured Properties for Sale and Rent in Nigeria",
  description:
    "Explore featured properties for sale and rent in Nigeria on TalPlace. Discover selected houses, apartments, land and commercial properties in popular locations.",
  keywords: [
    "featured properties in Nigeria",
    "properties for sale in Nigeria",
    "houses for rent in Nigeria",
    "featured houses",
    "featured apartments",
    "land for sale",
    "TalPlace",
  ],
  openGraph: {
    type: "website",
    title: "Featured Properties for Sale and Rent in Nigeria",
    description:
      "Browse featured houses, apartments, land and commercial properties for sale and rent across Nigeria on TalPlace.",
  },
  twitter: {
    card: "summary",
    title: "Featured Properties in Nigeria",
    description:
      "Discover selected properties for sale and rent across Nigeria on TalPlace.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function FeaturedPropertiesLayout({ children }) {
  return children;
}
