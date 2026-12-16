import { Suspense } from "react";
import SearchAlumni from "@/components/features/alumni/SearchAlumni";

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAFAFA] py-24 px-4 text-center text-sm text-zinc-500">
          Loading alumni directory...
        </div>
      }
    >
      <SearchAlumni />
    </Suspense>
  );
}
