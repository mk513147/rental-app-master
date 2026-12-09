/// <reference types="vite/client" />

/** The newest version in src/app/releases.ts, injected by vite.config.ts. */
declare const __APP_VERSION__: string;
/** This build's id (changes on every deploy), injected by vite.config.ts. */
declare const __BUILD_ID__: string;

interface ImportMetaEnv {
  /** Google OAuth client id (see SETUP.md). */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  /** Browser API key for the Google file picker. */
  readonly VITE_GOOGLE_API_KEY?: string;
  /** Google Cloud project number. */
  readonly VITE_GOOGLE_APP_ID?: string;
}
