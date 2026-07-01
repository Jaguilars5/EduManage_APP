import { useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Calendar } from "lucide-react-native";
import { useSchedule } from "../hooks/useSchedule";
import ScheduleCell from "../components/ScheduleCell";

const DAYS = [
  { value: 1, label: "Lun" },
  { value: 2, label: "Mar" },
  { value: 3, label: "Mié" },
  { value: 4, label: "Jue" },
  { value: 5, label: "Vie" },
];

const DAY_NAMES = ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];

export default function ScheduleScreen() {
  const {
    entries,
    selectedDay,
    isLoading,
    error,
    loadSchedule,
    setSelectedDay,
  } = useSchedule();

  useEffect(() => {
    loadSchedule();
  }, []);

  const dayEntries = entries
    .filter((e) => e.dayOfWeek === selectedDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  if (isLoading) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563EB" />
        <Text className="mt-2 text-gray-500">Cargando horario...</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-gray-50">
      <View className="px-4 pt-6 pb-2">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-bold text-gray-900">Mi Horario</Text>
            <Text className="text-sm text-gray-500 mt-1">
              Horario de clases semanal
            </Text>
          </View>
          <View className="bg-blue-50 rounded-full px-3 py-1.5">
            <Text className="text-xs font-medium text-blue-700">
              {entries.length} clase(s)
            </Text>
          </View>
        </View>
      </View>

      {error && (
        <View className="mx-4 mb-4 bg-red-50 rounded-xl p-4">
          <Text className="text-sm text-red-600">{error}</Text>
        </View>
      )}

      {!error && (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="px-2 mb-4"
          >
            <View className="flex-row space-x-2">
              {DAYS.map((day) => (
                <TouchableOpacity
                  key={day.value}
                  onPress={() => setSelectedDay(day.value)}
                  className={`px-5 py-2.5 rounded-full ${
                    selectedDay === day.value
                      ? "bg-blue-600 shadow-sm"
                      : "bg-white border border-gray-200"
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold ${
                      selectedDay === day.value ? "text-white" : "text-gray-700"
                    }`}
                  >
                    {day.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <View className="flex-row items-center px-4 mb-3">
            <Calendar size={14} color="#9CA3AF" />
            <Text className="text-xs text-gray-400 ml-1.5">
              {DAY_NAMES[selectedDay]} — {dayEntries.length} clase(s)
            </Text>
          </View>

          {dayEntries.length === 0 ? (
            <View className="flex-1 items-center pt-16">
              <Calendar size={48} color="#D1D5DB" />
              <Text className="text-gray-400 text-base mt-3">
                Sin clases este día
              </Text>
            </View>
          ) : (
            dayEntries.map((entry) => (
              <ScheduleCell key={entry.id} entry={entry} />
            ))
          )}

          <View className="h-8" />
        </>
      )}
    </ScrollView>
  );
}
