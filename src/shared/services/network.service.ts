import NetInfo from "@react-native-community/netinfo";
import { create } from "zustand";

interface NetworkState {
  isConnected: boolean;
  realConnected: boolean;
  manualOffline: boolean;
  setManualOffline: (offline: boolean) => void;
}

function triggerSyncOnReconnect(prevEffective: boolean, nextEffective: boolean) {
  if (!nextEffective || prevEffective) return;

  import("../database/database")
    .then(({ isDbReady }) => {
      if (!isDbReady()) return;
      return import("../../features/sync/services/sync.service");
    })
    .then((mod) => {
      if (mod) mod.syncService.fullSync();
    })
    .catch(() => {
      // DB aún no lista o sync no disponible.
    });
}

export const useNetworkStore = create<NetworkState>((set, get) => {
  NetInfo.addEventListener((state) => {
    const realConnected = state.isConnected ?? false;
    const prevEffective = get().isConnected;
    const effective = realConnected && !get().manualOffline;

    set({ realConnected, isConnected: effective });
    triggerSyncOnReconnect(prevEffective, effective);
  });

  return {
    isConnected: true,
    realConnected: true,
    manualOffline: false,
    setManualOffline: (manualOffline: boolean) => {
      const prevEffective = get().isConnected;
      const effective = get().realConnected && !manualOffline;

      set({ manualOffline, isConnected: effective });
      triggerSyncOnReconnect(prevEffective, effective);
    },
  };
});
