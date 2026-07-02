import { View, Text, TouchableOpacity } from "react-native";
import { AttendanceStatus, AbsenceType } from "../../../shared/types/attendance.types";

interface Props {
  selectedStatusId: number | null;
  selectedAbsenceTypeId: number | null;
  statuses: AttendanceStatus[];
  absenceTypes: AbsenceType[];
  disabled?: boolean;
  onStatusChange: (statusId: number | null) => void;
  onAbsenceTypeChange: (typeId: number | null) => void;
}

const STATUS_COLORS: Record<string, string> = {
  PRESENTE: "bg-green-500",
  AUSENTE: "bg-red-500",
  JUSTIFICADO: "bg-yellow-500",
  RETRASO: "bg-orange-500",
};

export default function StatusSelector({
  selectedStatusId,
  selectedAbsenceTypeId,
  statuses,
  absenceTypes,
  disabled = false,
  onStatusChange,
  onAbsenceTypeChange,
}: Props) {
  const selectedStatus = statuses.find((s) => s.id === selectedStatusId);

  return (
    <View>
      <View className="flex-row flex-wrap gap-1">
        {statuses.map((status) => (
          <TouchableOpacity
            key={status.id}
            disabled={disabled}
            className={`px-3 py-1.5 rounded-full border ${
              selectedStatusId === status.id
                ? `${STATUS_COLORS[status.code] ?? "bg-blue-500"} border-transparent`
                : "border-gray-300 bg-white"
            } ${disabled ? "opacity-50" : ""}`}
            onPress={() =>
              !disabled &&
              onStatusChange(selectedStatusId === status.id ? null : status.id)
            }
          >
            <Text
              className={`text-xs font-medium ${
                selectedStatusId === status.id ? "text-white" : "text-gray-700"
              }`}
            >
              {status.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {selectedStatus?.code === "AUSENTE" && (
        <View className="flex-row flex-wrap gap-1 mt-2">
          {absenceTypes.map((type) => (
            <TouchableOpacity
              key={type.id}
              disabled={disabled}
              className={`px-3 py-1.5 rounded-full border ${
                selectedAbsenceTypeId === type.id
                  ? "bg-red-100 border-red-300"
                  : "border-gray-200 bg-gray-50"
              } ${disabled ? "opacity-50" : ""}`}
              onPress={() =>
                !disabled &&
                onAbsenceTypeChange(
                  selectedAbsenceTypeId === type.id ? null : type.id,
                )
              }
            >
              <Text
                className={`text-xs ${
                  selectedAbsenceTypeId === type.id
                    ? "text-red-700"
                    : "text-gray-600"
                }`}
              >
                {type.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}
