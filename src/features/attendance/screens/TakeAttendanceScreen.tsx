import { useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { ArrowLeft, Save, Wifi, WifiOff } from "lucide-react-native";
import { useAttendance } from "../hooks/useAttendance";
import { useAttendanceStore } from "../store/attendance.store";
import { useNetworkStore } from "../../../shared/services/network.service";
import { useSync } from "../../sync/hooks/useSync";
import StudentAttendanceRow from "../components/StudentAttendanceRow";

interface Props {
  tssId: number;
  date: string;
  periodId: number;
  classScheduleId: number;
  onBack: () => void;
}

export default function TakeAttendanceScreen({
  tssId,
  date,
  periodId,
  classScheduleId,
  onBack,
}: Props) {
  const {
    sessionStudents,
    isLoading,
    isSaving,
    attendanceStatuses,
    absenceTypes,
    loadSession,
    save,
    updateSessionStudent,
  } = useAttendance();

  const isConnected = useNetworkStore((s) => s.isConnected);
  const { refreshPendingCount } = useSync();

  useEffect(() => {
    loadSession(tssId, date, periodId, classScheduleId);
  }, [tssId, date, periodId, classScheduleId]);

  const handleSave = useCallback(async () => {
    try {
      await save(date, classScheduleId);
      await refreshPendingCount();
      Alert.alert(
        "Guardado",
        isConnected
          ? "Asistencia guardada correctamente"
          : "Asistencia guardada localmente. Se sincronizará al recuperar la conexión.",
      );
    } catch (err) {
      Alert.alert(
        "Error",
        err instanceof Error
          ? `No se pudo guardar la asistencia: ${err.message}`
          : "No se pudo guardar la asistencia. Inténtalo de nuevo.",
      );
    }
  }, [save, date, classScheduleId, isConnected, refreshPendingCount]);

  if (isLoading) {
    return (
      <View className="flex-1 justify-center items-center">
        <ActivityIndicator size="large" color="#2563EB" />
        <Text className="mt-2 text-gray-500">Cargando estudiantes...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      <View className="bg-white px-4 py-3 flex-row items-center justify-between border-b border-gray-200">
        <TouchableOpacity onPress={onBack} className="flex-row items-center">
          <ArrowLeft size={22} color="#4B5563" />
        </TouchableOpacity>

        <View className="flex-row items-center">
          {isConnected ? (
            <Wifi size={16} color="#16A34A" />
          ) : (
            <WifiOff size={16} color="#DC2626" />
          )}
          <Text className="text-xs text-gray-500 ml-1">
            {isConnected ? "En línea" : "Sin conexión"}
          </Text>
        </View>
      </View>

      <View className="px-4 py-3 bg-white border-b border-gray-100">
        <Text className="text-sm text-gray-500">
          {useAttendanceStore.getState().selectedTss?.subject_offering_name} -{" "}
          {date}
        </Text>
        <Text className="text-xs text-gray-400 mt-1">
          {sessionStudents.filter((s) => s.attendanceStatusId !== null).length}{" "}
          de {sessionStudents.length} marcados
        </Text>
      </View>

      <FlatList
        data={sessionStudents}
        keyExtractor={(item) => item.enrollmentId.toString()}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <StudentAttendanceRow
            entry={item}
            statuses={attendanceStatuses}
            absenceTypes={absenceTypes}
            onStatusChange={(statusId) =>
              updateSessionStudent(item.enrollmentId, {
                attendanceStatusId: statusId,
              })
            }
            onAbsenceTypeChange={(typeId) =>
              updateSessionStudent(item.enrollmentId, {
                absenceTypeId: typeId,
              })
            }
            onObservationChange={(text) =>
              updateSessionStudent(item.enrollmentId, { observation: text })
            }
          />
        )}
      />

      <View className="px-4 py-3 bg-white border-t border-gray-200">
        <TouchableOpacity
          className="bg-blue-600 rounded-xl py-4 items-center flex-row justify-center"
          onPress={handleSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Save size={20} color="white" />
              <Text className="text-white font-semibold ml-2">
                Guardar Asistencia
              </Text>
            </>
          )}
        </TouchableOpacity>

        {!isConnected && (
          <Text className="text-yellow-600 text-xs text-center mt-2">
            Sin conexión — los datos se sincronizarán automáticamente
          </Text>
        )}
      </View>
    </View>
  );
}
