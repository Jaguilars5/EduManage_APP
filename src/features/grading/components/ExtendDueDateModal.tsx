import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { X } from "lucide-react-native";
import type { GradingContextT } from "../types/grading.types";

interface Props {
  visible: boolean;
  gradingContext: GradingContextT;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (dueDate: string, reason: string) => Promise<void>;
}

export default function ExtendDueDateModal({
  visible,
  gradingContext,
  saving,
  error,
  onClose,
  onSubmit,
}: Props) {
  const [dueDate, setDueDate] = useState(gradingContext.dueDate);
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (visible) {
      setDueDate(gradingContext.dueDate);
      setReason("");
    }
  }, [visible, gradingContext.dueDate]);

  const dateErrorMsg = useMemo(() => {
    const trimmed = dueDate.trim();
    if (!trimmed) return "La fecha es requerida";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return "Formato inválido (AAAA-MM-DD)";
    const d = new Date(trimmed + "T12:00:00");
    if (isNaN(d.getTime())) return "Fecha inválida";
    if (trimmed < gradingContext.periodStartDate) return "La fecha es anterior al inicio del período";
    if (trimmed > gradingContext.periodEndDate) return "La fecha excede el fin del período";
    return null;
  }, [dueDate, gradingContext.periodStartDate, gradingContext.periodEndDate]);

  const canSubmit = !dateErrorMsg && !!reason.trim() && !saving;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    await onSubmit(dueDate.trim(), reason.trim());
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-center bg-black/40 px-4"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="rounded-xl bg-white p-5 shadow-xl">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-gray-900">
                Extender fecha de entrega
              </Text>
              <TouchableOpacity onPress={onClose} disabled={saving}>
                <X size={22} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <Text className="mb-4 text-sm text-gray-600">
              El cambio quedará registrado en el historial. La nueva fecha debe
              estar dentro del período «{gradingContext.periodName}» (
              {gradingContext.periodStartDate} — {gradingContext.periodEndDate}
              ).
            </Text>

            <Text className="mb-1 text-sm font-medium text-gray-700">
              Nueva fecha de entrega (AAAA-MM-DD)
            </Text>
            <TextInput
              className={`mb-1 rounded-lg border px-3 py-2 text-sm ${
                dateErrorMsg && dueDate.trim() ? "border-red-400" : "border-gray-300"
              }`}
              value={dueDate}
              onChangeText={setDueDate}
              placeholder="2026-07-15"
              autoCapitalize="none"
              editable={!saving}
            />
            {dateErrorMsg && dueDate.trim() ? (
              <Text className="mb-3 text-xs text-red-500">{dateErrorMsg}</Text>
            ) : null}

            <Text className="mb-1 text-sm font-medium text-gray-700">
              Motivo del cambio
            </Text>
            <TextInput
              className="mb-4 rounded-lg border border-gray-300 px-3 py-2 text-sm"
              value={reason}
              onChangeText={setReason}
              placeholder="Ej. Extensión por feriado o recuperación"
              editable={!saving}
            />

            {error && (
              <Text className="mb-3 text-sm text-red-600">{error}</Text>
            )}

            <View className="flex-row justify-end gap-2">
              <TouchableOpacity
                className="rounded-lg border border-gray-300 px-4 py-2"
                onPress={onClose}
                disabled={saving}
              >
                <Text className="text-sm font-semibold text-gray-700">
                  Cancelar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`rounded-lg bg-blue-600 px-4 py-2 ${
                  canSubmit ? "" : "opacity-60"
                }`}
                onPress={handleSubmit}
                disabled={!canSubmit}
              >
                {saving ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-sm font-bold text-white">
                    Guardar nueva fecha
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
