import { useEffect } from "react";
import { FiCompass } from "react-icons/fi";
import { sharedSheetFromHash, useConnection } from "../api/connection";
import { useAccount, useSignedIn } from "../api/google";
import { StoreProvider, useStore } from "../data/store";
import { BillShareHost } from "../features/bills/billShareHost";
import { PaymentHost } from "../features/common/PaymentSheet";
import { HistoryPage, HistoryStayPage } from "../features/history/HistoryPages";
import { HomePage } from "../features/home/HomePage";
import { IncomePage } from "../features/income/IncomePage";
import { ImportPage } from "../features/invite/ImportPage";
import { TenantFormPage } from "../features/invite/TenantFormPage";
import { RoomPage } from "../features/room/RoomPage";
import { RoomsPage } from "../features/rooms/RoomsPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { useI18n } from "../i18n/language";
import { ConfirmProvider } from "../ui/Confirm";
import { EmptyState } from "../ui/feedback";
import { ToastProvider } from "../ui/Toast";
import { AccountLoader, ChooseSheetScreen, PinScreen } from "./GateScreens";
import { WelcomeScreen } from "./Welcome";
import { usePinState } from "./pinLock";
import { ReauthPrompt } from "./ReauthPrompt";
import { href, useRoute } from "./router";
import type { Route } from "./routes";
import { Shell } from "./Shell";
import { UpdateNotice } from "./UpdateNotice";

export function App() {
  const route = useRoute();
  return (
    <ToastProvider>
      <ConfirmProvider>
        {/* A tenant's form needs no sign-in and never sees the owner's data. */}
        {route.name === "join" ? <TenantFormPage /> : <Gates route={route} />}
        <ReauthPrompt />
        <UpdateNotice />
      </ConfirmProvider>
    </ToastProvider>
  );
}

/** Sign in → choose the Sheet → PIN (when turned on) → app. */
function Gates({ route }: { route: Route }) {
  const connection = useConnection();
  const signedIn = useSignedIn();
  const account = useAccount();
  const pin = usePinState();
  const sharedId = route.name === "open" ? sharedSheetFromHash(location.hash) : null;

  useEffect(() => {
    if (connection && (route.name === "connect" || (route.name === "open" && (!sharedId || sharedId === connection.spreadsheetId)))) {
      history.replaceState(null, "", href({ name: "home" }));
    }
  }, [connection, route.name, sharedId]);

  if (!connection || (sharedId && sharedId !== connection.spreadsheetId && !connection.demo)) {
    if (!signedIn) return <WelcomeScreen />;
    if (!account) return <AccountLoader sharedId={sharedId} />;
    return <ChooseSheetScreen sharedId={sharedId} />;
  }
  if (pin === "locked") return <PinScreen />;
  return (
    <StoreProvider key={connection.spreadsheetId} connection={connection}>
      <Screen route={route.name === "connect" || route.name === "open" ? { name: "home" } : route} />
      <BillShareHost />
      <PaymentHost />
    </StoreProvider>
  );
}

function Screen({ route }: { route: Route }) {
  const { t } = useI18n();
  const { state, me } = useStore();
  const data = state.status === "ready" ? state.data : null;
  const firstName = me?.Name.split(" ")[0] ?? "";

  switch (route.name) {
    case "home":
      return <Shell route={route} title={t.home.title} eyebrow={firstName ? t.home.greeting(firstName) : undefined}><HomePage /></Shell>;
    case "income":
      return <Shell route={route} title={t.income.title}><IncomePage /></Shell>;
    case "rooms":
      return <Shell route={route} title={t.nav.rooms}><RoomsPage /></Shell>;
    case "room": {
      const name = data?.rooms.find((r) => r.RoomId === route.id)?.Room ?? "";
      return <Shell route={route} title={name} back={{ name: "rooms" }}><RoomPage roomId={route.id} /></Shell>;
    }
    case "history":
      return <Shell route={route} title={t.nav.history}><HistoryPage /></Shell>;
    case "historyStay": {
      const name = data?.historyStays.find((s) => s.StayId === route.id)?.Room ?? "";
      return <Shell route={route} title={name} back={{ name: "history" }}><HistoryStayPage stayId={route.id} /></Shell>;
    }
    case "settings":
      return <Shell route={route} title={t.nav.settings}><SettingsPage /></Shell>;
    case "import":
      return <Shell route={route} title={t.importForm.title} back={{ name: "home" }}><ImportPage /></Shell>;
    default:
      return (
        <Shell route={route} title="" back={{ name: "home" }}>
          <EmptyState icon={<FiCompass />} title={t.room.pageNotFound} />
        </Shell>
      );
  }
}
