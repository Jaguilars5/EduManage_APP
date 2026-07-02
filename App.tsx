import "./global.css";
import { useEffect, useState } from "react";
import { ActivityIndicator, AppState, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationBar } from "expo-navigation-bar";
import Toast from "react-native-toast-message";
import RootNavigator from "./src/app/navigation/RootNavigator";
import { initDatabase } from "./src/shared/database/database";
import { useNetworkStore } from "./src/shared/services/network.service";
import { useAuthStore } from "./src/features/auth/store/auth.store";
import { getTokenManager } from "./src/shared/services/token.service";
import { authService } from "./src/features/auth/services/auth.service";
import { useSync } from "./src/features/sync/hooks/useSync";

function SyncManager() {
  useSync();
  return null;
}

export default function App() {
  const { setUser, setInitializing } = useAuthStore();
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    NavigationBar.setHidden(true);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") NavigationBar.setHidden(true);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    async function init() {
      try {
        await initDatabase();
        setDbReady(true);

        useNetworkStore.getState();

        const refreshToken = await getTokenManager().getRefreshToken();
        const hasAccess = await getTokenManager().hasTokens();
        if (refreshToken && hasAccess) {
          try {
            const { user } = await authService.refreshSession(refreshToken);
            setUser(user);
          } catch {
            await getTokenManager().clearTokens();
          }
        }
      } catch (err) {
        console.error("Init error:", err);
      } finally {
        setInitializing(false);
      }
    }

    init();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        {!dbReady ? (
          <View className="flex-1 justify-center items-center bg-white">
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : (
          <>
            <SyncManager />
            <RootNavigator />
          </>
        )}
        <Toast />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
