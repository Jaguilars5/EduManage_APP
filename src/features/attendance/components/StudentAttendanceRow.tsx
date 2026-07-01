import { View, Text, TextInput } from "react-native";
import { AttendanceSessionStudent, AttendanceStatus, AbsenceType } from "../../../shared/types/attendance.types";
import StatusSelector from "./StatusSelector";

interface Props {
  entry: AttendanceSessionStudent;
  statuses: AttendanceStatus[];
  absenceTypes: AbsenceType[];
  onStatusChange: (statusId: number | null) => void;
  onAbsenceTypeChange: (typeId: number | null) => void;
  onObservationChange: (text: string) => void;
}

export default function StudentAttendanceRow({
  entry,
  statuses,
  absenceTypes,
  onStatusChange,
  onAbsenceTypeChange,
  onObservationChange,
}: Props) {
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
        onStatusChange={onStatusChange}
        onAbsenceTypeChange={onAbsenceTypeChange}
      />

      <TextInput
        className="border border-gray-200 rounded-lg px-3 py-2 text-sm mt-2"
        placeholder="Observación (opcional)"
        value={entry.observation}
        onChangeText={onObservationChange}
      />
    </View>
  );
}
