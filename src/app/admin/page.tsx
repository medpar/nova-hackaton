import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminApp } from "@/components/admin/shell";
import type { AdminCopy } from "@/components/admin/kit";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Orbit admin" };

export default function AdminPage() {
  const copy = store.copy() as { admin_ui: AdminCopy };
  return (
    <Suspense>
      <AdminApp copy={copy.admin_ui} />
    </Suspense>
  );
}
