/* The first screen for someone signed out: a short product page with "Sign in with Google".
 *
 * Google's OAuth review reads this page. Keep: what the app does (hero + features), the
 * "Your data stays in your Google Drive" section (drive.file, no server, Limited Use) and the
 * privacy policy link. index.html carries the same text for readers without JavaScript.
 *
 * Motion: the hero rises in on load, sections reveal as they scroll into view, and the phone
 * plays a short loop of the app (a bill goes out, a payment comes in). With "reduce motion"
 * the page is still, and the phone shows the paid state. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  FiArrowDown, FiArrowRight, FiBarChart2, FiCheck, FiEyeOff, FiFileText, FiGrid, FiHardDrive, FiHome, FiLink, FiLock,
  FiSettings, FiShield, FiTrendingUp, FiUsers,
} from "react-icons/fi";
import { setConnection } from "../api/connection";
import { lastSignInResult, signInWithRedirect } from "../api/google";
import { currentMonth } from "../data/months";
import { WhatsAppIcon } from "../features/common/WhatsAppIcon";
import { useI18n } from "../i18n/language";
import { cx } from "../lib/cx";
import { formatMoney } from "../lib/format";
import { LanguageSwitch } from "../ui/LanguageSwitch";
import { useCountUp } from "../ui/useCountUp";
import { APP_NAME } from "./brand";
import { demoAvailable, googleConfigured } from "./googleConfig";
import s from "./welcome.module.css";

/** Stagger index for entrance animations. */
const order = (i: number) => ({ "--i": i }) as CSSProperties;
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function WelcomeScreen() {
  const { t } = useI18n();
  const [leaving, setLeaving] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [heroCtaInView, setHeroCtaInView] = useState(true);
  const [endCtaInView, setEndCtaInView] = useState(false);
  const page = useRef<HTMLDivElement>(null);
  const heroCta = useRef<HTMLDivElement>(null);
  const endCta = useRef<HTMLDivElement>(null);
  const result = lastSignInResult();
  const problem = result === "missingDrive" ? t.gate.missingDrive : result === "failed" ? t.gate.signInFailed : null;

  const signIn = () => {
    setLeaving(true);
    signInWithRedirect({ chooseAccount: true });
  };
  const openDemo = () => setConnection({ spreadsheetId: "demo", title: "Demo", demo: true });
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });

  // The header turns to frosted glass once the page moves.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Sections reveal as they come into view; the sign-in bar shows while no other sign-in
  // button is on screen.
  useEffect(() => {
    const root = page.current;
    if (!root) return;
    const items = root.querySelectorAll<HTMLElement>("[data-reveal]");
    if (typeof IntersectionObserver !== "function") {
      items.forEach((el) => (el.dataset.shown = ""));
      return;
    }
    const reveal = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        (e.target as HTMLElement).dataset.shown = "";
        reveal.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    items.forEach((el) => reveal.observe(el));
    const ctas = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.target === heroCta.current) setHeroCtaInView(e.isIntersecting);
        if (e.target === endCta.current) setEndCtaInView(e.isIntersecting);
      });
    });
    if (heroCta.current) ctas.observe(heroCta.current);
    if (endCta.current) ctas.observe(endCta.current);
    return () => {
      reveal.disconnect();
      ctas.disconnect();
    };
  }, []);

  const showBar = googleConfigured && !heroCtaInView && !endCtaInView;
  const l = t.landing;

  return (
    <div className={s.page} ref={page}>
      <header className={cx(s.header, scrolled && s.headerScrolled)}>
        <div className={s.headerInner}>
          <button type="button" className={s.logo} onClick={() => window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" })}>
            <img src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" width={34} height={34} />
            {APP_NAME}
          </button>
          <div className={s.headerEnd}>
            <LanguageSwitch compact />
            {googleConfigured && (
              <button type="button" className={cx(s.headerSignIn, !heroCtaInView && s.headerSignInShown)} onClick={signIn}
                tabIndex={heroCtaInView ? -1 : 0} aria-hidden={heroCtaInView}>
                {l.signInShort}
              </button>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className={s.hero}>
          <div className={s.heroBg} aria-hidden>
            <span className={s.blobA} />
            <span className={s.blobB} />
            <span className={s.blobC} />
            <span className={s.gridLines} />
          </div>
          <div className={s.heroInner}>
            <div className={s.heroCopy}>
              <button type="button" className={cx(s.badge, s.in)} style={order(0)} onClick={() => scrollTo("features")}>
                <span className={s.badgeDot} aria-hidden />
                <span>{l.badge}</span>
                <FiArrowRight aria-hidden />
              </button>
              <h1 className={cx(s.title, s.in)} style={order(1)}>
                {l.titleStart} <span className={s.accentText}>{l.titleAccent}</span>
              </h1>
              <p className={cx(s.lead, s.in)} style={order(2)}>{l.lead}</p>
              {problem && <p className={s.error} role="alert">{problem}</p>}
              <div className={cx(s.ctaRow, s.in)} style={order(3)} ref={heroCta}>
                {googleConfigured
                  ? <GoogleButton leaving={leaving} onClick={signIn} />
                  : <p className={s.error}>{t.gate.notConfigured}</p>}
                <button type="button" className={s.secondary} onClick={() => scrollTo("how")}>
                  {l.how} <FiArrowDown aria-hidden />
                </button>
              </div>
              {demoAvailable && <button type="button" className={s.demo} onClick={openDemo}>{t.gate.demo}</button>}
              <ul className={cx(s.perks, s.in)} style={order(4)}>
                {l.perks.map((p) => <li key={p}><FiCheck aria-hidden />{p}</li>)}
              </ul>
            </div>
            <div className={cx(s.heroVisual, s.inVisual)}>
              <PhoneDemo />
            </div>
          </div>
        </section>

        {/* Features */}
        <section className={s.section} id="features">
          <SectionHead eyebrow={l.featuresEyebrow} title={l.featuresTitle} lead={l.featuresLead} />
          <div className={s.bento}>
            <Feature index={0} icon={<FiUsers />} visual={<TenantsVisual />} />
            <Feature index={1} icon={<FiFileText />} visual={<BillVisual />} />
            <Feature index={2} icon={<FiTrendingUp />} visual={<BarsVisual />} />
            <Feature index={3} icon={<FiLink />} visual={<LinkVisual />} />
          </div>
        </section>

        {/* How it works */}
        <section className={s.section} id="how">
          <SectionHead eyebrow={l.stepsEyebrow} title={l.stepsTitle} />
          <ol className={s.steps} data-reveal>
            {l.stepTitles.map((title, i) => (
              <li key={title} className={s.step} style={order(i)}>
                <span className={s.stepNumber}>{i + 1}</span>
                <h3 className={s.stepTitle}>{title}</h3>
                <p className={s.stepText}>{l.stepTexts[i]}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Privacy: what Google's review looks for */}
        <section className={s.section} id="privacy">
          <div className={s.privacy} data-reveal>
            <div className={s.privacyIntro}>
              <span className={s.privacyBadge}><FiShield aria-hidden /></span>
              <p className={s.eyebrow}>{l.privacyEyebrow}</p>
              <h2 className={s.sectionTitle}>{l.privacyTitle}</h2>
              <p className={s.sectionLead}>{l.privacyLead}</p>
              <a className={s.textLink} href={`${import.meta.env.BASE_URL}privacy.html`} target="_blank" rel="noreferrer">
                {l.privacyRead} <FiArrowRight aria-hidden />
              </a>
            </div>
            <ul className={s.privacyList}>
              {l.privacyPoints.map((point, i) => (
                <li key={point} className={s.privacyItem} style={order(i)}>
                  <span className={s.privacyIcon} aria-hidden>{[<FiHardDrive />, <FiLock />, <FiEyeOff />, <FiUsers />][i] ?? <FiCheck />}</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Closing call to action */}
        <section className={s.section}>
          <div className={s.cta} ref={endCta} data-reveal>
            <span className={s.ctaRingA} aria-hidden />
            <span className={s.ctaRingB} aria-hidden />
            <h2 className={s.ctaTitle}>{l.ctaTitle}</h2>
            <p className={s.ctaText}>{l.ctaText}</p>
            {googleConfigured && <GoogleButton leaving={leaving} onClick={signIn} onAccent />}
          </div>
        </section>
      </main>

      <footer className={s.footer}>
        <div className={s.footerInner}>
          <span className={s.footerBrand}>
            <img src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" width={24} height={24} />
            {APP_NAME}
          </span>
          <span className={s.footerText}>{l.footer}</span>
          <span className={s.footerLinks}>
            <a href={`${import.meta.env.BASE_URL}privacy.html`} target="_blank" rel="noreferrer">{t.gate.privacyLink}</a>
            <span aria-hidden>·</span>
            <span>© {new Date().getFullYear()} {APP_NAME}</span>
          </span>
        </div>
      </footer>

      {googleConfigured && (
        <div className={cx(s.bottomBar, showBar && s.bottomBarShown)} aria-hidden={!showBar}>
          <GoogleButton leaving={leaving} onClick={signIn} tabIndex={showBar ? 0 : -1} />
        </div>
      )}
    </div>
  );
}

function SectionHead({ eyebrow, title, lead }: { eyebrow: string; title: string; lead?: string }) {
  return (
    <div className={s.sectionHead} data-reveal>
      <p className={s.eyebrow}>{eyebrow}</p>
      <h2 className={s.sectionTitle}>{title}</h2>
      {lead && <p className={s.sectionLead}>{lead}</p>}
    </div>
  );
}

function Feature({ index, icon, visual }: { index: number; icon: ReactNode; visual: ReactNode }) {
  const { t } = useI18n();
  return (
    <article className={cx(s.feature, index === 0 && s.featureWide, index === 3 && s.featureWide)} style={order(index)} data-reveal>
      <div className={s.featureVisual} aria-hidden>{visual}</div>
      <div className={s.featureBody}>
        <span className={s.featureIcon} aria-hidden>{icon}</span>
        <h3 className={s.featureTitle}>{t.landing.featureTitles[index]}</h3>
        <p className={s.featureText}>{t.landing.featureTexts[index]}</p>
      </div>
    </article>
  );
}

/** Google's "Sign in with Google" button: neutral, with the G logo (their branding rules). */
function GoogleButton({ leaving, onClick, onAccent, tabIndex }: { leaving: boolean; onClick: () => void; onAccent?: boolean; tabIndex?: number }) {
  const { t } = useI18n();
  return (
    <button type="button" className={cx(s.google, onAccent && s.googleOnAccent)} onClick={onClick} disabled={leaving} tabIndex={tabIndex}>
      <span className={s.googleMark} aria-hidden>{leaving ? <span className={s.spinner} /> : <GoogleLogo />}</span>
      <span>{leaving ? t.gate.signingIn : t.gate.signIn}</span>
    </button>
  );
}

function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/* ---------- The phone: a short loop of the app ---------- */

const ROOMS = [
  { room: "101", rent: 12000, paid: true },
  { room: "102", rent: 10500, paid: false, paysAt: 3 },
  { room: "201", rent: 9500, paid: true },
  { room: "202", rent: 6000, paid: false, billAt: 1 },
];
const TOTAL = ROOMS.reduce((sum, r) => sum + r.rent, 0);
const STEPS = 6;
const STEP_MS = 1700;

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2);

function PhoneDemo() {
  const { t } = useI18n();
  const [tick, setTick] = useState(() => (reducedMotion() ? 3 : 0));

  useEffect(() => {
    if (reducedMotion()) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setTick((n) => n + 1);
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, []);

  const step = tick % STEPS;
  const cycle = Math.floor(tick / STEPS);
  const billShown = step >= 1 && step <= 4;
  const paidShown = step >= 3;

  return (
    <div className={s.phoneStage}>
      <div className={s.phoneGlow} aria-hidden />
      <div className={s.phone} aria-hidden>
        <div className={s.phoneScreen}>
          <div className={s.statusBar}>
            <span>9:41</span>
            <span className={s.island} />
            <span className={s.statusIcons}><i /><i /><i /></span>
          </div>
          {/* A new cycle opens the screen again, so the numbers start fresh. */}
          <PhoneScreen key={cycle} step={step} />
          <div className={s.tabBar}>
            <span className={s.tabOn}><FiHome /></span>
            <span><FiGrid /></span>
            <span><FiBarChart2 /></span>
            <span><FiSettings /></span>
          </div>
        </div>
      </div>
      <div className={cx(s.chip, s.chipBill, billShown && s.chipShown)} aria-hidden>
        <span className={s.chipIconWa}><WhatsAppIcon /></span>
        <span className={s.chipText}>
          <b>{t.landing.billSent(t.landing.sampleRoom("202"))}</b>
          <small>{t.landing.billSentSub}</small>
        </span>
      </div>
      <div className={cx(s.chip, s.chipPaid, paidShown && s.chipShown)} aria-hidden>
        <span className={s.chipIconOk}><FiCheck /></span>
        <span className={s.chipText}>
          <b>{t.landing.received(formatMoney(10500))}</b>
          <small>{t.landing.receivedSub}</small>
        </span>
      </div>
    </div>
  );
}

function PhoneScreen({ step }: { step: number }) {
  const { t, month } = useI18n();
  const l = t.landing;
  const isPaid = (r: (typeof ROOMS)[number]) => r.paid || (r.paysAt !== undefined && step >= r.paysAt);
  const collected = ROOMS.filter(isPaid).reduce((sum, r) => sum + r.rent, 0);
  const shownCollected = useCountUp(collected);
  const shownDue = useCountUp(TOTAL - collected);
  const percent = Math.round((collected / TOTAL) * 100);

  return (
    <div className={s.screen}>
      <div className={s.appHead}>
        <b>{t.home.title}</b>
        <span className={s.monthChip}>{month(currentMonth())}</span>
      </div>

      <div className={s.miniHero}>
        <div className={s.miniHeroTop}>
          <span>{t.home.monthTotal}</span>
          <span className={s.exampleTag}>{l.example}</span>
        </div>
        <b className={s.miniTotal}>{formatMoney(TOTAL)}</b>
        <div className={s.miniProgress}>
          <div className={s.miniTrack}><div className={s.miniFill} style={{ transform: `scaleX(${percent / 100})` }} /></div>
          <span>{percent}%</span>
        </div>
        <div className={s.miniTiles}>
          <div><span><i className={s.dotIn} />{t.home.collected}</span><b>{formatMoney(shownCollected)}</b></div>
          <div><span><i className={s.dotLeft} />{t.home.left}</span><b>{formatMoney(shownDue)}</b></div>
        </div>
      </div>

      <p className={s.listLabel}>{t.nav.rooms}</p>
      <ul className={s.miniRooms}>
        {ROOMS.map((r, i) => {
          const paid = isPaid(r);
          const sent = !paid && r.billAt !== undefined && step >= r.billAt;
          const name = l.sampleTenants[i] ?? "";
          return (
            <li key={r.room} className={cx(s.miniRoom, r.paysAt === step && s.miniRoomFlash)} style={order(i)}>
              <span className={s.avatar} style={{ "--h": `${(i * 83 + 250) % 360}` } as CSSProperties}>{initials(name)}</span>
              <span className={s.miniRoomText}>
                <b>{name}</b>
                <small>{l.sampleRoom(r.room)} · {formatMoney(r.rent)}</small>
              </span>
              <span key={paid ? "paid" : sent ? "sent" : "due"} className={paid ? s.pillPaid : sent ? s.pillSent : s.pillDue}>
                {paid ? t.payment.Paid : sent ? <><WhatsAppIcon /> {t.payment.Due}</> : t.payment.Due}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- Small pictures for the feature cards ---------- */

function TenantsVisual() {
  const { t } = useI18n();
  const names = t.landing.sampleTenants;
  return (
    <div className={s.vTenants}>
      {[["101", 0, 1], ["102", 2, 3]].map(([room, a, b], row) => (
        <div key={room} className={s.vRoomCard} style={order(row)}>
          <span className={s.vRoomName}>{t.landing.sampleRoom(String(room))}</span>
          <span className={s.vAvatars}>
            {[a, b].map((n) => (
              <span key={n} className={s.avatar} style={{ "--h": `${(Number(n) * 83 + 250) % 360}` } as CSSProperties}>{initials(names[Number(n)] ?? "")}</span>
            ))}
          </span>
          <span className={s.vCheck}><FiCheck /></span>
        </div>
      ))}
    </div>
  );
}

function BillVisual() {
  const { t } = useI18n();
  return (
    <div className={s.vBill}>
      <div className={s.vBillRow} style={order(0)}><span>{t.billShare.rent}</span><b>{formatMoney(8000)}</b></div>
      <div className={s.vBillRow} style={order(1)}><span>{t.billShare.electricity} · {t.bill.unitsCount(80)}</span><b>{formatMoney(640)}</b></div>
      <div className={cx(s.vBillRow, s.vBillTotal)} style={order(2)}><span>{t.billShare.billTotal}</span><b>{formatMoney(8640)}</b></div>
      <span className={s.vBillSend} style={order(3)}><WhatsAppIcon /></span>
    </div>
  );
}

function BarsVisual() {
  const heights = [52, 70, 61, 84, 76, 92];
  return (
    <div className={s.vBars}>
      {heights.map((h, i) => (
        <span key={i} className={cx(s.vBar, i === heights.length - 1 && s.vBarNow)} style={{ ...order(i), "--h": `${h}%` } as CSSProperties} />
      ))}
    </div>
  );
}

function LinkVisual() {
  const { t } = useI18n();
  return (
    <div className={s.vLink}>
      <div className={s.vLinkBar}>
        <FiLink />
        <span className={s.vLinkUrl}>…/j#Aq3f9Lk2…</span>
      </div>
      <span className={s.vLocked}><FiLock /> {t.landing.locked}</span>
    </div>
  );
}
