/* Runs a change against the Sheet with a busy flag, a success toast and a translated error
 * toast, so every form behaves the same way.
 * With `apply` (a guess of the result) the change shows at once and the Sheet saves in the
 * background: save() resolves true straight away, and a failure later shows an error
 * toast while the screen goes back to what the Sheet has. */
import { useState } from "react";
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

  /** Resolves true when the Sheet saved it (or, with `apply`, as soon as it is sent). */
  const save = async (action: WriteAction, successMessage: string, apply?: (data: RentalData) => RentalData): Promise<boolean> => {
    if (busy) return false;
    if (apply) {
      run(action, apply).catch((err: unknown) => toast(error(errorCode(err)), { tone: "error" }));
      toast(successMessage);
      return true;
    }
    setBusy(true);
    try {
      await run(action);
      toast(successMessage);
      return true;
    } catch (err) {
      toast(error(errorCode(err)), { tone: "error" });
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { save, busy };
}
