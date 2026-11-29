export const metadata = {
  title: "New Property Listings in Nigeria",
  description:
    "Discover new property listings in Nigeria on TalPlace. Browse recently added houses, apartments, land and commercial properties for sale or rent across popular locations.",
  keywords: [
    "new property listings in Nigeria",
    "new houses for sale",
    "new houses for rent",
    "recent property listings",
    "new apartments in Nigeria",
    "land for sale in Nigeria",
    "TalPlace",
  ],
  openGraph: {
    type: "website",
    title: "New Property Listings in Nigeria",
    description:
      "Explore recently added houses, apartments, land and commercial properties for sale and rent across Nigeria on TalPlace.",
  },
  twitter: {
    card: "summary",
    title: "New Property Listings in Nigeria",
    description:
      "Find recently added properties for sale and rent across Nigeria on TalPlace.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function NewListingsLayout({ children }) {
  return children;
}
