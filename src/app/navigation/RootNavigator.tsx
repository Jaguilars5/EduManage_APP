import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { useAuthStore } from "../../features/auth/store/auth.store";
import { useSessionStore } from "../../shared/store/session.store";
import LoginScreen from "../../features/auth/screens/LoginScreen";
import SubjectSelectScreen from "../../features/session/screens/SubjectSelectScreen";
import SyncScreen from "../../features/sync/screens/SyncScreen";
import TeacherTabs from "./TeacherTabs";
import { useSync } from "../../features/sync/hooks/useSync";
import { initializeApiClient } from "../../shared/services/api.client";

function SyncManager() {
  useSync();
  return null;
}

export default function RootNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitializing = useAuthStore((s) => s.isInitializing);
  const initialSyncDone = useAuthStore((s) => s.initialSyncDone);
  const selectedSubject = useSessionStore((s) => s.selectedSubject);

  useEffect(() => {
    initializeApiClient();
  }, []);

  if (isInitializing) {
    return (
      <View className="flex-1 justify-center items-center bg-white">
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  function renderContent() {
    if (!isAuthenticated) return <LoginScreen />;
    if (!initialSyncDone) return <SyncScreen />;
    if (!selectedSubject) return <SubjectSelectScreen />;
    return (
      <>
        <SyncManager />
        <TeacherTabs />
      </>
    );
  }

  return <NavigationContainer>{renderContent()}</NavigationContainer>;
}
