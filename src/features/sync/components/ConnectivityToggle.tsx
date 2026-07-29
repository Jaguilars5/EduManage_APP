import { useState, useMemo } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { Wifi, WifiOff, RefreshCw, AlertTriangle } from "lucide-react-native";
import Toast from "react-native-toast-message";
import { useNetworkStore } from "../../../shared/services/network.service";
import { syncService } from "../services/sync.service";
import { useSync, SyncStatus } from "../hooks/useSync";

function formatLastSync(iso: string | null): string {
  if (!iso) return "Nunca sincronizado";
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return "Recién";
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Hace ${diffHr} h`;
  return date.toLocaleDateString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function getStatusConfig(status: SyncStatus, pendingCount: number, isConnected: boolean) {
  if (pendingCount > 0 && status === "error") {
    return { bg: "bg-red-50", border: "border-red-200", iconColor: "#DC2626", textColor: "text-red-700", label: `${pendingCount} pendientes` };
  }
  if (status === "syncing") {
    return { bg: "bg-blue-50", border: "border-blue-200", iconColor: "#2563EB", textColor: "text-blue-700", label: "Sincronizando…" };
  }
  if (status === "error") {
    return { bg: "bg-amber-50", border: "border-amber-200", iconColor: "#D97706", textColor: "text-amber-700", label: "Error de conexión" };
  }
  if (pendingCount > 0) {
    return { bg: "bg-yellow-50", border: "border-yellow-200", iconColor: "#CA8A04", textColor: "text-yellow-700", label: `${pendingCount} pendientes` };
  }
  if (!isConnected) {
    return { bg: "bg-gray-50", border: "border-gray-200", iconColor: "#6B7280", textColor: "text-gray-600", label: "Sin conexión" };
  }
  return { bg: "bg-green-50", border: "border-green-200", iconColor: "#16A34A", textColor: "text-green-700", label: "Sincronizado" };
}

export default function ConnectivityToggle() {
  const isConnected = useNetworkStore((s) => s.isConnected);
  const manualOffline = useNetworkStore((s) => s.manualOffline);
  const setManualOffline = useNetworkStore((s) => s.setManualOffline);
  const { pendingCount, syncStatus, lastSyncAt, refreshPendingCount, runSyncIfDue } = useSync();
  const [localSyncing, setLocalSyncing] = useState(false);

  const cfg = getStatusConfig(syncStatus, pendingCount, isConnected);
  const displayLabel = useMemo(() => formatLastSync(lastSyncAt), [lastSyncAt]);

  const goOffline = () => {
    setManualOffline(true);
    Toast.show({
      type: "info",
      text1: "Modo sin conexión activado",
      text2: "Los cambios se guardarán localmente.",
    });
  };

  const doReconnect = async () => {
    setLocalSyncing(true);
    setManualOffline(false);
    Toast.show({
      type: "success",
      text1: "Reconectando…",
      text2: "Sincronizando cambios pendientes.",
    });
    try {
      await runSyncIfDue(true);
    } finally {
      await refreshPendingCount();
      setLocalSyncing(false);
    }
  };

  const isPending = localSyncing || syncStatus === "syncing";

  if (manualOffline) {
    return (
      <View className="flex-col">
        <TouchableOpacity
          onPress={doReconnect}
          disabled={isPending}
          className="flex-row items-center px-2.5 py-1.5 rounded-full bg-yellow-50 border border-yellow-200"
        >
          {isPending ? (
            <ActivityIndicator size="small" color="#CA8A04" />
          ) : (
            <WifiOff size={14} color="#CA8A04" />
          )}
          <Text className="text-xs font-medium text-yellow-700 ml-1.5">
            {isPending ? "Sincronizando" : "Reconectar"}
          </Text>
          {pendingCount > 0 && (
            <View className="ml-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-yellow-500 items-center justify-center">
              <Text className="text-[10px] font-bold text-white">
                {pendingCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
        <Text className="text-[10px] text-gray-500 mt-0.5 text-center">{displayLabel}</Text>
      </View>
    );
  }

  const IconComponent = syncStatus === "error" ? AlertTriangle : (isConnected ? Wifi : RefreshCw);

  return (
    <TouchableOpacity
      onPress={pendingCount > 0 ? doReconnect : goOffline}
      className={`flex-row items-center px-2.5 py-1.5 rounded-full ${cfg.bg} border ${cfg.border}`}
    >
      {isPending ? (
        <ActivityIndicator size="small" color={cfg.iconColor} />
      ) : (
        <IconComponent size={14} color={cfg.iconColor} />
      )}
      <Text className={`text-xs font-medium ${cfg.textColor} ml-1.5`}>
        {cfg.label}
      </Text>
      {pendingCount > 0 && (
        <View className={`ml-1.5 min-w-[18px] h-[18px] px-1 rounded-full items-center justify-center ${syncStatus === "error" ? "bg-red-500" : "bg-yellow-500"}`}>
          <Text className="text-[10px] font-bold text-white">
            {pendingCount}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
