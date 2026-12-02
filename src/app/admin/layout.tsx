import { Suspense } from "react";

import { LogoLoader } from "@/components/brand/logo";
import { AdminFrame } from "./admin-frame";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<LogoLoader fill />}>
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}
