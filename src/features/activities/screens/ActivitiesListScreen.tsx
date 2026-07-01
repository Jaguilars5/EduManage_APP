import { useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { BookOpen } from "lucide-react-native";
import { useActivities } from "../hooks/useActivities";
import { useSessionStore } from "../../../shared/store/session.store";
import ActivityCard from "../components/ActivityCard";

export default function ActivitiesListScreen() {
  const { activities, isLoading, loadForSubject } = useActivities();
  const selectedSubject = useSessionStore((s) => s.selectedSubject);

  useEffect(() => {
    if (selectedSubject) loadForSubject(selectedSubject);
  }, [selectedSubject?.id]);

  if (isLoading && activities.length === 0) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50">
        <ActivityIndicator size="large" color="#7C3AED" />
        <Text className="mt-2 text-gray-500">Cargando actividades...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      <View className="px-4 pt-6 pb-2">
        <View className="flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-2xl font-bold text-gray-900">
              Actividades
            </Text>
            <Text className="text-sm text-gray-500 mt-1" numberOfLines={1}>
              {selectedSubject?.subject_offering_name ?? "Actividades evaluativas"}
            </Text>
          </View>
          <View className="bg-violet-50 rounded-full px-3 py-1.5">
            <Text className="text-xs font-medium text-violet-700">
              {activities.length} actividad(es)
            </Text>
          </View>
        </View>
      </View>

      <FlatList
        data={activities}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <ActivityCard activity={item} />}
        contentContainerStyle={
          activities.length === 0
            ? { flex: 1, justifyContent: "center", alignItems: "center" }
            : { paddingBottom: 24 }
        }
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => {
              if (selectedSubject) loadForSubject(selectedSubject);
            }}
          />
        }
        ListEmptyComponent={
          <View className="items-center">
            <BookOpen size={48} color="#D1D5DB" />
            <Text className="text-gray-400 text-base mt-3">
              Sin actividades registradas
            </Text>
            <Text className="text-gray-300 text-sm mt-1">
              No hay actividades evaluativas para esta materia
            </Text>
          </View>
        }
      />
    </View>
  );
}
