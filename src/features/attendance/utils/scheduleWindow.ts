export interface ScheduleWindowContext {
  startTime: string;
  endTime: string;
  attendanceDate: string;
}

export type ScheduleWindowLockReason =
  | "before_class"
  | "after_class"
  | "past_registered"
  | "future_date"
  | null;

const toIsoDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getTodayLocal = (): string => toIsoDate(new Date());

const parseTimeToMinutes = (timeStr: string): number => {
  const [hours, minutes] = timeStr.slice(0, 5).split(":").map(Number);
  return hours * 60 + minutes;
};

const getCurrentTimeMinutes = (now = new Date()): number =>
  now.getHours() * 60 + now.getMinutes();

const formatTimeRange = (startTime: string, endTime: string): string =>
  `${startTime.slice(0, 5)} - ${endTime.slice(0, 5)}`;

export function getScheduleWindowLockReason(
  ctx: ScheduleWindowContext | null,
  today: string = getTodayLocal(),
  now = new Date(),
): ScheduleWindowLockReason {
  if (!ctx) return null;

  const { attendanceDate, startTime, endTime } = ctx;
  if (attendanceDate > today) return "future_date";

  if (attendanceDate < today) {
    return "past_registered";
  }

  const currentMinutes = getCurrentTimeMinutes(now);
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);

  if (currentMinutes < startMinutes) return "before_class";
  if (currentMinutes > endMinutes) return "after_class";
  return null;
}

export function canEditAttendanceStatus(
  entry: {
    originalAttendanceStatusId: number | null;
    attendanceStatusId: number | null;
    absenceTypeId: number | null;
    originalAbsenceTypeId: number | null;
  },
  ctx: ScheduleWindowContext | null,
  today: string = getTodayLocal(),
  now = new Date(),
): { allowed: boolean; reason: string | null } {
  if (!ctx) return { allowed: true, reason: null };

  const timeLabel = formatTimeRange(ctx.startTime, ctx.endTime);
  const lockReason = getScheduleWindowLockReason(ctx, today, now);
  const hasRegistered = entry.originalAttendanceStatusId !== null;

  if (lockReason === "future_date") {
    return {
      allowed: false,
      reason: "No se puede registrar asistencia para una fecha futura.",
    };
  }

  if (lockReason === "before_class") {
    return {
      allowed: false,
      reason: `La asistencia solo puede registrarse durante el horario de clase (${timeLabel}). La clase aún no ha comenzado.`,
    };
  }

  if (lockReason === "past_registered" && hasRegistered) {
    return {
      allowed: false,
      reason:
        "No se puede modificar asistencia ya registrada de un día anterior.",
    };
  }

  if (lockReason === "after_class" && hasRegistered) {
    return {
      allowed: false,
      reason: `El horario de clase (${timeLabel}) ya finalizó. No puede modificar asistencias ya registradas.`,
    };
  }

  return { allowed: true, reason: null };
}

export function isAttendanceStatusChanging(entry: {
  originalAttendanceStatusId: number | null;
  attendanceStatusId: number | null;
  absenceTypeId: number | null;
  originalAbsenceTypeId: number | null;
}): boolean {
  if (entry.attendanceStatusId !== entry.originalAttendanceStatusId) {
    return true;
  }
  if (entry.absenceTypeId !== entry.originalAbsenceTypeId) {
    return true;
  }
  return false;
}

export function getScheduleWindowMessage(
  ctx: ScheduleWindowContext | null,
  roster: {
    originalAttendanceStatusId: number | null;
    attendanceStatusId: number | null;
    absenceTypeId: number | null;
    originalAbsenceTypeId: number | null;
  }[],
  today: string = getTodayLocal(),
  now = new Date(),
): string | null {
  if (!ctx) return null;

  const timeLabel = formatTimeRange(ctx.startTime, ctx.endTime);
  const lockReason = getScheduleWindowLockReason(ctx, today, now);

  if (lockReason === "future_date") {
    return `Fecha futura (${ctx.attendanceDate}). No se puede registrar asistencia.`;
  }

  if (lockReason === "before_class") {
    return `Horario: ${timeLabel}. La clase aún no ha comenzado; no puede registrar asistencia todavía.`;
  }

  if (lockReason === "after_class") {
    const lockedCount = roster.filter(
      (entry) =>
        entry.originalAttendanceStatusId !== null &&
        !canEditAttendanceStatus(entry, ctx, today, now).allowed,
    ).length;
    if (lockedCount > 0) {
      return `El horario (${timeLabel}) ya finalizó. Puede registrar asistencia por primera vez, pero ${lockedCount} estudiante(s) con registro previo no se pueden modificar.`;
    }
    return `El horario (${timeLabel}) ya finalizó. Aún puede registrar la primera asistencia de cada estudiante.`;
  }

  if (lockReason === "past_registered") {
    const lockedCount = roster.filter(
      (entry) =>
        entry.originalAttendanceStatusId !== null &&
        !canEditAttendanceStatus(entry, ctx, today, now).allowed,
    ).length;
    if (lockedCount > 0) {
      return `Fecha anterior (${ctx.attendanceDate}). Puede registrar asistencia nueva, pero ${lockedCount} estudiante(s) con registro previo no se pueden modificar.`;
    }
    return `Fecha anterior (${ctx.attendanceDate}). Puede registrar la primera asistencia de cada estudiante.`;
  }

  return `Horario de clase: ${timeLabel}. Puede registrar y modificar asistencia durante el bloque.`;
}
