/* The Google Cloud project this copy of the app signs in with. The values come from the
 * build (GitHub repository variables, or .env.local when developing: see SETUP.md). They are
 * not secrets: the client id and API key only work from the web addresses allowed for them
 * in Google Cloud. */
export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";
/** Browser API key, used only by the Google file picker. */
export const GOOGLE_API_KEY: string = import.meta.env.VITE_GOOGLE_API_KEY ?? "";
/** The Cloud project number: lets the picker give this app access to the chosen Sheet. */
export const GOOGLE_APP_ID: string = import.meta.env.VITE_GOOGLE_APP_ID ?? "";

export const googleConfigured = Boolean(GOOGLE_CLIENT_ID);
/** Dev builds without Google keys run on made-up data kept in this browser. */
export const demoAvailable = import.meta.env.DEV && !googleConfigured;
