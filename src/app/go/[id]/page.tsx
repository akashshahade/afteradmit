import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export const instant = false;

async function loadProvider(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("marketplace_providers")
    .select("id, name, category, tagline, description, url")
    .eq("id", id)
    .maybeSingle();
  if (!data || typeof data.url !== "string" || !/^https?:\/\//i.test(data.url)) return null;
  return data;
}

export async function generateMetadata({ params }: PageProps<"/go/[id]">): Promise<Metadata> {
  const { id } = await params;
  const provider = await loadProvider(id);
  return { title: provider ? `${provider.name} — AfterAdmit` : "Partner", robots: { index: false, follow: false } };
}

export default async function PartnerOfferPage({ params }: PageProps<"/go/[id]">) {
  const { id } = await params;
  const provider = await loadProvider(id);
  if (!provider) notFound();

  return (
    <div className="min-h-dvh bg-[#FAFAFA]">
      <header className="border-b bg-white">
        <div className="mx-auto flex h-16 max-w-[720px] items-center px-5 md:px-8">
          <span className="text-[15px] font-semibold">{provider.name}</span>
        </div>
      </header>
      <main className="mx-auto max-w-[720px] px-5 py-12 md:px-8">
        {provider.category ? <div className="text-[13px] font-medium text-primary">{provider.category}</div> : null}
        <h1 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink">{provider.tagline || provider.name}</h1>
        {provider.description ? <p className="mt-5 text-[16.5px] leading-relaxed text-muted-foreground">{provider.description}</p> : null}
        <a href={provider.url} className="mt-8 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-[14px] font-medium text-white">
          Continue to {provider.name}
        </a>
        <div className="mt-10">
          <Link href="/student/marketplace" className="text-[13px] font-medium text-ink hover:underline">
            Back to marketplace
          </Link>
        </div>
      </main>
    </div>
  );
}
