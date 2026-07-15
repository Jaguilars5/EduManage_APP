import { useEffect, useState, useCallback, useRef } from "react";
import { View, Text, ActivityIndicator, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CloudOff, RefreshCw, CheckCircle2, Cloud } from "lucide-react-native";
import { useAuthStore } from "../../auth/store/auth.store";
import { useNetworkStore } from "../../../shared/services/network.service";
import { sessionService, resolveCurrentPeriod } from "../../../shared/services/session.service";
import { useSessionStore } from "../../../shared/store/session.store";

interface Step {
  key: string;
  label: string;
  status: "pending" | "active" | "done" | "error";
}

const INITIAL_STEPS: Step[] = [
  { key: "subjects", label: "Descargando materias...", status: "pending" },
  { key: "periods", label: "Descargando períodos...", status: "pending" },
  { key: "students", label: "Descargando estudiantes...", status: "pending" },
  { key: "cache", label: "Guardando en caché local...", status: "pending" },
];

export default function SyncScreen() {
  const user = useAuthStore((s) => s.user);
  const setInitialSyncDone = useAuthStore((s) => s.setInitialSyncDone);
  const isConnected = useNetworkStore((s) => s.isConnected);
  const [steps, setSteps] = useState<Step[]>(INITIAL_STEPS);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const activeStepRef = useRef<string | null>(null);

  function markStep(key: string, status: Step["status"]) {
    activeStepRef.current = status === "active" ? key : status === "done" || status === "error" ? null : activeStepRef.current;
    setSteps((prev) => prev.map((s) => (s.key === key ? { ...s, status } : s)));
  }

  const runSync = useCallback(async () => {
    if (!user || isRunning) return;
    setIsRunning(true);
    setSyncError(null);
    setSteps(INITIAL_STEPS.map((s) => ({ ...s, status: "pending" })));

    if (!isConnected) {
      setSyncError("Se requiere conexión a internet para descargar los datos iniciales.");
      setIsRunning(false);
      return;
    }

    try {
      markStep("subjects", "active");
      const subjects = await sessionService.fetchSubjects(user.id, true);
      markStep("subjects", "done");

      markStep("periods", "active");
      const periods = await sessionService.fetchAcademicPeriods(true);
      markStep("periods", "done");

      markStep("students", "active");
      await sessionService.fetchAllEnrollments(subjects);
      markStep("students", "done");

      markStep("cache", "active");
      const currentPeriod = resolveCurrentPeriod(periods);
      useSessionStore.setState({
        subjects,
        academicPeriods: periods,
        currentPeriod,
        loaded: true,
      });
      markStep("cache", "done");

      await new Promise((r) => setTimeout(r, 300));
      setInitialSyncDone(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error inesperado";
      const current = activeStepRef.current;
      if (current) markStep(current, "error");
      setSyncError(`${msg}. Verifica tu conexión e intenta de nuevo.`);
    } finally {
      setIsRunning(false);
    }
  }, [user, isConnected]);

  useEffect(() => { runSync(); }, []);

  function handleRetry() {
    setSyncError(null);
    runSync();
  }

  function renderStepIcon(step: Step) {
    if (step.status === "done") return <CheckCircle2 size={22} color="#059669" />;
    if (step.status === "active") return <ActivityIndicator size="small" color="#2563EB" />;
    if (step.status === "error") return <Text className="text-red-500 font-bold text-base">!</Text>;
    return <View className="w-5 h-5 rounded-full bg-gray-200" />;
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top", "bottom"]}>
      <View className="flex-1 justify-center px-8">
        <View className="items-center mb-10">
          <Cloud size={48} color="#2563EB" />
          <Text className="text-2xl font-bold text-gray-900 mt-4 text-center">
            Preparando tu experiencia offline
          </Text>
          <Text className="text-gray-500 text-base mt-2 text-center leading-5">
            Mantén el dispositivo conectado durante la configuración inicial.
            {"\n"}Esto solo ocurre una vez.
          </Text>
        </View>

        <View className="bg-gray-50 rounded-2xl p-5">
          {steps.map((step) => (
            <View key={step.key} className="flex-row items-center mb-4 last:mb-0">
              {renderStepIcon(step)}
              <Text
                className={`ml-3 text-base ${
                  step.status === "done"
                    ? "text-gray-500"
                    : step.status === "active"
                      ? "text-gray-900 font-medium"
                      : step.status === "error"
                        ? "text-red-600"
                        : "text-gray-400"
                }`}
              >
                {step.label}
              </Text>
            </View>
          ))}
        </View>

        {syncError ? (
          <>
            <View className="mt-6 bg-red-50 rounded-xl p-4 border border-red-100">
              <View className="flex-row items-start">
                <CloudOff size={20} color="#DC2626" />
                <Text className="text-red-600 text-sm ml-2 flex-1">{syncError}</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={handleRetry}
              disabled={isRunning}
              className="mt-5 bg-blue-600 rounded-lg py-3 items-center flex-row justify-center"
            >
              {isRunning ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <RefreshCw size={20} color="white" />
                  <Text className="text-white font-semibold ml-2">Reintentar</Text>
                </>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <Text className="text-center text-gray-400 text-sm mt-6">
            {isRunning ? "Descargando..." : "Listo"}
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}
