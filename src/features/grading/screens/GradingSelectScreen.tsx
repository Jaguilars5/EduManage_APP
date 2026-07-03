import { useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { GradingStackParamList } from "../../../app/navigation/GradingNavigator";
import { GraduationCap } from "lucide-react-native";
import { useGrading } from "../hooks/useGrading";
import { useSessionStore } from "../../../shared/store/session.store";

export default function GradingSelectScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<GradingStackParamList>>();
  const { activities, selectedTss, isLoading, selectTss } = useGrading();
  const selectedSubject = useSessionStore((s) => s.selectedSubject);

  useEffect(() => {
    if (selectedSubject) selectTss(selectedSubject);
  }, [selectedSubject?.id]);

  if (isLoading && !selectedTss) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563EB" />
        <Text className="mt-2 text-gray-500">Cargando...</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-gray-50 px-4 pt-6">
      <Text className="text-2xl font-bold text-gray-900 mb-1">
        Calificaciones
      </Text>
      <Text className="text-sm text-gray-500 mb-5">
        {selectedSubject?.subject_offering_name ?? ""}
      </Text>

      <Text className="text-sm font-medium text-gray-700 mb-2">
        Actividad Evaluativa
      </Text>

      {isLoading ? (
        <ActivityIndicator size="large" color="#2563EB" />
      ) : activities.length === 0 ? (
        <View className="items-center py-12">
          <GraduationCap size={48} color="#D1D5DB" />
          <Text className="text-gray-400 text-base mt-3">
            Sin actividades para esta materia
          </Text>
        </View>
      ) : (
        <View className="bg-white rounded-xl overflow-hidden border border-gray-200 mb-6">
          {activities.map((act) => (
            <TouchableOpacity
              key={act.id}
              className="p-4 border-b border-gray-100"
              onPress={() =>
                selectedTss && navigation.navigate("GradingEntry", { tssId: selectedTss.id, activityId: act.id })
              }
            >
              <Text className="font-medium text-gray-900">{act.title}</Text>
              <View className="flex-row items-center mt-1 gap-3">
                <Text className="text-xs text-gray-400">
                  Punt. máx: {act.max_score}
                </Text>
                <Text className="text-xs text-gray-400">{act.due_date}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
