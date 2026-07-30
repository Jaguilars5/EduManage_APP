import { getDb } from "../../../shared/database/database";
import type { EvaluativeActivity, GradingContextT } from "../types/grading.types";

type PeriodSourceT = {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  grades_locked?: boolean;
};

function buildGradingContext(
  activity: { id: number; title: string; dueDate: string },
  period: PeriodSourceT,
): GradingContextT {
  return {
    activityId: activity.id,
    activityTitle: activity.title,
    dueDate: activity.dueDate,
    periodId: period.id,
    periodName: period.name,
    periodStartDate: period.start_date,
    periodEndDate: period.end_date,
    gradesLocked: period.grades_locked ?? false,
  };
}

export function buildGradingContextFromResponse(
  activity: { id: number; title: string; due_date?: string },
  period: PeriodSourceT,
): GradingContextT {
  return buildGradingContext(
    {
      id: activity.id,
      title: activity.title,
      dueDate: activity.due_date ?? "",
    },
    period,
  );
}

export async function resolveOfflineGradingContext(
  activity: EvaluativeActivity,
): Promise<GradingContextT> {
  const db = getDb();

  const cached = await db.getFirstAsync<{
    period_id: number | null;
    period_name: string | null;
    period_start_date: string | null;
    period_end_date: string | null;
    grades_locked: number | null;
  }>(
    `SELECT period_id, period_name, period_start_date, period_end_date, grades_locked
     FROM evaluative_activities_cache WHERE id = ?`,
    activity.id,
  );

  if (cached?.period_id && cached.period_start_date && cached.period_end_date) {
    return buildGradingContext(
      {
        id: activity.id,
        title: activity.title,
        dueDate: activity.due_date,
      },
      {
        id: cached.period_id,
        name: cached.period_name ?? "",
        start_date: cached.period_start_date,
        end_date: cached.period_end_date,
        grades_locked: !!cached.grades_locked,
      },
    );
  }

  const periods = await db.getAllAsync<{
    id: number;
    name: string;
    start_date: string;
    end_date: string;
    grades_locked?: number;
  }>("SELECT id, name, start_date, end_date, grades_locked FROM academic_periods");

  const dueDate = (activity.due_date ?? "").slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);
  const matched =
    periods.find(
      (p) =>
        p.start_date.slice(0, 10) <= dueDate &&
        p.end_date.slice(0, 10) >= dueDate,
    ) ??
    periods.find(
      (p) =>
        p.start_date.slice(0, 10) <= today &&
        p.end_date.slice(0, 10) >= today,
    );

  if (!matched) {
    throw new Error(
      "No se pudo determinar el período académico de la actividad.",
    );
  }

  return buildGradingContext(
    {
      id: activity.id,
      title: activity.title,
      dueDate: activity.due_date,
    },
    {
      id: matched.id,
      name: matched.name,
      start_date: matched.start_date,
      end_date: matched.end_date,
      grades_locked: !!matched.grades_locked,
    },
  );
}

export async function cacheGradingContext(
  activityId: number,
  period: PeriodSourceT,
): Promise<void> {
  const db = getDb();
  await db.runAsync(
    `UPDATE evaluative_activities_cache
     SET period_id = ?, period_name = ?, period_start_date = ?, period_end_date = ?, grades_locked = ?
     WHERE id = ?`,
    period.id,
    period.name,
    period.start_date,
    period.end_date,
    period.grades_locked ? 1 : 0,
    activityId,
  );
}
