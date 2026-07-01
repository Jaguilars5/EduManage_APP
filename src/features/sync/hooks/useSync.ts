import { useEffect, useCallback } from "react";
import { useNetworkStore } from "../../../shared/services/network.service";
import { syncService } from "../services/sync.service";
import { queueService } from "../services/queue.service";
import { attendanceReplicateService } from "../../attendance/services/attendanceReplicate.service";
import { conductReplicateService } from "../../behavior/services/conductReplicate.service";
import { gradingReplicateService } from "../../grading/services/gradingReplicate.service";
import { useState } from "react";

const countAllPending = async (): Promise<number> => {
  const [queueCount, dirtyAttendance, dirtyConduct, dirtyGrading] =
    await Promise.all([
      queueService.countPending(),
      attendanceReplicateService.countDirty(),
      conductReplicateService.countDirty(),
      gradingReplicateService.countDirty(),
    ]);
  return queueCount + dirtyAttendance + dirtyConduct + dirtyGrading;
};

export const useSync = () => {
  const isConnected = useNetworkStore((s) => s.isConnected);
  const [pendingCount, setPendingCount] = useState(0);

  const refreshPendingCount = useCallback(async () => {
    setPendingCount(await countAllPending());
  }, []);

  useEffect(() => {
    refreshPendingCount();
    const interval = setInterval(refreshPendingCount, 30000);
    return () => clearInterval(interval);
  }, [refreshPendingCount]);

  useEffect(() => {
    if (!isConnected) return;

    syncService.fullSync().then(() => refreshPendingCount());

    const retryInterval = setInterval(async () => {
      const count = await countAllPending();
      if (count > 0) {
        await syncService.fullSync();
        refreshPendingCount();
      }
    }, 10000);

    return () => clearInterval(retryInterval);
  }, [isConnected, refreshPendingCount]);

  return { isConnected, pendingCount, refreshPendingCount };
};
