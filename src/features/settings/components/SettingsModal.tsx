import { useState } from "react";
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
  Alert,
} from "react-native";
import { X, Server, RotateCcw, Trash2 } from "lucide-react-native";
import apiClient, {
  DEFAULT_BASE_URL,
  updateApiBaseUrl,
  resetApiBaseUrlToDefault,
} from "../../../shared/services/api.client";
import { resetDatabase } from "../../../shared/database/database";
import { getTokenManager } from "../../../shared/services/token.service";
import { useAuthStore } from "../../../features/auth/store/auth.store";

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function SettingsModal({ visible, onClose }: Props) {
  const [url, setUrl] = useState(apiClient.defaults.baseURL ?? "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  function validateUrl(value: string): boolean {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }

  async function handleSave() {
    const trimmed = url.trim();
    if (!trimmed) {
      setFeedback({ type: "error", message: "La URL no puede estar vacía" });
      return;
    }
    if (!validateUrl(trimmed)) {
      setFeedback({
        type: "error",
        message: "URL inválida. Debe empezar con http:// o https://",
      });
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      await updateApiBaseUrl(trimmed);
      setUrl(trimmed);
      setFeedback({ type: "success", message: "URL actualizada correctamente" });
    } catch (err) {
      setFeedback({
        type: "error",
        message: `Error al guardar: ${err instanceof Error ? err.message : "desconocido"}`,
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setSaving(true);
    setFeedback(null);
    try {
      await resetApiBaseUrlToDefault();
      setUrl(DEFAULT_BASE_URL);
      setFeedback({ type: "success", message: "URL restaurada al valor por defecto" });
    } catch (err) {
      setFeedback({
        type: "error",
        message: `Error al restaurar: ${err instanceof Error ? err.message : "desconocido"}`,
      });
    } finally {
      setSaving(false);
    }
  }

  function handleResetDatabase() {
    Alert.alert(
      "Restablecer datos locales",
      "Se borrarán todos los datos almacenados en el dispositivo (asistencias, notas, horarios, etc.) y se cerrará tu sesión. Deberás iniciar sesión de nuevo y sincronizar desde el servidor.\n\n¿Estás seguro?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Restablecer",
          style: "destructive",
          onPress: async () => {
            try {
              await resetDatabase();
              await getTokenManager().clearTokens();
              useAuthStore.getState().logout();
              onClose();
            } catch (err) {
              setFeedback({
                type: "error",
                message: `Error al restablecer: ${err instanceof Error ? err.message : "desconocido"}`,
              });
            }
          },
        },
      ],
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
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
              <View className="flex-row items-center gap-2">
                <Server size={20} color="#4B5563" />
                <Text className="text-lg font-bold text-gray-900">
                  Configuración del servidor
                </Text>
              </View>
              <TouchableOpacity onPress={onClose} disabled={saving}>
                <X size={22} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <Text className="mb-1 text-sm font-medium text-gray-700">
              URL del backend
            </Text>
            <TextInput
              className="mb-4 rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono"
              value={url}
              onChangeText={(v) => {
                setUrl(v);
                setFeedback(null);
              }}
              placeholder="http://192.168.1.100:8000"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!saving}
            />

            {feedback && (
              <View
                className={`mb-4 rounded-lg px-3 py-2 ${
                  feedback.type === "success"
                    ? "bg-green-50"
                    : "bg-red-50"
                }`}
              >
                <Text
                  className={`text-sm ${
                    feedback.type === "success"
                      ? "text-green-700"
                      : "text-red-600"
                  }`}
                >
                  {feedback.message}
                </Text>
              </View>
            )}

            <View className="flex-row justify-end gap-2">
              <TouchableOpacity
                className="rounded-lg border border-gray-300 px-4 py-2"
                onPress={handleReset}
                disabled={saving}
              >
                <View className="flex-row items-center gap-1">
                  <RotateCcw size={14} color="#6B7280" />
                  <Text className="text-sm font-semibold text-gray-700">
                    Restaurar default
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                className={`rounded-lg bg-blue-600 px-4 py-2 ${
                  saving ? "opacity-60" : ""
                }`}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-sm font-bold text-white">
                    Guardar
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            <View className="my-4 h-px bg-gray-200" />

            <Text className="mb-3 text-sm font-bold text-gray-900">
              Datos locales
            </Text>
            <TouchableOpacity
              className="flex-row items-center justify-center gap-2 rounded-lg border border-red-300 px-4 py-2"
              onPress={handleResetDatabase}
              disabled={saving}
            >
              <Trash2 size={16} color="#DC2626" />
              <Text className="text-sm font-semibold text-red-600">
                Restablecer datos locales
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
