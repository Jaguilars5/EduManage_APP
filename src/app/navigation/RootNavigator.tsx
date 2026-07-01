import { ActivityIndicator, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { useAuthStore } from "../../features/auth/store/auth.store";
import { useSessionStore } from "../../shared/store/session.store";
import LoginScreen from "../../features/auth/screens/LoginScreen";
import SubjectSelectScreen from "../../features/session/screens/SubjectSelectScreen";
import TeacherTabs from "./TeacherTabs";

export default function RootNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitializing = useAuthStore((s) => s.isInitializing);
  const selectedSubject = useSessionStore((s) => s.selectedSubject);

  if (isInitializing) {
    return (
      <View className="flex-1 justify-center items-center bg-white">
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  function renderContent() {
    if (!isAuthenticated) return <LoginScreen />;
    if (!selectedSubject) return <SubjectSelectScreen />;
    return <TeacherTabs />;
  }

  return <NavigationContainer>{renderContent()}</NavigationContainer>;
}
