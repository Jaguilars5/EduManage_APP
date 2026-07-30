import { useEffect, useCallback, useRef } from "react";
import { useState } from "react";
import Toast from "react-native-toast-message";
import { useNetworkStore, NETWORK_RECONNECT_EVENT } from "../../../shared/services/network.service";
import { eventBus } from "../../../shared/utils/eventBus";
import { syncService } from "../services/sync.service";
import { queueService } from "../services/queue.service";
import { attendanceReplicateService } from "../../attendance/services/attendanceReplicate.service";
import { conductReplicateService } from "../../behavior/services/conductReplicate.service";
import { gradingReplicateService } from "../../grading/services/gradingReplicate.service";
import { SYNC_RETRY_INTERVAL_MS, MIN_SYNC_GAP_MS, PENDING_COUNT_POLL_MS } from "../../../constants/index";

export type SyncStatus = "idle" | "syncing" | "success" | "error";

const countAllPending = async (): Promise<number> => {
  const queueCount = await queueService.countPending();
  const dirtyAttendance = await attendanceReplicateService.countDirty();
  const dirtyConduct = await conductReplicateService.countDirty();
  const dirtyGrading = await gradingReplicateService.countDirty();
  return queueCount + dirtyAttendance + dirtyConduct + dirtyGrading;
};

export const useSync = () => {
  const isConnected = useNetworkStore((s) => s.isConnected);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const lastSyncAtRef = useRef(0);
  const wasInErrorRef = useRef(false);

  const refreshPendingCount = useCallback(async () => {
    setPendingCount(await countAllPending());
  }, []);

  const runSyncIfDue = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastSyncAtRef.current < MIN_SYNC_GAP_MS) return;
    lastSyncAtRef.current = now;
    setSyncStatus("syncing");
    const result = await syncService.fullSync();
    if (result.success) {
      setSyncStatus("success");
      setLastError(null);
      setLastSyncAt(new Date().toISOString());
      if (wasInErrorRef.current) {
        Toast.show({
          type: "success",
          text1: "Sincronización exitosa",
          text2: "Todos los datos se guardaron correctamente.",
          visibilityTime: 3000,
        });
      }
      wasInErrorRef.current = false;
    } else {
      setSyncStatus("error");
      const msg = result.error || "Error de conexión";
      setLastError(msg);
      if (!wasInErrorRef.current) {
        Toast.show({
          type: "error",
          text1: "Sincronización fallida",
          text2: "No se pudieron enviar algunos datos. Verifica tu conexión y se reintentará automáticamente.",
          visibilityTime: 4000,
        });
      }
      wasInErrorRef.current = true;
    }
    await refreshPendingCount();
  }, [refreshPendingCount]);

  useEffect(() => {
    syncService.getSyncTimestamp().then((ts) => {
      setLastSyncAt(ts);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    refreshPendingCount();
    const interval = setInterval(refreshPendingCount, PENDING_COUNT_POLL_MS);
    return () => clearInterval(interval);
  }, [refreshPendingCount]);

  useEffect(() => {
    if (!isConnected) {
      setSyncStatus("idle");
      return;
    }

    runSyncIfDue();

    const unsubscribe = eventBus.on(NETWORK_RECONNECT_EVENT, () => {
      runSyncIfDue();
    });

    const retryInterval = setInterval(async () => {
      const count = await countAllPending();
      if (count > 0) {
        await runSyncIfDue();
      }
    }, SYNC_RETRY_INTERVAL_MS);

    return () => {
      unsubscribe();
      clearInterval(retryInterval);
    };
  }, [isConnected, runSyncIfDue]);

  return { isConnected, pendingCount, syncStatus, lastSyncAt, lastError, refreshPendingCount, runSyncIfDue };
};
