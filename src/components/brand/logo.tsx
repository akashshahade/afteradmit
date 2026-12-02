import { useId } from "react";

import { cn } from "@/lib/utils";

export function LogoLoader({ className, fill }: { className?: string; fill?: boolean }) {
  const clipId = useId().replace(/:/g, "");
  return (
    <div className={cn(fill ? "grid min-h-dvh place-items-center bg-white" : "grid place-items-center", className)} role="status" aria-label="Loading">
      <svg viewBox="0 0 32 32" className="size-14" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#FF4500" />
        <g clipPath={`url(#${clipId})`}>
          <path className="aa-chevron" d="M8 10.5h5.2l3.3 5.5-3.3 5.5H8l3.3-5.5L8 10.5Z" fill="#fff" fillOpacity="0.55" />
          <path className="aa-chevron aa-chevron-b" d="M14.6 10.5h5.2l3.3 5.5-3.3 5.5h-5.2l3.3-5.5-3.3-5.5Z" fill="#fff" />
        </g>
        <defs>
          <clipPath id={clipId}>
            <rect width="32" height="32" rx="8" />
          </clipPath>
        </defs>
      </svg>
      <style>{`
        .aa-chevron { transform-box: fill-box; transform-origin: center; animation: aa-chevron-slide 1.15s ease-in-out infinite; }
        .aa-chevron-b { animation-delay: 0.12s; }
        @keyframes aa-chevron-slide {
          0%, 100% { transform: translateX(-1.4px); }
          50% { transform: translateX(2.6px); }
        }
      `}</style>
    </div>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#FF4500" />
      <path d="M8 10.5h5.2l3.3 5.5-3.3 5.5H8l3.3-5.5L8 10.5Z" fill="#fff" fillOpacity=".55" />
      <path d="M14.6 10.5h5.2l3.3 5.5-3.3 5.5h-5.2l3.3-5.5-3.3-5.5Z" fill="#fff" />
    </svg>
  );
}

export function Logo({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className={cn(size === "sm" && "size-6", size === "md" && "size-7", size === "lg" && "size-9")} />
      <span
        className={cn(
          "font-semibold tracking-[-0.03em] text-ink",
          size === "sm" && "text-[15px]",
          size === "md" && "text-[16.5px]",
          size === "lg" && "text-[21px]",
        )}
      >
        After<span className="text-primary">Admit</span>
      </span>
    </span>
  );
}
