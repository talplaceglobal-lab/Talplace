
"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import AdminSidebar from "@/component/admin/AdminSidebar";
import AdminTopbar from "@/component/admin/AdminTopbar";
import { useAdmin } from "@/component/admin/AdminContext";

export default function AdminLayoutShell({ children }) {
  const pathname = usePathname();
  const { collapsed } = useAdmin();

  // Shared mobile sidebar state
  const [mobileOpen, setMobileOpen] = useState(false);

  // Render the login page without the dashboard shell.
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen w-full bg-[#eef0f4] transition-colors duration-300 dark:bg-slate-950">
      <AdminSidebar
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <div
        className={`min-h-screen min-w-0 transition-[margin,width] duration-300 ease-in-out ${
          collapsed
            ? "lg:ml-[82px] lg:w-[calc(100%-82px)]"
            : "lg:ml-60 lg:w-[calc(100%-15rem)]"
        }`}
      >
        <AdminTopbar
          onMenuClick={() => setMobileOpen(true)}
        />

        <main className="min-h-[calc(100vh-64px)] w-full min-w-0 bg-[#eef0f4] px-4 py-6 transition-colors duration-300 dark:bg-slate-950 sm:px-6 lg:px-7">
          {children}
        </main>
      </div>
    </div>
  );
}
