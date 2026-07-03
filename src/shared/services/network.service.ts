import NetInfo from "@react-native-community/netinfo";
import { create } from "zustand";
import { eventBus } from "../utils/eventBus";

export const NETWORK_RECONNECT_EVENT = "network:reconnect";

interface NetworkState {
  isConnected: boolean;
  realConnected: boolean;
  manualOffline: boolean;
  setManualOffline: (offline: boolean) => void;
}

function notifyReconnect(prev: boolean, next: boolean) {
  if (!next || prev) return;
  eventBus.emit(NETWORK_RECONNECT_EVENT);
}

export const useNetworkStore = create<NetworkState>((set, get) => {
  NetInfo.addEventListener((state) => {
    const realConnected = state.isConnected ?? false;
    const prevEffective = get().isConnected;
    const effective = realConnected && !get().manualOffline;

    set({ realConnected, isConnected: effective });
    notifyReconnect(prevEffective, effective);
  });

  return {
    isConnected: true,
    realConnected: true,
    manualOffline: false,
    setManualOffline: (manualOffline: boolean) => {
      const prevEffective = get().isConnected;
      const effective = get().realConnected && !manualOffline;

      set({ manualOffline, isConnected: effective });
      notifyReconnect(prevEffective, effective);
    },
  };
});
