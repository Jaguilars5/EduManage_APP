import { useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BookOpen, CalendarRange, LogOut, Layers } from "lucide-react-native";
import { useSessionStore } from "../../../shared/store/session.store";
import { useAuthStore } from "../../auth/store/auth.store";
import { useNetworkStore } from "../../../shared/services/network.service";
import { getTokenManager } from "../../../shared/services/token.service";

const CARD_COLORS = [
  {
    bg: "bg-blue-50",
    border: "border-blue-100",
    icon: "#2563EB",
    chip: "bg-blue-100",
    chipText: "text-blue-700",
  },
  {
    bg: "bg-violet-50",
    border: "border-violet-100",
    icon: "#7C3AED",
    chip: "bg-violet-100",
    chipText: "text-violet-700",
  },
  {
    bg: "bg-emerald-50",
    border: "border-emerald-100",
    icon: "#059669",
    chip: "bg-emerald-100",
    chipText: "text-emerald-700",
  },
  {
    bg: "bg-orange-50",
    border: "border-orange-100",
    icon: "#EA580C",
    chip: "bg-orange-100",
    chipText: "text-orange-700",
  },
  {
    bg: "bg-rose-50",
    border: "border-rose-100",
    icon: "#E11D48",
    chip: "bg-rose-100",
    chipText: "text-rose-700",
  },
  {
    bg: "bg-cyan-50",
    border: "border-cyan-100",
    icon: "#0891B2",
    chip: "bg-cyan-100",
    chipText: "text-cyan-700",
  },
];

export default function SubjectSelectScreen() {
  const {
    subjects,
    currentPeriod,
    isLoading,
    loaded,
    error,
    loadSession,
    selectSubject,
  } = useSessionStore();

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const isConnected = useNetworkStore((s) => s.isConnected);

  useEffect(() => {
    if (!user) return;
    loadSession(user.id, isConnected);
  }, [user?.id, isConnected]);

  async function handleLogout() {
    await getTokenManager().clearTokens();
    logout();
  }

  const firstName = user?.person?.names?.split(" ")[0] ?? "Docente";

  if (isLoading && !loaded) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563EB" />
        <Text className="mt-2 text-gray-500">Cargando materias...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["top", "bottom"]}>
      <View className="px-5 pt-4 pb-2 flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-sm text-gray-500">Hola, {firstName}</Text>
          <Text className="text-2xl font-bold text-gray-900 mt-0.5">
            Selecciona una materia
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleLogout}
          className="w-10 h-10 rounded-full bg-white border border-gray-200 items-center justify-center"
        >
          <LogOut size={18} color="#6B7280" />
        </TouchableOpacity>
      </View>

      <View className="px-5 pb-3">
        <View className="flex-row items-center self-start bg-white rounded-full px-3 py-1.5 border border-gray-200">
          <CalendarRange size={14} color="#2563EB" />
          <Text className="text-xs font-medium text-gray-700 ml-1.5">
            {currentPeriod
              ? `Periodo: ${currentPeriod.name}`
              : "Sin periodo activo para hoy"}
          </Text>
        </View>
      </View>

      {error && (
        <View className="mx-5 mb-3 bg-red-50 rounded-xl p-3 border border-red-100">
          <Text className="text-sm text-red-600">{error}</Text>
        </View>
      )}

      <FlatList
        data={subjects}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        columnWrapperStyle={{ paddingHorizontal: 12 }}
        contentContainerStyle={
          subjects.length === 0
            ? { flex: 1, justifyContent: "center", alignItems: "center" }
            : { paddingBottom: 24, paddingTop: 4 }
        }
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={() => { if (user) loadSession(user.id, isConnected); }} />
        }
        renderItem={({ item, index }) => {
          const c = CARD_COLORS[index % CARD_COLORS.length];
          return (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => selectSubject(item)}
              className={`flex-1 m-2 rounded-2xl p-4 border min-h-[150px] ${c.bg} ${c.border}`}
            >
              <View className="w-11 h-11 rounded-xl bg-white items-center justify-center mb-3">
                <BookOpen size={22} color={c.icon} />
              </View>
              <Text
                className="text-base font-semibold text-gray-900"
                numberOfLines={3}
              >
                {item.subject_offering_name}
              </Text>
              {item.subject_offering_section_name ? (
                <View
                  className={`flex-row items-center self-start mt-2 rounded-full px-2.5 py-1 ${c.chip}`}
                >
                  <Layers size={11} color={c.icon} />
                  <Text className={`text-xs font-medium ml-1 ${c.chipText}`}>
                    {item.subject_offering_section_name}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View className="items-center px-8">
            <BookOpen size={48} color="#D1D5DB" />
            <Text className="text-gray-400 text-base mt-3 text-center">
              No tienes materias asignadas
            </Text>
            <Text className="text-gray-300 text-sm mt-1 text-center">
              Desliza hacia abajo para volver a intentar
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
