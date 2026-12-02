"use client";

import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OAUTH_SIGN_IN_ENABLED, startProviderAuth } from "@/components/auth/oauth-buttons";
import { createClient } from "@/lib/supabase/client";

type ProviderName = "google" | "linkedin_oidc";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7C21.6 18.8 23 15.8 23 12.3z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.2-6.9-5.1H1.3v3c2 4 6 6.7 10.7 6.7z" />
      <path fill="#FBBC05" d="M5.1 14.3A7.2 7.2 0 0 1 4.7 12c0-.8.1-1.6.4-2.3V6.7H1.3A12 12 0 0 0 0 12c0 1.9.5 3.8 1.3 5.3l3.8-3z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.7l3.8 3C6.1 7 8.8 4.8 12 4.8z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <rect width="24" height="24" rx="4" fill="#0A66C2" />
      <path fill="#fff" d="M6.7 9.6H4.4V19h2.3V9.6zM5.5 8.5a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6zM19.6 19h-2.3v-4.6c0-1.1 0-2.5-1.5-2.5s-1.8 1.2-1.8 2.4V19h-2.3V9.6h2.2v1.3h.1c.3-.6 1.1-1.3 2.3-1.3 2.4 0 2.9 1.6 2.9 3.7V19z" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <rect x="3" y="5" width="18" height="16" rx="2" fill="#fff" stroke="#18181b" strokeWidth="1.4" />
      <path d="M3 9h18" stroke="#18181b" strokeWidth="1.4" />
      <path d="M8 3v4M16 3v4" stroke="#18181b" strokeWidth="1.4" strokeLinecap="round" />
      <text x="12" y="18" textAnchor="middle" fontSize="7" fontWeight="700" fill="#ff4500">31</text>
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#25D366" d="M12 2.2A9.7 9.7 0 0 0 3.5 16.6L2.2 21.8l5.3-1.4A9.8 9.8 0 1 0 12 2.2z" />
      <path fill="#fff" d="M9.2 7.7c-.2-.5-.4-.5-.6-.5h-.5c-.2 0-.5.1-.7.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.2.2 2 3.2 4.9 4.3 2.4 1 2.9.8 3.4.7.5-.1 1.6-.6 1.8-1.3.2-.6.2-1.2.2-1.3 0-.1-.2-.2-.5-.4l-1.6-.8c-.2-.1-.4-.1-.6.1l-.7.8c-.1.2-.3.2-.5.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.3.1-.5l.5-.6c.1-.2.1-.3 0-.5L9.7 8c-.1-.2-.3-.3-.5-.3z" />
    </svg>
  );
}

async function savePref(key: string, value: unknown) {
  const supabase = createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error("Sign in first");
  const { data: profile } = await supabase.from("profiles").select("notification_prefs").eq("id", userData.user.id).maybeSingle();
  const current = (profile?.notification_prefs ?? {}) as Record<string, unknown>;
  const { error } = await supabase
    .from("profiles")
    .update({ notification_prefs: { ...current, [key]: value }, updated_at: new Date().toISOString() })
    .eq("id", userData.user.id);
  if (error) throw error;
}

export function ConnectedAccounts() {
  const [providers, setProviders] = React.useState<string[]>([]);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [whatsapp, setWhatsapp] = React.useState("");

  const load = React.useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    const identities = data.user?.identities ?? [];
    setProviders(identities.map((item) => item.provider));
    if (data.user) {
      const { data: profile } = await supabase.from("profiles").select("notification_prefs").eq("id", data.user.id).maybeSingle();
      const prefs = (profile?.notification_prefs ?? {}) as { whatsapp?: string };
      setWhatsapp(prefs.whatsapp ?? "");
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const connect = async (provider: ProviderName) => {
    setBusy(provider);
    try {
      await startProviderAuth(provider, window.location.href, "link");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not connect");
      setBusy(null);
    }
  };

  const disconnect = async (provider: ProviderName) => {
    setBusy(provider);
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      const identity = data.user?.identities?.find((item) => item.provider === provider);
      if (!identity) throw new Error("That account is not connected");
      const { error } = await supabase.auth.unlinkIdentity(identity);
      if (error) throw error;
      toast.success("Disconnected");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not disconnect");
    } finally {
      setBusy(null);
    }
  };

  const rows: { id: ProviderName; name: string; why: string; icon: React.ReactNode }[] = [
    {
      id: "google",
      name: "Google",
      why: "Sign in with the same Google account as your school email, so you are not typing a password every time.",
      icon: <GoogleIcon />,
    },
    {
      id: "linkedin_oidc",
      name: "LinkedIn",
      why: "Use LinkedIn to sign in. We do not import your posts or contacts.",
      icon: <LinkedInIcon />,
    },
  ];

  return (
    <section className="rounded-2xl border bg-white">
      <div className="border-b px-6 py-4">
        <div className="text-[14.5px] font-semibold">Connected accounts</div>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">Optional. Your school invite still works without any of these.</p>
      </div>
      <ul className="divide-y px-6">
        {OAUTH_SIGN_IN_ENABLED
          ? rows.map((row) => {
          const on = providers.includes(row.id);
          return (
            <li key={row.id} className="flex items-start gap-3 py-4">
              <span className="mt-0.5 flex size-9 items-center justify-center rounded-lg border bg-white">{row.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium">{row.name}</div>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">{row.why}</p>
              </div>
              <Button
                variant={on ? "outline" : "ink"}
                size="xs"
                disabled={busy === row.id}
                onClick={() => void (on ? disconnect(row.id) : connect(row.id))}
              >
                {busy === row.id ? "Working…" : on ? "Disconnect" : "Connect"}
              </Button>
            </li>
          );
        })
          : null}
        <li className="flex items-start gap-3 py-4">
          <span className="mt-0.5 flex size-9 items-center justify-center rounded-lg border bg-white">
            <CalendarIcon />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[13.5px] font-medium">Google Calendar</div>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
              Open a milestone and choose Add to Google Calendar. That creates the event in your calendar. AfterAdmit does not write to the calendar on its own.
            </p>
          </div>
        </li>
        <li className="flex items-start gap-3 py-4">
          <span className="mt-0.5 flex size-9 items-center justify-center rounded-lg border bg-white">
            <WhatsAppIcon />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[13.5px] font-medium">WhatsApp</div>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
              Save a number, then open WhatsApp with a reminder. AfterAdmit does not send the message for you.
            </p>
            <form
              className="mt-2 flex max-w-sm gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void (async () => {
                  try {
                    await savePref("whatsapp", whatsapp.trim());
                    toast.success("WhatsApp number saved");
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Could not save");
                  }
                })();
              }}
            >
              <Input value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} placeholder="+91 98765 43210" className="h-9" />
              <Button type="submit" size="sm" variant="outline">
                Save
              </Button>
            </form>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="mt-2"
              disabled={!whatsapp.trim()}
              onClick={() => {
                const digits = whatsapp.replace(/[^\d]/g, "");
                if (!digits) {
                  toast.error("Enter a number with a country code");
                  return;
                }
                const text = encodeURIComponent("Reminder from AfterAdmit: a milestone on your roadmap is coming due.");
                window.open(`https://wa.me/${digits}?text=${text}`, "_blank", "noopener");
              }}
            >
              Open WhatsApp
            </Button>
          </div>
        </li>
      </ul>
    </section>
  );
}
