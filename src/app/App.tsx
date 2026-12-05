import { useEffect } from "react";
import { FiCompass } from "react-icons/fi";
import { useConnection } from "../api/connection";
import { StoreProvider, useStore } from "../data/store";
import { HistoryPage, HistoryStayPage } from "../features/history/HistoryPages";
import { HomePage } from "../features/home/HomePage";
import { IncomePage } from "../features/income/IncomePage";
import { RoomPage } from "../features/room/RoomPage";
import { RoomsPage } from "../features/rooms/RoomsPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { useI18n } from "../i18n/language";
import { ConfirmProvider } from "../ui/Confirm";
import { EmptyState } from "../ui/feedback";
import { ToastProvider } from "../ui/Toast";
import { LoginScreen, PinScreen } from "./GateScreens";
import { usePinState } from "./pinLock";
import { href, useRoute } from "./router";
import type { Route } from "./routes";
import { Shell } from "./Shell";
import { UpdateNotice } from "./UpdateNotice";

export function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <Gates />
        <UpdateNotice />
      </ConfirmProvider>
    </ToastProvider>
  );
}

/** Log in → PIN (when turned on) → app. */
function Gates() {
  const connection = useConnection();
  const pin = usePinState();
  const route = useRoute();
  useEffect(() => {
    if (connection && route.name === "connect") history.replaceState(null, "", href({ name: "home" }));
  }, [connection, route.name]);
  if (!connection) return <LoginScreen />;
  if (pin === "locked") return <PinScreen />;
  return (
    <StoreProvider connection={connection}>
      <Screen route={route.name === "connect" ? { name: "home" } : route} />
    </StoreProvider>
  );
}

function Screen({ route }: { route: Route }) {
  const { t } = useI18n();
  const { state, me } = useStore();
  const data = state.status === "ready" ? state.data : null;
  const firstName = me && !me.viaKey ? me.Name.split(" ")[0] : "";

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
    default:
      return (
        <Shell route={route} title="" back={{ name: "home" }}>
          <EmptyState icon={<FiCompass />} title={t.room.pageNotFound} />
        </Shell>
      );
  }
}
