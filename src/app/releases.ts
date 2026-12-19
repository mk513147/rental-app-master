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
    version: "2.7.0",
    date: "2026-12-19",
    notes: {
      en: [
        "Buildings and floors: give a room a building or floor (like \"Block A\" or \"1st floor\") and the Rooms list shows each one under its own heading. Tap a name you used before to fill it in; a new room starts in the same one as the room you added last.",
        "One RentBook per Google account: after signing in, RentBook finds your Sheet by itself on every phone. \"Open an existing Sheet\" and \"Use another Sheet\" are gone.",
        "Share RentBook: Settings has a new card to send the app link on WhatsApp, copy it, or show a QR code to scan.",
      ],
      hi: [
        "बिल्डिंग और मंज़िल: कमरे को बिल्डिंग या मंज़िल दें (जैसे \"ब्लॉक A\" या \"पहली मंज़िल\") और कमरों की लिस्ट में हर एक अपने शीर्षक के नीचे दिखेगी। पहले डाला नाम दबाकर भरें; नया कमरा उसी में शुरू होता है जिसमें पिछला कमरा जोड़ा था।",
        "एक Google खाते का एक RentBook: साइन इन के बाद RentBook हर फ़ोन पर आपकी शीट अपने आप ढूँढ लेता है। \"पहले की शीट खोलें\" और \"दूसरी शीट इस्तेमाल करें\" हटा दिए गए हैं।",
        "RentBook शेयर करें: सेटिंग में नया कार्ड है, जिससे ऐप का लिंक WhatsApp पर भेजें, कॉपी करें या स्कैन के लिए QR कोड दिखाएँ।",
      ],
    },
  },
  {
    version: "2.6.0",
    date: "2026-12-10",
    notes: {
      en: [
        "Record payment: tap Received and type what the tenant actually paid. Less than the full amount is saved as a part payment, and the rest stays due.",
        "Money clears the oldest dues first, so electricity paid months late, or one payment for several months, is counted in the right place.",
        "Bills and receipts show what was received and what's still due. The payment date is saved too.",
      ],
      hi: [
        "भुगतान दर्ज करें: मिल गया दबाएँ और किरायेदार ने जितना दिया वह डालें। पूरे से कम रकम आंशिक भुगतान के रूप में सेव होगी, बाकी बकाया रहेगा।",
        "पैसा सबसे पुराने बकाये में पहले जुड़ता है, इसलिए महीनों बाद दी गई बिजली या कई महीनों का एक साथ भुगतान सही जगह गिना जाता है।",
        "बिल और रसीद में मिली रकम और बाकी बकाया दिखता है। भुगतान की तारीख भी सेव होती है।",
      ],
    },
  },
  {
    version: "2.5.0",
    date: "2026-12-10",
    notes: {
      en: [
        "Send bill: a new green button sends the bill picture straight to that tenant's WhatsApp chat. The picture is copied (paste it in the chat) or saved (attach it) on its own.",
      ],
      hi: [
        "बिल भेजें: नया हरा बटन बिल की फ़ोटो सीधे उसी किरायेदार की WhatsApp चैट पर ले जाता है। फ़ोटो अपने आप कॉपी (चैट में पेस्ट करें) या सेव (चैट में लगाएँ) हो जाती है।",
      ],
    },
  },
  {
    version: "2.4.0",
    date: "2026-12-10",
    notes: {
      en: [
        "Fewer \"Continue with Google\" prompts: RentBook now renews your Google sign-in by itself when you tap, instead of asking every hour. A small Google window may flash open and close on its own.",
      ],
      hi: [
        "\"Google के साथ जारी रखें\" अब कम बार पूछा जाएगा: हर घंटे पूछने के बजाय RentBook आपके टैप करने पर Google साइन-इन अपने आप नया कर लेता है। Google की एक छोटी विंडो पल भर के लिए खुलकर अपने आप बंद हो सकती है।",
      ],
    },
  },
  {
    version: "2.3.0",
    date: "2026-12-10",
    notes: {
      en: [
        "A brand-new welcome page: see what RentBook does, with a live preview of the app, before you sign in.",
        "Clear sections on features, how to get started, and how your data stays in your own Google Drive.",
        "Smooth animations throughout, and a sign-in button that stays within reach on phones.",
      ],
      hi: [
        "बिल्कुल नया वेलकम पेज: साइन इन से पहले ही ऐप की लाइव झलक के साथ देखें कि RentBook क्या करता है।",
        "सुविधाएँ, शुरू कैसे करें, और आपकी जानकारी आपकी अपनी Google Drive में कैसे रहती है, सब साफ़ हिस्सों में।",
        "हर जगह स्मूद एनिमेशन, और फ़ोन पर साइन-इन बटन हमेशा पास में।",
      ],
    },
  },
  {
    version: "2.2.0",
    date: "2026-12-10",
    notes: {
      en: [
        "A new sign-in screen that shows what RentBook does and how your data stays in your own Google Drive.",
        "Tenant form links are a little shorter.",
        "The privacy page explains the tenant form lock in plain words.",
      ],
      hi: [
        "नई साइन-इन स्क्रीन: RentBook क्या करता है और आपकी जानकारी आपकी अपनी Google Drive में कैसे रहती है, सब दिखता है।",
        "किरायेदार फ़ॉर्म के लिंक थोड़े और छोटे हो गए।",
        "प्राइवेसी पेज पर किरायेदार फ़ॉर्म का लॉक आसान शब्दों में समझाया गया है।",
      ],
    },
  },
  {
    version: "2.1.0",
    date: "2026-12-10",
    notes: {
      en: [
        "Shorter tenant form links, both the one you send and the one the tenant sends back.",
        "The tenant form is simpler: their own details and a guardian, no separate parents' section.",
        "While you're changing a bill, Send is turned off until you save, so the old bill can't go out by mistake. After saving, tap Send bill in the message.",
      ],
      hi: [
        "किरायेदार फ़ॉर्म के लिंक छोटे हो गए: आपका भेजा लिंक भी और किरायेदार का लौटाया लिंक भी।",
        "किरायेदार फ़ॉर्म आसान: उनकी अपनी जानकारी और एक अभिभावक, माता-पिता का अलग हिस्सा नहीं।",
        "बिल बदलते समय सेव करने तक भेजें बंद रहता है, ताकि पुराना बिल गलती से न जाए। सेव के बाद संदेश में बिल भेजें दबाएँ।",
      ],
    },
  },
  {
    version: "2.0.0",
    date: "2026-12-09",
    notes: {
      en: [
        "Sign in with Google. Each person's RentBook is a Sheet in their own Google Drive, so friends can start their own in a minute.",
        "Tenant form: send a link or QR code and the tenant fills in their own details, Aadhaar and guardian. The details stay locked so only you can open them.",
        "Send bill: a bill picture with earlier dues, the due date and a UPI QR code, ready for WhatsApp.",
        "Guardian name, relation, phone and address for every tenant.",
        "Settings → Your details: house name, WhatsApp number and UPI ID, shown on bills and reminders.",
        "Family members are added with Google sharing (Settings → People), and the owner can make a backup copy of the Sheet.",
      ],
      hi: [
        "Google से साइन इन करें। हर व्यक्ति की RentBook उसकी अपनी Google Drive की शीट है, इसलिए दोस्त एक मिनट में अपनी शुरू कर सकते हैं।",
        "किरायेदार फ़ॉर्म: लिंक या QR कोड भेजें, किरायेदार अपनी जानकारी, आधार और अभिभावक की जानकारी खुद भरेंगे। जानकारी लॉक रहती है, सिर्फ़ आप खोल सकते हैं।",
        "बिल भेजें: पिछला बकाया, आख़िरी तारीख और UPI QR कोड वाली बिल की तस्वीर, WhatsApp के लिए तैयार।",
        "हर किरायेदार के अभिभावक का नाम, रिश्ता, फ़ोन और पता।",
        "सेटिंग्स → आपकी जानकारी: घर का नाम, WhatsApp नंबर और UPI ID, बिल और रिमाइंडर पर दिखते हैं।",
        "परिवार के लोग Google शेयरिंग से जुड़ते हैं (सेटिंग्स → लोग), और मालिक शीट की बैकअप कॉपी बना सकते हैं।",
      ],
    },
  },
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
