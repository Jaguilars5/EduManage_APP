import { useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { BehaviorStackParamList } from "../../../app/navigation/BehaviorNavigator";
import { Plus, AlertTriangle } from "lucide-react-native";
import { useBehavior } from "../hooks/useBehavior";
import IncidentCard from "../components/IncidentCard";

export default function BehaviorListScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<BehaviorStackParamList>>();
  const { incidents, isLoading, loadIncidents } = useBehavior();

  useEffect(() => {
    loadIncidents();
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: (typeof incidents)[number] }) => (
      <IncidentCard incident={item} />
    ),
    []
  );

  if (isLoading && incidents.length === 0) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563EB" />
        <Text className="mt-2 text-gray-500">Cargando incidentes...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      <View className="px-4 pt-6 pb-2">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-bold text-gray-900">
              Incidentes de Conducta
            </Text>
            <Text className="text-sm text-gray-500 mt-1">
              Registro de incidentes de conducta
            </Text>
          </View>
          <View className="bg-orange-50 rounded-full px-3 py-1.5">
            <Text className="text-xs font-medium text-orange-700">
              {incidents.length} incidente(s)
            </Text>
          </View>
        </View>
      </View>

      <FlatList
        data={incidents}
        keyExtractor={(item) => item.uuid || String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={
          incidents.length === 0
            ? { flex: 1, justifyContent: "center", alignItems: "center" }
            : { paddingBottom: 80 }
        }
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadIncidents} />
        }
        ListEmptyComponent={
          <View className="items-center">
            <AlertTriangle size={48} color="#D1D5DB" />
            <Text className="text-gray-400 text-base mt-3">
              Sin incidentes registrados
            </Text>
            <Text className="text-gray-300 text-sm mt-1">
              Toca + para reportar un incidente
            </Text>
          </View>
        }
      />

      <TouchableOpacity
        className="absolute bottom-6 right-6 bg-orange-600 rounded-full w-14 h-14 items-center justify-center shadow-lg"
          onPress={() => navigation.navigate("BehaviorCreate")}
      >
        <Plus size={28} color="white" />
      </TouchableOpacity>
    </View>
  );
}
