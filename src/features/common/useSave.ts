/* Runs a change against the Sheet with a busy flag, a success toast and a translated error
 * toast, so every form behaves the same way.
 * The form waits for the Sheet: pass `busy` to its <Sheet> and it shows a "Savingâ€¦" cover
 * that blocks editing and closing until the Sheet answers. Only then does the success
 * toast show and save() resolve with the reply; on failure the form stays open with what was typed.
 * With `apply` (a guess of the result) the screen behind the form updates at once. */
import { useRef, useState } from "react";
import { errorCode, type ApiReply, type WriteAction } from "../../api/client";
import { useStore } from "../../data/store";
import type { RentalData } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { useToast } from "../../ui/Toast";

export function useSave() {
  const { run } = useStore();
  const { error } = useI18n();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  // State lags a render behind; the ref stops a fast double tap from saving twice.
  const busyRef = useRef(false);

  /** Resolves with the Sheet's reply once saved, or null when it wasn't. `success` can be a
   * message, or the toast options too (e.g. a "Send bill" action). */
  const save = async (action: WriteAction, success: string | { message: string; action?: { label: string; onClick: () => void } },
    apply?: (data: RentalData) => RentalData): Promise<ApiReply | null> => {
    if (busyRef.current) return null;
    busyRef.current = true;
    setBusy(true);
    try {
      const reply = await run(action, apply);
      if (typeof success === "string") toast(success);
      else toast(success.message, success.action ? { action: success.action } : undefined);
      return reply;
    } catch (err) {
      toast(error(errorCode(err)), { tone: "error" });
      return null;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return { save, busy };
}
