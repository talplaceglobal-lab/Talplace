"use client";


import { useEffect } from "react";
import { usePathname } from "next/navigation";
import LiveSupportChat from "@/component/support/LiveSupportChat";
import Footer from "../../component/layout/Footer";
import Navbar from "../../component/layout/Navbar";

export default function MainLayout({ children }) {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [pathname]);

  const isCompanyStorefront = pathname?.startsWith("/companies/");

  return (
    <>
      {!isCompanyStorefront && <Navbar />}

      <main className={isCompanyStorefront ? "" : "pt-[68px] lg:pt-[130px]"}>
        {children}
      </main>

      <LiveSupportChat />

      {!isCompanyStorefront && <Footer />}
    </>
  );
}

