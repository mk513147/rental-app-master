/* Runs a change against the Sheet with a busy flag, a success toast and a translated error
 * toast, so every form behaves the same way.
 * The form waits for the Sheet: pass `busy` to its <Sheet> and it shows a "Saving…" cover
 * that blocks editing and closing until the Sheet answers. Only then does the success
 * toast show and save() resolve true; on failure the form stays open with what was typed.
 * With `apply` (a guess of the result) the screen behind the form updates at once. */
import { useRef, useState } from "react";
import { errorCode, type Action } from "../../api/client";
import { useStore } from "../../data/store";
import type { RentalData } from "../../data/types";
import { useI18n } from "../../i18n/language";
import { useToast } from "../../ui/Toast";

type WriteAction = Exclude<Action, { action: "load" }>;

export function useSave() {
  const { run } = useStore();
  const { error } = useI18n();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  // State lags a render behind; the ref stops a fast double tap from saving twice.
  const busyRef = useRef(false);

  /** Resolves true once the Sheet has saved it. */
  const save = async (action: WriteAction, successMessage: string, apply?: (data: RentalData) => RentalData): Promise<boolean> => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    try {
      await run(action, apply);
      toast(successMessage);
      return true;
    } catch (err) {
      toast(error(errorCode(err)), { tone: "error" });
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return { save, busy };
}
