import { gradingApi } from "./grading.api";
import { gradingRepo } from "./grading.repository";
import { enrollmentsRepo } from "../../../shared/database/repositories/enrollments.repo";
import type {
  TeacherSubjectSection,
  Enrollment,
} from "../../../shared/types/attendance.types";
import type {
  GradingRosterEntry,
  EvaluativeActivity,
  RosterWithContextT,
  GradingContextT,
} from "../types/grading.types";

export const gradingService = {
  async fetchTssOptions(userId: number): Promise<TeacherSubjectSection[]> {
    return gradingApi.fetchTssOptions(userId);
  },

  async fetchEnrollments(sectionId: number, isOnline: boolean): Promise<Enrollment[]> {
    if (isOnline) {
      const items = await gradingApi.fetchEnrollments(sectionId);
      await enrollmentsRepo.cacheAll(items);
      return items;
    }
    return enrollmentsRepo.getBySection(sectionId);
  },

  async fetchActivities(tssId: number): Promise<EvaluativeActivity[]> {
    const items = await gradingApi.fetchActivities(tssId);
    await gradingRepo.cacheActivities(items, tssId);
    return items;
  },

  async fetchRosterWithContext(
    activityId: number,
    tssId: number,
    activity: EvaluativeActivity,
    enrollments: Enrollment[],
    isOnline: boolean,
  ): Promise<RosterWithContextT> {
    if (isOnline) {
      const payload = await gradingApi.fetchRosterWithContext(activityId, tssId);
      if (!payload?.academic_period || !payload.evaluative_activity?.due_date) {
        throw new Error(
          "No se pudo determinar el período académico de la actividad.",
        );
      }

      return gradingRepo.buildRosterFromOnline(payload, enrollments, activityId);
    }

    return gradingRepo.buildRosterFromOffline(activity, enrollments, activityId);
  },

  async fetchExistingNotes(
    activityId: number,
    isOnline: boolean,
  ): Promise<GradingRosterEntry[]> {
    if (isOnline) {
      const rows = await gradingApi.fetchExistingNotes(activityId);
      return gradingRepo.syncNotesFromApi(rows);
    }

    return gradingRepo.fetchExistingNotesOffline(activityId);
  },

  buildRoster(
    enrollments: Enrollment[],
    existingNotes: GradingRosterEntry[],
  ): GradingRosterEntry[] {
    return gradingRepo.buildRoster(enrollments, existingNotes);
  },

  async saveNotes(
    records: GradingRosterEntry[],
    activityId: number,
    _tssId: number,
    isOnline: boolean,
  ): Promise<void> {
    return gradingRepo.saveNotes(records, activityId, isOnline);
  },

  async extendDueDate(
    gradingContext: GradingContextT,
    dueDate: string,
    reason: string,
  ): Promise<void> {
    await gradingApi.extendDueDate(gradingContext.activityId, dueDate, reason);
    await gradingRepo.updateCachedDueDate(gradingContext.activityId, dueDate);
  },
};
