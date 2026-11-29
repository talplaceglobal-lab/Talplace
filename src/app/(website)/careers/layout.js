export const metadata = {
  title: "Careers at TalPlace | Jobs and Internships",
  description:
    "Explore career opportunities at TalPlace, including jobs and internships. Discover opportunities to contribute to real estate technology and help improve property services in Nigeria.",
  keywords: [
    "TalPlace careers",
    "jobs at TalPlace",
    "real estate jobs in Nigeria",
    "property technology careers",
    "internships in Nigeria",
    "real estate internships",
  ],
  openGraph: {
    type: "website",
    title: "Careers at TalPlace",
    description:
      "Discover job and internship opportunities at TalPlace and help shape the future of real estate technology in Nigeria.",
  },
  twitter: {
    card: "summary",
    title: "Careers at TalPlace",
    description:
      "Explore jobs and internship opportunities with TalPlace.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function CareersLayout({ children }) {
  return children;
}
