export const metadata = {
  title: "Properties for Sale and Rent in Nigeria",
  description:
    "Find houses, apartments, land and commercial properties for sale or rent across Nigeria. Explore property listings and connect with owners and verified real estate agents on TalPlace.",
  keywords: [
    "properties for sale in Nigeria",
    "houses for rent in Nigeria",
    "land for sale in Nigeria",
    "apartments for rent in Nigeria",
    "commercial properties Nigeria",
    "buy property in Nigeria",
    "rent property in Nigeria",
    "real estate Nigeria",
  ],
  openGraph: {
    type: "website",
    title: "Properties for Sale and Rent in Nigeria | TalPlace",
    description:
      "Explore houses, apartments, land and commercial properties for sale or rent across Nigeria on TalPlace.",
  },
  twitter: {
    card: "summary",
    title: "Properties for Sale and Rent in Nigeria | TalPlace",
    description:
      "Discover property listings across Nigeria and connect with owners and verified agents on TalPlace.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function PropertiesLayout({ children }) {
  return children;
}
