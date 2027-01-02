import { Suspense } from "react";
import InstitutionPage from "@/components/features/institution/InstitutionPage";

export const metadata = {
  title: "About Institution | Dual Campus Profile & Governance | Alumni Network",
  description:
    "Explore Savitri Bai Phule Government Polytechnic Azamgarh and Government Polytechnic Bhilihili Tarwa: administration, departments, facilities, and leadership.",
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#EBE7E2] py-24 px-4 text-center text-sm text-slate-600">
          Loading campus profile...
        </div>
      }
    >
      <InstitutionPage />
    </Suspense>
  );
}
