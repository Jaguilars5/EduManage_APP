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
import { useGrading } from "../hooks/useGrading";
import { useNetworkStore } from "../../../shared/services/network.service";
import { useGradingStore } from "../store/grading.store";
import NoteRow from "../components/NoteRow";
import GradingSummary from "../components/GradingSummary";

interface Props {
  tssId: number;
  activityId: number;
  onBack: () => void;
}

export default function GradingEntryScreen({
  tssId,
  activityId,
  onBack,
}: Props) {
  const {
    roster,
    isLoading,
    isSaving,
    selectActivity,
    save,
    updateRosterEntry,
  } = useGrading();
  const isConnected = useNetworkStore((s) => s.isConnected);
  const selectedActivity = useGradingStore((s) => s.selectedActivity);
  const selectedTss = useGradingStore((s) => s.selectedTss);

  useEffect(() => {
    if (activityId) selectActivity(activityId);
  }, [activityId]);

  const handleSave = useCallback(async () => {
    try {
      await save();
      Alert.alert(
        "Guardado",
        isConnected
          ? "Calificaciones guardadas correctamente"
          : "Calificaciones guardadas localmente. Se sincronizarán al recuperar la conexión.",
      );
    } catch (err) {
      Alert.alert(
        "Error",
        err instanceof Error
          ? `No se pudo guardar: ${err.message}`
          : "No se pudo guardar. Inténtalo de nuevo.",
      );
    }
  }, [save, isConnected]);

  const gradedCount = roster.filter((r) => r.numericScore !== null).length;
  const maxScore = selectedActivity ? Number(selectedActivity.max_score) : 10;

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

      {selectedActivity && (
        <View className="bg-white px-4 py-2 border-b border-gray-100">
          <Text className="text-sm font-semibold text-gray-900">
            {selectedActivity.title}
          </Text>
          <Text className="text-xs text-gray-500">
            Punt. máx: {selectedActivity.max_score} — Vence:{" "}
            {selectedActivity.due_date}
          </Text>
        </View>
      )}

      <GradingSummary total={roster.length} graded={gradedCount} />

      <FlatList
        data={roster}
        keyExtractor={(item) => item.enrollmentId.toString()}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <NoteRow
            entry={item}
            maxScore={maxScore}
            onScoreChange={(score) =>
              updateRosterEntry(item.enrollmentId, { numericScore: score })
            }
            onObservationChange={(text) =>
              updateRosterEntry(item.enrollmentId, { observation: text })
            }
          />
        )}
      />

      <View className="px-4 py-3 bg-white border-t border-gray-200">
        <TouchableOpacity
          className="bg-emerald-600 rounded-xl py-4 items-center flex-row justify-center"
          onPress={handleSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Save size={20} color="white" />
              <Text className="text-white font-semibold ml-2">
                Guardar Calificaciones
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
