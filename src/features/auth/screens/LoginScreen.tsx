import { useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { LogIn } from "lucide-react-native";
import { useAuth } from "../hooks/useAuth";
import SettingsModal from "../../settings/components/SettingsModal";

const TAP_THRESHOLD = 7;
const TAP_RESET_MS = 3000;

export default function LoginScreen() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { login, isLoading, error } = useAuth();
  const [showSettings, setShowSettings] = useState(false);
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTitleTap = useCallback(() => {
    tapCountRef.current += 1;

    if (tapTimerRef.current) {
      clearTimeout(tapTimerRef.current);
    }

    if (tapCountRef.current >= TAP_THRESHOLD) {
      tapCountRef.current = 0;
      setShowSettings(true);
      return;
    }

    tapTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, TAP_RESET_MS);
  }, []);

  async function handleLogin() {
    if (!username || !password) return;
    try {
      await login(username, password);
    } catch (err) {
      console.warn("Login failed (error shown via useAuth):", err);
    }
  }

  return (
    <View className="flex-1 justify-center px-6 bg-white">
      <View className="mb-12">
        <TouchableOpacity onPress={handleTitleTap} activeOpacity={1}>
          <Text className="text-3xl font-bold text-gray-900 text-center">
            Docente App
          </Text>
        </TouchableOpacity>
        <Text className="text-gray-500 text-center mt-2">
          Asistencia, calificaciones y conducta
        </Text>
      </View>

      <View className="space-y-4" role="form">
        <View>
          <Text className="text-sm font-medium text-gray-700 mb-1">
            Usuario
          </Text>
          <TextInput
            className="border border-gray-300 rounded-lg px-4 py-3 text-base"
            placeholder="Ingresa tu usuario"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
          />
        </View>

        <View>
          <Text className="text-sm font-medium text-gray-700 mb-1">
            Contraseña
          </Text>
          <TextInput
            className="border border-gray-300 rounded-lg px-4 py-3 text-base"
            placeholder="Ingresa tu contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
        </View>

        {error && <Text className="text-red-500 text-sm">{error}</Text>}

        <TouchableOpacity
          className="bg-blue-600 rounded-lg py-3 items-center flex-row justify-center"
          onPress={handleLogin}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <LogIn size={20} color="white" />
              <Text className="text-white font-semibold ml-2">
                Iniciar sesión
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
      <SettingsModal
        visible={showSettings}
        onClose={() => setShowSettings(false)}
      />
    </View>
  );
}
