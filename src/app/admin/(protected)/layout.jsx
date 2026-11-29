"use client";

import { usePathname } from "next/navigation";
import { AdminProvider } from "@/component/admin/AdminContext";
import AdminLayoutShell from "@/component/admin/AdminLayoutShell";
import AdminAuthGuard from "@/component/admin/AdminAuthGuard";

export default function AdminLayout({ children }) {
  const pathname = usePathname();

  // The login page must remain accessible without an existing session.
  if (pathname === "/admin/login") {
    return children;
  }

  return (
    <AdminAuthGuard>
      <AdminProvider>
        <AdminLayoutShell>{children}</AdminLayoutShell>
      </AdminProvider>
    </AdminAuthGuard>
  );
}