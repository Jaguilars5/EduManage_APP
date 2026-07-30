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

NetInfo.addEventListener((state) => {
  const store = useNetworkStore.getState();
  const realConnected = state.isConnected ?? false;
  const prevEffective = store.isConnected;
  const effective = realConnected && !store.manualOffline;

  useNetworkStore.setState({ realConnected, isConnected: effective });
  notifyReconnect(prevEffective, effective);
});

export const useNetworkStore = create<NetworkState>((set, get) => {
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
