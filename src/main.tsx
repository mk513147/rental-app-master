import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { removeOldConnection } from "./api/connection";
import { completeSignIn, renewIfNeeded, setUpQuietRenewal } from "./api/google";
import { App } from "./app/App";
import { setUpInstall } from "./app/install";
import { setUpTheme } from "./app/theme";
import { isJoinPath } from "./app/routes";
import { setUpUpdates } from "./app/update";
import { rememberPendingForm } from "./features/invite/ImportPage";
import { getLanguage } from "./i18n/language";
import "./styles/global.css";

document.documentElement.lang = getLanguage();
setUpTheme();

// Back from Google's sign-in page: keep the token, put the address back.
const signIn = completeSignIn();
rememberPendingForm();

if (signIn === "popupDone") {
  // A sign-in window that couldn't close itself.
  document.getElementById("root")!.textContent = "✓";
} else if (!isJoinPath(location.pathname) && renewIfNeeded()) {
  // Leaving for a moment to renew the Google sign-in; the app starts when it's back.
} else {
  removeOldConnection();
  setUpInstall();
  setUpUpdates();
  setUpQuietRenewal();
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
