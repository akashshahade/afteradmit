import { Suspense } from "react";

import { LogoLoader } from "@/components/brand/logo";
import UniversityDetailPage from "./university-detail";

export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={<LogoLoader className="min-h-[40vh]" />}>
      <UniversityDetailPage />
    </Suspense>
  );
}
