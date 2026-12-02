import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";

export function AuthSplit({
  image,
  imageAlt,
  eyebrow,
  headline,
  description,
  headerAction,
  children,
}: {
  image: string;
  imageAlt: string;
  eyebrow: string;
  headline: ReactNode;
  description: string;
  headerAction?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-dvh bg-white lg:h-dvh lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:overflow-hidden">
      <aside className="relative hidden min-h-0 bg-ink lg:block">
        <Image
          src={image}
          alt={imageAlt}
          fill
          priority
          sizes="(min-width: 1024px) 45vw, 100vw"
          className="object-cover object-center"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/15" />
        <div className="absolute inset-x-0 bottom-0 px-8 pb-10 xl:px-12 xl:pb-12">
          <div className="max-w-[420px]">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/30 px-3 py-1 text-[12px] font-medium text-white/90 backdrop-blur-sm">
              <span className="size-1.5 rounded-full bg-primary" />
              {eyebrow}
            </div>
            <h2 className="mt-5 text-[32px] font-semibold leading-[1.12] tracking-[-0.035em] text-white xl:text-[36px]">
              {headline}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-white/75">{description}</p>
          </div>
        </div>
      </aside>

      <div className="flex h-dvh min-h-0 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between px-6 sm:px-10">
          <Link href="/" aria-label="AfterAdmit home" className="rounded-md">
            <Logo />
          </Link>
          <div className="text-[13px] text-muted-foreground">{headerAction}</div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex min-h-full flex-col px-6 py-6 sm:px-10">
            <div className="min-h-6 flex-1" />
            <div className="mx-auto w-full max-w-[400px]">{children}</div>
            <div className="min-h-6 flex-1" />
          </div>
        </div>

        <footer className="flex h-12 shrink-0 items-center justify-between px-6 text-[12px] text-subtle sm:px-10">
          <span>© 2026 AfterAdmit, Inc.</span>
          <div className="flex gap-4">
            <Link className="hover:text-foreground" href="/legal/privacy">
              Privacy
            </Link>
            <Link className="hover:text-foreground" href="/legal/terms">
              Terms
            </Link>
            <Link className="hover:text-foreground" href="/help">
              Help
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}

export function AuthSignInIntro({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <>
      <h1 className="text-[26px] font-semibold leading-8 tracking-[-0.03em] text-ink">{title}</h1>
      <p className="mt-1.5 h-10 text-[13.5px] leading-5 text-muted-foreground">{subtitle}</p>
    </>
  );
}

export function AuthSignInExtra({ children }: { children?: ReactNode }) {
  if (!children) return <div className="mt-5 h-5" aria-hidden />;
  return <p className="mt-5 text-center text-[13px] leading-5 text-muted-foreground">{children}</p>;
}
