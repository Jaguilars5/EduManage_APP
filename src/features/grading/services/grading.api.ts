import apiClient from "../../../shared/services/api.client";
import { tssApi } from "../../../shared/api/teacherSubjectSections.api";
import { enrollmentsApi } from "../../../shared/api/enrollments.api";
import { DEFAULT_PAGE_SIZE } from "../../../constants/index";
import type { ResponseApi, PaginatedData } from "../../../shared/types/api.types";
import type {
  TeacherSubjectSection,
  Enrollment,
} from "../../../shared/types/attendance.types";
import type {
  EvaluativeActivity,
  TakeByActivityResponseT,
  GradingContextT,
} from "../types/grading.types";
import { buildGradingContextFromResponse } from "./gradingResolveContext";

const TAKE_BY_ACTIVITY_URL = "/api/grading/student-notes/take-by-activity/";

interface RawStudentNote {
  id: number;
  uuid: string;
  enrollment: number;
  enrollment_name: string;
  evaluative_activity: number;
  evaluative_activity_title: string;
  grading_mode: string;
  numeric_score: string | null;
  teacher_observation: string;
  sync_version: number;
  sync_status: string;
}

export const gradingApi = {
  async fetchTssOptions(userId: number): Promise<TeacherSubjectSection[]> {
    return tssApi.fetchActive(userId);
  },

  async fetchEnrollments(sectionId: number): Promise<Enrollment[]> {
    return enrollmentsApi.fetchBySection(sectionId);
  },

  async fetchActivities(tssId: number): Promise<EvaluativeActivity[]> {
    const all: EvaluativeActivity[] = [];
    let url: string | null = `/api/grading/evaluative-activities/?teacher_subject_section=${tssId}&page_size=${DEFAULT_PAGE_SIZE}`;
    while (url) {
      const res: { data: ResponseApi<PaginatedData<EvaluativeActivity>> } = await apiClient.get(url);
      const page: PaginatedData<EvaluativeActivity> | undefined = res.data.data;
      all.push(...(page?.results ?? []));
      url = page?.next ?? null;
    }
    return all;
  },

  async fetchRosterWithContext(
    activityId: number,
    tssId: number,
  ): Promise<TakeByActivityResponseT> {
    const { data } = await apiClient.get<
      ResponseApi<TakeByActivityResponseT>
    >(TAKE_BY_ACTIVITY_URL, {
      params: {
        evaluative_activity_id: activityId,
        teacher_subject_section_id: tssId,
      },
    });
    return data.data;
  },

  async fetchExistingNotes(
    activityId: number,
  ): Promise<RawStudentNote[]> {
    const all: RawStudentNote[] = [];
    let url: string | null = `/api/grading/student-notes/?evaluative_activity=${activityId}&page_size=${DEFAULT_PAGE_SIZE}`;
    while (url) {
      const res: { data: ResponseApi<PaginatedData<RawStudentNote>> } = await apiClient.get(url);
      const page: PaginatedData<RawStudentNote> | undefined = res.data.data;
      all.push(...(page?.results ?? []));
      url = page?.next ?? null;
    }
    return all;
  },

  async extendDueDate(
    activityId: number,
    dueDate: string,
    reason: string,
  ): Promise<void> {
    await apiClient.patch(
      `/api/grading/evaluative-activities/${activityId}/`,
      {
        due_date: dueDate,
        due_date_change_reason: reason,
      },
    );
  },
};
