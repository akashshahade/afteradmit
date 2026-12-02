"use client";

import * as React from "react";
import { Download, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { createClient } from "@/lib/supabase/client";
import { downloadFile } from "@/lib/download";
import { publicError } from "@/lib/error-text";

export function DataControls({ schoolLabel }: { schoolLabel?: string }) {
  const [busy, setBusy] = React.useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("export_my_data");
      if (error) throw error;
      downloadFile("afteradmit-data.json", JSON.stringify(data ?? {}, null, 2), "application/json");
      toast.success("Download started");
    } catch (err) {
      toast.error(publicError(err, "Could not export"));
    } finally {
      setBusy(false);
    }
  };

  const requestDelete = async () => {
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("delete_my_account");
      if (error) throw error;
      await supabase.auth.signOut();
      window.location.href = "/login";
    } catch (err) {
      toast.error(publicError(err, "Could not delete the account"));
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        {schoolLabel ? `${schoolLabel} sees aggregate class progress, not this export.` : "This file is your profile as stored on AfterAdmit."} We never store passport, visa, or SEVIS numbers.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button variant="outline" disabled={busy} onClick={() => void download()}>
          <Download className="size-4" /> Download my data
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="border-destructive/30 text-destructive hover:bg-destructive-soft">
              <Trash2 className="size-4" /> Delete account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this account?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes the login and the data stored on it. It cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => void requestDelete()}>
                Delete account
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
