import { useEffect, useCallback, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { ArrowLeft, Save, Wifi, WifiOff } from "lucide-react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { GradingStackParamList } from "../../../app/navigation/GradingNavigator";
import { useGrading } from "../hooks/useGrading";
import { useNetworkStore } from "../../../shared/services/network.service";
import NoteRow from "../components/NoteRow";
import GradingSummary from "../components/GradingSummary";
import GradingBanner from "../components/GradingBanner";
import ExtendDueDateModal from "../components/ExtendDueDateModal";

export default function GradingEntryScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<GradingStackParamList, "GradingEntry">>();
  const { tssId, activityId } = route.params;
  const {
    roster,
    gradingContext,
    maxScore,
    isLoading,
    isSaving,
    canSave,
    selectActivity,
    save,
    updateScore,
    updateRosterEntry,
    extendDueDate,
    reloadActivity,
  } = useGrading();
  const isConnected = useNetworkStore((s) => s.isConnected);

  const [extendDueDateOpen, setExtendDueDateOpen] = useState(false);
  const [extendingDueDate, setExtendingDueDate] = useState(false);
  const [extendDueDateError, setExtendDueDateError] = useState<string | null>(
    null,
  );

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
          ? err.message
          : "No se pudo guardar. Inténtalo de nuevo.",
      );
    }
  }, [save, isConnected]);

  const handleExtendDueDate = useCallback(
    async (dueDate: string, reason: string) => {
      setExtendingDueDate(true);
      setExtendDueDateError(null);
      try {
        await extendDueDate(dueDate, reason);
        setExtendDueDateOpen(false);
        await reloadActivity();
      } catch (err) {
        setExtendDueDateError(
          err instanceof Error
            ? err.message
            : "No se pudo actualizar la fecha de entrega",
        );
      } finally {
        setExtendingDueDate(false);
      }
    },
    [extendDueDate, reloadActivity],
  );

  const gradedCount = roster.filter((r) => r.numericScore !== null).length;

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
        <TouchableOpacity onPress={() => navigation.goBack()} className="flex-row items-center">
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

      {gradingContext && (
        <GradingBanner
          gradingContext={gradingContext}
          roster={roster}
          onExtendDueDate={
            isConnected ? () => setExtendDueDateOpen(true) : undefined
          }
        />
      )}

      <GradingSummary total={roster.length} graded={gradedCount} />

      <FlatList
        data={roster}
        keyExtractor={(item) => item.enrollmentId.toString()}
        contentContainerStyle={{ padding: 16, paddingTop: 8 }}
        renderItem={({ item }) => (
          <NoteRow
            entry={item}
            maxScore={maxScore}
            gradingContext={gradingContext}
            onScoreChange={(score) => updateScore(item.enrollmentId, score)}
            onObservationChange={(text) =>
              updateRosterEntry(item.enrollmentId, { observation: text })
            }
          />
        )}
      />

      <View className="px-4 py-3 bg-white border-t border-gray-200">
        <TouchableOpacity
          className={`rounded-xl py-4 items-center flex-row justify-center ${
            canSave ? "bg-emerald-600" : "bg-emerald-600/60"
          }`}
          onPress={handleSave}
          disabled={!canSave || isSaving}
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

        {!canSave && roster.length > 0 && (
          <Text className="text-xs text-gray-500 text-center mt-2">
            {gradingContext && !canSave
              ? "No hay cambios válidos para guardar o el período no permite calificar"
              : "Realice cambios en las calificaciones para guardar"}
          </Text>
        )}

        {!isConnected && (
          <Text className="text-yellow-600 text-xs text-center mt-2">
            Sin conexión — los datos se sincronizarán automáticamente
          </Text>
        )}
      </View>

      {gradingContext && (
        <ExtendDueDateModal
          visible={extendDueDateOpen}
          gradingContext={gradingContext}
          saving={extendingDueDate}
          error={extendDueDateError}
          onClose={() => setExtendDueDateOpen(false)}
          onSubmit={handleExtendDueDate}
        />
      )}
    </View>
  );
}
