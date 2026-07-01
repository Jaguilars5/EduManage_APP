import { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Fingerprint, LogIn } from "lucide-react-native";
import { useAuth } from "../hooks/useAuth";

export default function LoginScreen() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  // const [showBiometric, setShowBiometric] = useState(false);
  const { login, isLoading, error } = useAuth();

  // useEffect(() => {
  //   tryBiometricLogin().then((success) => {
  //     if (!success) setShowBiometric(true);
  //   });
  // }, []);

  async function handleLogin() {
    if (!username || !password) return;
    try {
      await login(username, password);
    } catch {
      // El error ya se muestra vía `error` (useAuth lo guarda con setError).
    }
  }

  return (
    <View className="flex-1 justify-center px-6 bg-white">
      <View className="mb-12">
        <Text className="text-3xl font-bold text-gray-900 text-center">
          Docente App
        </Text>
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
        {/* 
        {showBiometric && (
          <TouchableOpacity
            className="border border-gray-300 rounded-lg py-3 items-center flex-row justify-center"
            onPress={tryBiometricLogin}
          >
            <Fingerprint size={20} color="#4B5563" />
            <Text className="text-gray-700 font-semibold ml-2">
              Acceso con huella
            </Text>
          </TouchableOpacity>
        )} */}
      </View>
    </View>
  );
}
