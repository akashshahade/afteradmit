import { BadgeCheck } from "lucide-react";

import { cn } from "@/lib/utils";

export function VerifiedMark({ className }: { className?: string }) {
  return <BadgeCheck className={cn("size-3.5 shrink-0 text-success", className)} aria-label="Verified" />;
}
