"use client";

import * as React from "react";

import { createClient } from "@/lib/supabase/client";
import { shouldSignOutForgottenSession } from "@/components/auth/auth-portal-links";

const FRESH_SIGN_IN_MS = 15 * 60 * 1000;

export function RememberSessionGate() {
  React.useEffect(() => {
    if (!shouldSignOutForgottenSession()) return;
    const supabase = createClient();
    void (async () => {
      const { data } = await supabase.auth.getSession();
      const signedInAt = data.session?.user.last_sign_in_at;
      const issued = signedInAt ? Date.parse(signedInAt) : 0;
      // A magic link opens a new tab, so "this device" session storage is empty
      // even though the person just signed in. Keep that visit.
      if (issued && Date.now() - issued < FRESH_SIGN_IN_MS) {
        sessionStorage.setItem("aa-session", "1");
        return;
      }
      await supabase.auth.signOut();
    })();
  }, []);
  return null;
}
