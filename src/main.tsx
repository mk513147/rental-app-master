import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { setUpInstall } from "./app/install";
import { setUpTheme } from "./app/theme";
import { getLanguage } from "./i18n/language";
import "./styles/global.css";

document.documentElement.lang = getLanguage();
setUpTheme();
setUpInstall();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
