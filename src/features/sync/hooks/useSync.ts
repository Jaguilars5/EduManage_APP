import { useEffect, useCallback, useRef } from "react";
import { useNetworkStore } from "../../../shared/services/network.service";
import { syncService } from "../services/sync.service";
import { queueService } from "../services/queue.service";
import { attendanceReplicateService } from "../../attendance/services/attendanceReplicate.service";
import { conductReplicateService } from "../../behavior/services/conductReplicate.service";
import { gradingReplicateService } from "../../grading/services/gradingReplicate.service";
import { useState } from "react";

const SYNC_RETRY_INTERVAL_MS = 60_000;
const MIN_SYNC_GAP_MS = 15_000;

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
  const lastSyncAtRef = useRef(0);

  const refreshPendingCount = useCallback(async () => {
    setPendingCount(await countAllPending());
  }, []);

  const runSyncIfDue = useCallback(async () => {
    const now = Date.now();
    if (now - lastSyncAtRef.current < MIN_SYNC_GAP_MS) return;
    lastSyncAtRef.current = now;
    await syncService.fullSync();
    await refreshPendingCount();
  }, [refreshPendingCount]);

  useEffect(() => {
    refreshPendingCount();
    const interval = setInterval(refreshPendingCount, 30000);
    return () => clearInterval(interval);
  }, [refreshPendingCount]);

  useEffect(() => {
    if (!isConnected) return;

    runSyncIfDue();

    const retryInterval = setInterval(async () => {
      const count = await countAllPending();
      if (count > 0) {
        await runSyncIfDue();
      }
    }, SYNC_RETRY_INTERVAL_MS);

    return () => clearInterval(retryInterval);
  }, [isConnected, runSyncIfDue]);

  return { isConnected, pendingCount, refreshPendingCount };
};
