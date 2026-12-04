
import { Poppins } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "./ThemeProvider";
import { MessageProvider } from "./messages/MessageContext";
import { CallProvider } from "./calls/CallContext";



const poppins = Poppins({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-poppins",
  weight: ["400", "500", "600", "700"],
});

export const metadata = {
  title: {
    default: "TalPlace | Find Properties for Sale and Rent in Nigeria",
    template: "%s | TalPlace",
  },
  description:
    "Discover properties for sale and rent in Nigeria on TalPlace. Explore houses, apartments, land and commercial properties, and connect with property owners and verified agents.",
  keywords: [
    "real estate Nigeria",
    "properties for sale in Nigeria",
    "houses for rent in Nigeria",
    "property listings Nigeria",
    "land for sale Nigeria",
    "apartments for rent",
    "TalPlace",
  ],
  applicationName: "TalPlace",
  openGraph: {
    type: "website",
    siteName: "TalPlace",
    title: "TalPlace | Find Properties for Sale and Rent in Nigeria",
    description:
      "Discover houses, apartments, land and commercial properties for sale and rent across Nigeria on TalPlace.",
    locale: "en_NG",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "TalPlace - Find Properties for Sale and Rent in Nigeria",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "TalPlace | Find Properties for Sale and Rent in Nigeria",
    description:
      "Discover houses, apartments, land and commercial properties for sale and rent across Nigeria on TalPlace.",
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={poppins.className}>
        <ThemeProvider>
          <MessageProvider>
            <CallProvider>
              {children}
            </CallProvider>
          </MessageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}


