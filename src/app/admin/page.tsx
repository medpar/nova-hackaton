import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLogin } from "@/components/admin/login";
import { AdminApp } from "@/components/admin/shell";
import type { AdminCopy } from "@/components/admin/kit";
import { adminAllowed } from "@/lib/auth";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Orbit admin" };

export default async function AdminPage() {
  if (!(await adminAllowed())) return <AdminLogin />;
  const copy = store.copy() as { admin_ui: AdminCopy };
  return (
    <Suspense>
      <AdminApp copy={copy.admin_ui} />
    </Suspense>
  );
}
