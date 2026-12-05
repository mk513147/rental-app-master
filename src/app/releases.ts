/* What's new, newest first. The first entry is the app's version (shown in Settings).
 *
 * To ship an update people are told about: add an entry at the TOP, with a higher version,
 * today's date and a few short lines written for the person using the app (what they'll
 * notice, not how the code changed). Hindi is optional; without it the English lines show.
 * Push to main: open apps notice the new version within minutes and show these lines.
 *
 * A deploy without a new entry still offers the update, as "Small fixes and improvements".
 * The build checks this list (src/app/releases.test.ts) and publishes it in version.json.
 */

export interface Release {
  /** "1.2.0": higher than the entry below it. */
  version: string;
  /** "2026-12-05" */
  date: string;
  notes: { en: string[]; hi?: string[] };
}

export const RELEASES: Release[] = [
  {
    version: "1.2.0",
    date: "2026-12-05",
    notes: {
      en: ["New Saffron colour: pick it in Settings → Appearance."],
      hi: ["नया केसरिया रंग: सेटिंग्स → रूप-रंग में चुनें।"],
    },
  },
  {
    version: "1.1.0",
    date: "2026-12-05",
    notes: {
      en: [
        "A \"Saving…\" screen while changes go to your Google Sheet, so nothing can be changed halfway.",
        "A simpler Make bill screen: rent, meter reading, rate and the total, all on one screen.",
        "First bill of a tenant: type last month's reading from your notebook and electricity is charged from the first month.",
        "Number boxes take digits only, and a per-unit rate that looks like the rent is caught before it's saved.",
        "Notices like this one whenever a new version is out.",
      ],
      hi: [
        "बदलाव Google शीट में सेव होते समय \"सेव हो रहा है…\" स्क्रीन दिखती है, ताकि बीच में कुछ न बदले।",
        "आसान बिल स्क्रीन: किराया, मीटर रीडिंग, रेट और कुल, सब एक ही स्क्रीन पर।",
        "किरायेदार का पहला बिल: अपनी कॉपी से पिछले महीने की रीडिंग डालें, बिजली पहले महीने से जुड़ेगी।",
        "नंबर वाले खानों में सिर्फ़ अंक जाते हैं, और किराये जैसा यूनिट रेट सेव होने से पहले पकड़ा जाता है।",
        "नया वर्ज़न आने पर ऐसी सूचना दिखेगी।",
      ],
    },
  },
  {
    version: "1.0.0",
    date: "2026-12-04",
    notes: {
      en: ["First version of RentBook: rooms, tenants, monthly bills and collections, kept in your Google Sheet."],
      hi: ["RentBook का पहला वर्ज़न: कमरे, किरायेदार, महीने के बिल और वसूली, आपकी Google शीट में।"],
    },
  },
];

export const CURRENT_VERSION = RELEASES[0].version;

/** -1, 0 or 1, comparing "1.10.0" and "1.9.2" part by part as numbers. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return Math.sign(d);
  }
  return 0;
}

/** The releases after `version` (newest first): what someone on that version hasn't seen. */
export function releasesSince(releases: Release[], version: string): Release[] {
  return releases.filter((r) => compareVersions(r.version, version) > 0);
}

/** What the build publishes for running apps to compare against. */
export interface VersionInfo {
  /** Changes on every deploy, even without a new release entry. */
  build: string;
  version: string;
  releases: Release[];
}
