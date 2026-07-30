import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import {
  Calendar,
  BookOpen,
  CalendarRange,
  ChevronDown,
  Check,
  Info,
  Clock,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AttendanceStackParamList } from "../../../app/navigation/AttendanceNavigator";
import { useAttendance } from "../hooks/useAttendance";
import {
  buildValidDateOptions,
  formatAllowedDays,
  getIsoWeekday,
} from "../utils/validDates";

export default function AttendanceSelectScreen() {
  const {
    selectedTss,
    selectedPeriod,
    classSchedules,
    isLoading,
    isLoadingSchedules,
    loadOptions,
    loadSchedules,
  } = useAttendance();

  const [selectedDate, setSelectedDate] = useState<string>("");
  const [showDateList, setShowDateList] = useState(false);
  const [selectedScheduleId, setSelectedScheduleId] = useState<number | null>(
    null,
  );
  const [showScheduleList, setShowScheduleList] = useState(false);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    if (selectedTss) loadSchedules(selectedTss.id);
  }, [selectedTss]);

  const allowedDays = useMemo(
    () => [...new Set(classSchedules.map((s) => s.day_of_week))],
    [classSchedules],
  );

  const allowedDaysLabel = useMemo(
    () => formatAllowedDays(allowedDays),
    [allowedDays],
  );

  const dateOptions = useMemo(
    () =>
      buildValidDateOptions(
        selectedPeriod?.start_date ?? "",
        selectedPeriod?.end_date ?? "",
        allowedDays,
      ),
    [selectedPeriod, allowedDays],
  );

  const schedulesForDate = useMemo(() => {
    const isoDay = getIsoWeekday(selectedDate);
    if (isoDay === null) return [];
    return classSchedules
      .filter((s) => s.day_of_week === isoDay)
      .sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? ""));
  }, [classSchedules, selectedDate]);

  const scheduleOptions = useMemo(
    () =>
      schedulesForDate.map((s) => ({
        value: s.id,
        label: `${(s.start_time ?? "??").slice(0, 5)} - ${(s.end_time ?? "??").slice(0, 5)}`,
      })),
    [schedulesForDate],
  );

  useEffect(() => {
    const validIds = schedulesForDate.map((s) => s.id);
    setSelectedScheduleId((prev) => {
      if (prev && validIds.includes(prev)) return prev;
      return validIds.length === 1 ? validIds[0] : null;
    });
  }, [schedulesForDate]);

  useEffect(() => {
    if (dateOptions.length === 0) {
      if (selectedDate !== "") setSelectedDate("");
      return;
    }
    if (!dateOptions.some((opt) => opt.value === selectedDate)) {
      setSelectedDate(dateOptions[0].value);
    }
  }, [dateOptions, selectedDate]);

  const selectedDateLabel = useMemo(
    () => dateOptions.find((opt) => opt.value === selectedDate)?.label ?? "",
    [dateOptions, selectedDate],
  );

  const dateError = useMemo(() => {
    if (!selectedTss || isLoadingSchedules) return null;
    if (allowedDays.length === 0) {
      return "Esta clase no tiene un horario configurado. No es posible tomar asistencia.";
    }
    if (dateOptions.length === 0) {
      return `No hay fechas de clase disponibles en el período. Días con clase: ${allowedDaysLabel}.`;
    }
    return null;
  }, [
    selectedTss,
    isLoadingSchedules,
    allowedDays,
    dateOptions,
    allowedDaysLabel,
  ]);

  const canStart = !!(
    selectedTss &&
    selectedPeriod &&
    selectedDate &&
    selectedScheduleId
  );

  const navigation =
    useNavigation<NativeStackNavigationProp<AttendanceStackParamList>>();

  function handleStart() {
    if (!selectedTss || !selectedPeriod || !selectedDate || !selectedScheduleId)
      return;
    navigation.navigate("TakeAttendance", {
      tssId: selectedTss.id,
      date: selectedDate,
      periodId: selectedPeriod.id,
      classScheduleId: selectedScheduleId,
    });
  }

  if (isLoading) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563EB" />
        <Text className="mt-2 text-gray-500">Cargando...</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-gray-50 px-4 pt-6">
      <Text className="text-2xl font-bold text-gray-900 mb-6">
        Tomar Asistencia
      </Text>

      <Text className="text-sm font-medium text-gray-700 mb-2">Materia</Text>
      <View className="bg-white rounded-xl p-4 mb-4 border border-gray-200 flex-row items-center">
        <BookOpen size={20} color="#2563EB" />
        <View className="ml-3 flex-1">
          <Text className="font-medium text-gray-900">
            {selectedTss?.subject_offering_name ?? "—"}
          </Text>
          {selectedTss?.subject_offering_section_name ? (
            <Text className="text-xs text-gray-500">
              {selectedTss.subject_offering_section_name}
            </Text>
          ) : null}
        </View>
      </View>

      <Text className="text-sm font-medium text-gray-700 mb-2">
        Período Académico
      </Text>
      <View className="bg-white rounded-xl p-4 mb-4 border border-gray-200 flex-row items-center">
        <CalendarRange size={20} color="#2563EB" />
        <Text className="ml-3 text-gray-900">
          {selectedPeriod ? selectedPeriod.name : "Sin periodo activo para hoy"}
        </Text>
      </View>

      <Text className="text-sm font-medium text-gray-700 mb-2">Fecha</Text>

      {allowedDaysLabel ? (
        <View className="flex-row items-center mb-2">
          <Info size={14} color="#6B7280" />
          <Text className="ml-1.5 text-xs text-gray-500">
            Días con clase: {allowedDaysLabel}
          </Text>
        </View>
      ) : null}

      <TouchableOpacity
        className={`bg-white rounded-xl p-4 border flex-row items-center justify-between ${
          dateError ? "border-amber-300" : "border-gray-200"
        } ${dateOptions.length === 0 ? "opacity-60" : ""}`}
        onPress={() => setShowDateList((prev) => !prev)}
        disabled={isLoadingSchedules || dateOptions.length === 0}
      >
        <View className="flex-row items-center flex-1">
          <Calendar size={20} color="#6B7280" />
          <Text className="ml-3 text-gray-900">
            {isLoadingSchedules
              ? "Cargando horario..."
              : selectedDateLabel || "Sin fechas disponibles"}
          </Text>
        </View>
        {dateOptions.length > 0 && <ChevronDown size={18} color="#6B7280" />}
      </TouchableOpacity>

      {showDateList && dateOptions.length > 0 && (
        <View className="bg-white rounded-xl border border-gray-200 mt-2 overflow-hidden">
          <ScrollView className="max-h-[260px]" nestedScrollEnabled>
            {dateOptions.map((opt) => {
              const isSelected = opt.value === selectedDate;
              return (
                <TouchableOpacity
                  key={opt.value}
                  className={`px-4 py-3 flex-row items-center justify-between border-b border-gray-100 ${
                    isSelected ? "bg-blue-50" : ""
                  }`}
                  onPress={() => {
                    setSelectedDate(opt.value);
                    setShowDateList(false);
                  }}
                >
                  <Text
                    className={`${
                      isSelected ? "text-blue-700 font-medium" : "text-gray-800"
                    }`}
                  >
                    {opt.label}
                  </Text>
                  {isSelected && <Check size={18} color="#2563EB" />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {selectedDate && scheduleOptions.length > 0 && (
        <>
          <Text className="text-sm font-medium text-gray-700 mb-2 mt-4">
            Bloque Horario
          </Text>

          <TouchableOpacity
            className="bg-white rounded-xl p-4 border border-gray-200 flex-row items-center justify-between"
            onPress={() => setShowScheduleList((prev) => !prev)}
            disabled={scheduleOptions.length === 0}
          >
            <View className="flex-row items-center flex-1">
              <Clock size={20} color="#6B7280" />
              <Text className="ml-3 text-gray-900">
                {selectedScheduleId
                  ? scheduleOptions.find((o) => o.value === selectedScheduleId)
                      ?.label
                  : "Seleccionar bloque..."}
              </Text>
            </View>
            {scheduleOptions.length > 0 && (
              <ChevronDown size={18} color="#6B7280" />
            )}
          </TouchableOpacity>

          {showScheduleList && scheduleOptions.length > 0 && (
            <View className="bg-white rounded-xl border border-gray-200 mt-2 overflow-hidden">
              <ScrollView className="max-h-[200px]" nestedScrollEnabled>
                {scheduleOptions.map((opt) => {
                  const isSelected = opt.value === selectedScheduleId;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      className={`px-4 py-3 flex-row items-center justify-between border-b border-gray-100 ${
                        isSelected ? "bg-blue-50" : ""
                      }`}
                      onPress={() => {
                        setSelectedScheduleId(opt.value);
                        setShowScheduleList(false);
                      }}
                    >
                      <Text
                        className={`${
                          isSelected
                            ? "text-blue-700 font-medium"
                            : "text-gray-800"
                        }`}
                      >
                        {opt.label}
                      </Text>
                      {isSelected && <Check size={18} color="#2563EB" />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </>
      )}

      {dateError ? (
        <View className="flex-row items-start mt-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          <Calendar size={16} color="#B45309" />
          <Text className="ml-2 text-xs text-amber-700 flex-1">
            {dateError}
          </Text>
        </View>
      ) : null}

      <TouchableOpacity
        className={`rounded-xl py-4 items-center mt-6 mb-8 ${
          canStart ? "bg-blue-600" : "bg-gray-300"
        }`}
        onPress={handleStart}
        disabled={!canStart}
      >
        <Text className="text-white font-semibold text-base">Cargar Lista</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
