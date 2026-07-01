import { useCallback } from "react";
import { useScheduleStore } from "../store/schedule.store";
import { scheduleService } from "../services/schedule.service";

export const useSchedule = () => {
  const store = useScheduleStore();

  const loadSchedule = useCallback(async () => {
    store.setLoading(true);
    store.setError(null);
    try {
      const entries = await scheduleService.getSchedule();
      store.setEntries(entries);
    } catch (err) {
      store.setError(
        err instanceof Error ? err.message : "Error al cargar el horario",
      );
    } finally {
      store.setLoading(false);
    }
  }, []);

  return { ...store, loadSchedule };
};
