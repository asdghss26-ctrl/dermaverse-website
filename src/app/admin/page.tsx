import AdminDashboard from "@/components/admin/AdminDashboard";
import { services } from "@/data/services";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Doctor dashboard",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminDashboard titles={["General Consultation", ...services.map((s) => s.title)]} />;
}
