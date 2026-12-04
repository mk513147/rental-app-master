import { useEffect } from "react";
import { FiCompass } from "react-icons/fi";
import { useConnection } from "../api/connection";
import { StoreProvider, useStore } from "../data/store";
import { HistoryPage, HistoryStayPage } from "../features/history/HistoryPages";
import { HomePage } from "../features/home/HomePage";
import { RoomPage } from "../features/room/RoomPage";
import { RoomsPage } from "../features/rooms/RoomsPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { useI18n } from "../i18n/language";
import { ConfirmProvider } from "../ui/Confirm";
import { EmptyState } from "../ui/feedback";
import { ToastProvider } from "../ui/Toast";
import { ConnectScreen, PinScreen } from "./GateScreens";
import { usePinState } from "./pinLock";
import { href, useRoute } from "./router";
import type { Route } from "./routes";
import { Shell } from "./Shell";

export function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <Gates />
      </ConfirmProvider>
    </ToastProvider>
  );
}

/** Connect → PIN → app. */
function Gates() {
  const connection = useConnection();
  const pin = usePinState();
  const route = useRoute();
  useEffect(() => {
    if (connection && route.name === "connect") history.replaceState(null, "", href({ name: "home" }));
  }, [connection, route.name]);
  if (!connection) return <ConnectScreen />;
  if (pin === "locked") return <PinScreen />;
  return (
    <StoreProvider connection={connection}>
      <Screen route={route.name === "connect" ? { name: "home" } : route} />
    </StoreProvider>
  );
}

function Screen({ route }: { route: Route }) {
  const { t } = useI18n();
  const { state } = useStore();
  const data = state.status === "ready" ? state.data : null;

  switch (route.name) {
    case "home":
      return <Shell route={route} title={t.home.title}><HomePage /></Shell>;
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
