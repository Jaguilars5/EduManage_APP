import { useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { Wifi, WifiOff, RefreshCw } from "lucide-react-native";
import Toast from "react-native-toast-message";
import { useNetworkStore } from "../../../shared/services/network.service";
import { syncService } from "../services/sync.service";
import { useSync } from "../hooks/useSync";

export default function ConnectivityToggle() {
  const isConnected = useNetworkStore((s) => s.isConnected);
  const manualOffline = useNetworkStore((s) => s.manualOffline);
  const setManualOffline = useNetworkStore((s) => s.setManualOffline);
  const { pendingCount, refreshPendingCount } = useSync();
  const [syncing, setSyncing] = useState(false);

  const goOffline = () => {
    setManualOffline(true);
    Toast.show({
      type: "info",
      text1: "Modo sin conexión activado",
      text2: "Los cambios se guardarán localmente.",
    });
  };

  const reconnect = async () => {
    setSyncing(true);
    setManualOffline(false);
    Toast.show({
      type: "success",
      text1: "Reconectando…",
      text2: "Sincronizando cambios pendientes.",
    });
    try {
      await syncService.fullSync();
    } finally {
      await refreshPendingCount();
      setSyncing(false);
    }
  };

  if (manualOffline) {
    return (
      <TouchableOpacity
        onPress={reconnect}
        disabled={syncing}
        className="flex-row items-center px-2.5 py-1.5 rounded-full bg-yellow-50 border border-yellow-200"
      >
        {syncing ? (
          <ActivityIndicator size="small" color="#CA8A04" />
        ) : (
          <WifiOff size={14} color="#CA8A04" />
        )}
        <Text className="text-xs font-medium text-yellow-700 ml-1.5">
          {syncing ? "Sincronizando" : "Reconectar"}
        </Text>
        {pendingCount > 0 && (
          <View className="ml-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-yellow-500 items-center justify-center">
            <Text className="text-[10px] font-bold text-white">
              {pendingCount}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={goOffline}
      className="flex-row items-center px-2.5 py-1.5 rounded-full bg-green-50 border border-green-200"
    >
      {isConnected ? (
        <Wifi size={14} color="#16A34A" />
      ) : (
        <RefreshCw size={14} color="#16A34A" />
      )}
      <Text className="text-xs font-medium text-green-700 ml-1.5">
        Simular offline
      </Text>
      {pendingCount > 0 && (
        <View className="ml-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-green-500 items-center justify-center">
          <Text className="text-[10px] font-bold text-white">
            {pendingCount}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
