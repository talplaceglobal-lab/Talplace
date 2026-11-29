
"use client";

import Link from "next/link";
import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaXTwitter,
} from "react-icons/fa6";
import { FiArrowUpRight } from "react-icons/fi";

const exploreLinks = [
  { label: "Home", href: "/" },
  { label: "Properties for Rent", href: "/properties?listingType=rent" },
  { label: "Properties for Sale", href: "/properties?listingType=sale" },
  { label: "Short Let", href: "/properties?listingType=short-let" },
  { label: "Land & Plots", href: "/properties?type=land" },
  { label: "Commercial Properties", href: "/properties?type=commercial" },
  { label: "New Listings", href: "/new-listings" },
];

const companyLinks = [
  { label: "About Us", href: "/about" },
  { label: "Careers", href: "/careers" },
  { label: "Blog", href: "/blog" },
  { label: "Press", href: "/press" },
  { label: "Contact Us", href: "/contact" },
  { label: "Become an Agent", href: "/become-agent" },
];

const resourceLinks = [
  { label: "Help Center", href: "/help-center" },
  { label: "Safety Tips", href: "/help-center#safety-trust" },
  { label: "How It Works", href: "/help-center#how-talplace-works" },
  { label: "Terms of Use", href: "/help-center#terms-of-use" },
  { label: "Privacy Policy", href: "/help-center#privacy-policy" },
];

const socials = [
  { icon: FaFacebookF, label: "Facebook", href: "#" },
  { icon: FaInstagram, label: "Instagram", href: "#" },
  { icon: FaXTwitter, label: "X", href: "#" },
  { icon: FaLinkedinIn, label: "LinkedIn", href: "#" },
];

function FooterLinkGroup({ title, links }) {
  return (
    <div>
      <h3 className="mb-6 text-base font-semibold text-white sm:text-lg">
        {title}
      </h3>

      <ul className="space-y-4">
        {links.map((link) => (
          <li key={link.label}>
            <Link
              href={link.href}
              className="group inline-flex items-center gap-1 text-sm text-slate-300 transition-colors duration-200 hover:text-[#D6B45A] sm:text-base"
            >
              {link.label}
              <FiArrowUpRight
                size={14}
                className="opacity-0 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="relative isolate mt-16 pb-23 lg:pb-2 overflow-hidden bg-[#061B35] text-white">

      {/* FULL FOOTER BACKGROUND IMAGE */}
      <div className="pointer-events-none absolute inset-0 -z-20">
        <img
          src="/footer-property.png"
          alt=""
          className="h-full w-full object-cover object-top"
        />
      </div>

      {/* PROGRESSIVE DEEP BLUE OVERLAY */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#061B35]/20 via-[#061B35]/65 via-[30%] to-[#061B35] to-[75%]" />

      {/* Additional blue shading for readability */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#061B35]/45 via-transparent to-[#061B35]/40" />

      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">

        {/* TOP CALL TO ACTION */}
        {/* TOP CALL TO ACTION */}
        <div className="flex min-h-[260px] items-center py-10 sm:min-h-[290px] lg:min-h-[320px]">

          <div className="w-full max-w-4xl rounded-xl border border-white/15 bg-[#061B35]/60 p-5 shadow-2xl backdrop-blur-md sm:p-7 lg:p-8">

            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#D6B45A] sm:text-xs">
              Your property journey starts here
            </p>

            <h2 className="text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
              Talk to an Expert Realtor Today.
            </h2>

            <p className="mt-3 max-w-3xl text-xs leading-6 text-slate-200 sm:text-sm sm:leading-7">
              Schedule a consultation with one of our real estate specialists
              and take the first step towards finding your dream home or
              investment property.
            </p>

            <Link
              href="/contact"
              className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#D6B45A] px-5 py-3 text-xs font-bold text-[#061B35] transition-all duration-300 hover:bg-white sm:text-sm"
            >
              Get in Touch
              <FiArrowUpRight size={16} />
            </Link>

          </div>
        </div>

        {/* ABOUT AND ALL FOOTER LINKS */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 border-b border-white/15 py-14 sm:gap-x-10 sm:py-16 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-12 lg:py-16">

          {/* ABOUT US */}
          <div className="col-span-2 max-w-md lg:col-span-1">

            <Link href="/" className="inline-flex">
              <img
                src="/logo1.png"
                alt="TalPlace"
                className="h-14 w-auto object-contain"
              />
            </Link>

            <h3 className="mb-4 mt-7 text-base font-semibold text-white sm:text-lg">
              About Us
            </h3>

            <p className="text-sm leading-7 text-slate-300 sm:text-base">
              TalPlace is your trusted real estate marketplace
              for discovering properties across Nigeria. We connect
              individuals, property owners, agents, and businesses
              with exceptional real estate opportunities.
              Whether you are renting, buying, selling, or investing,
              we make your property journey simpler.
            </p>

           
          </div>

          {/* EXPLORE PROPERTIES */}
          <div className="hidden lg:block">
            <FooterLinkGroup
              title="Explore Properties"
              links={exploreLinks}
            />
          </div>

          {/* COMPANY */}
          <FooterLinkGroup
            title="Company"
            links={companyLinks}
          />

          {/* RESOURCES */}
          <FooterLinkGroup
            title="Resources"
            links={resourceLinks}
          />

        </div>

        {/* SOCIAL MEDIA */}
        <div className="flex flex-col items-center py-10 sm:py-12">

          <p className="mb-5 text-sm font-semibold text-slate-300 sm:text-base">
            Follow Us
          </p>

          <div className="flex items-center gap-4">
            {socials.map(({ icon: Icon, label, href }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#061B35]/40 text-white transition-all duration-300 hover:border-[#D6B45A] hover:bg-[#D6B45A] hover:text-[#061B35]"
              >
                <Icon size={17} />
              </a>
            ))}
          </div>

        </div>

        {/* BOTTOM BAR */}
        <div className="flex flex-col gap-5 border-t border-white/15 py-7 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <Link
              href="/terms"
              className="text-xs text-slate-400 transition hover:text-[#D6B45A] sm:text-sm"
            >
              Terms & Conditions
            </Link>

            <Link
              href="/privacy"
              className="text-xs text-slate-400 transition hover:text-[#D6B45A] sm:text-sm"
            >
              Privacy Policy
            </Link>

            <Link
              href="/sitemap"
              className="text-xs text-slate-400 transition hover:text-[#D6B45A] sm:text-sm"
            >
              Sitemap
            </Link>
          </div>

          <p className="text-xs text-slate-400 sm:text-sm">
            © {new Date().getFullYear()} TalPlace. All Rights Reserved.
          </p>

        </div>

      </div>
    </footer>
  );
}
