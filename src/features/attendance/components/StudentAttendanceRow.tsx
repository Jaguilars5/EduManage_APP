import { View, Text, TextInput } from "react-native";
import {
  AttendanceSessionStudent,
  AttendanceStatus,
  AbsenceType,
} from "../../../shared/types/attendance.types";
import StatusSelector from "./StatusSelector";
import {
  canEditAttendanceStatus,
  type ScheduleWindowContext,
} from "../utils/scheduleWindow";

interface Props {
  entry: AttendanceSessionStudent;
  scheduleWindow: ScheduleWindowContext | null;
  statuses: AttendanceStatus[];
  absenceTypes: AbsenceType[];
  onStatusChange: (statusId: number | null) => void;
  onAbsenceTypeChange: (typeId: number | null) => void;
  onObservationChange: (text: string) => void;
}

export default function StudentAttendanceRow({
  entry,
  scheduleWindow,
  statuses,
  absenceTypes,
  onStatusChange,
  onAbsenceTypeChange,
  onObservationChange,
}: Props) {
  const { allowed, reason } = canEditAttendanceStatus(entry, scheduleWindow);

  return (
    <View className="bg-white rounded-xl p-4 mb-2 border border-gray-100">
      <Text className="text-sm font-semibold text-gray-900 mb-2">
        {entry.studentName}
      </Text>

      <StatusSelector
        selectedStatusId={entry.attendanceStatusId}
        selectedAbsenceTypeId={entry.absenceTypeId}
        statuses={statuses}
        absenceTypes={absenceTypes}
        disabled={!allowed}
        onStatusChange={onStatusChange}
        onAbsenceTypeChange={onAbsenceTypeChange}
      />

      {!allowed && reason ? (
        <Text className="text-xs text-amber-700 mt-1">{reason}</Text>
      ) : null}

      <TextInput
        className="border border-gray-200 rounded-lg px-3 py-2 text-sm mt-2"
        placeholder="Observación (opcional)"
        value={entry.observation}
        onChangeText={onObservationChange}
      />
    </View>
  );
}
