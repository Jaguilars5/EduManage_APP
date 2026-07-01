import { View, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  ClipboardCheck,
  GraduationCap,
  AlertTriangle,
  Calendar,
  BookOpen,
  ChevronLeft,
} from "lucide-react-native";
import AttendanceNavigator from "./AttendanceNavigator";
import ScheduleScreen from "../../features/schedule/screens/ScheduleScreen";
import BehaviorNavigator from "./BehaviorNavigator";
import ActivitiesListScreen from "../../features/activities/screens/ActivitiesListScreen";
import GradingNavigator from "./GradingNavigator";
import { useSessionStore } from "../../shared/store/session.store";
import ConnectivityToggle from "../../features/sync/components/ConnectivityToggle";

const Tab = createBottomTabNavigator();

function SubjectHeader() {
  const selectedSubject = useSessionStore((s) => s.selectedSubject);
  const currentPeriod = useSessionStore((s) => s.currentPeriod);
  const clearSubject = useSessionStore((s) => s.clearSubject);

  if (!selectedSubject) return null;

  return (
    <SafeAreaView edges={["top"]} className="bg-white border-b border-gray-100">
      <View className="px-4 py-2.5 flex-row items-center">
        <TouchableOpacity
          onPress={clearSubject}
          className="w-9 h-9 rounded-full bg-gray-50 border border-gray-200 items-center justify-center mr-3"
        >
          <ChevronLeft size={20} color="#4B5563" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text
            className="text-sm font-semibold text-gray-900"
            numberOfLines={1}
          >
            {selectedSubject.subject_offering_name}
          </Text>
          <Text className="text-xs text-gray-400" numberOfLines={1}>
            {[
              selectedSubject.subject_offering_section_name,
              currentPeriod?.name,
            ]
              .filter(Boolean)
              .join(" · ")}
          </Text>
        </View>
        <ConnectivityToggle />
        <TouchableOpacity onPress={clearSubject} className="ml-3">
          <Text className="text-xs font-medium text-blue-600">Cambiar</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default function TeacherTabs() {
  return (
    <View className="flex-1 bg-white">
      <SubjectHeader />
      <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: "#2563EB",
        tabBarInactiveTintColor: "#9CA3AF",
        tabBarStyle: {
          backgroundColor: "white",
          borderTopColor: "#E5E7EB",
          paddingBottom: 8,
          paddingTop: 8,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "500",
        },
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="Attendance"
        component={AttendanceNavigator}
        options={{
          tabBarLabel: "Asistencia",
          tabBarIcon: ({ color, size }) => (
            <ClipboardCheck size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Grading"
        component={GradingNavigator}
        options={{
          tabBarLabel: "Notas",
          tabBarIcon: ({ color, size }) => (
            <GraduationCap size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Behavior"
        component={BehaviorNavigator}
        options={{
          tabBarLabel: "Conducta",
          tabBarIcon: ({ color, size }) => (
            <AlertTriangle size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Schedule"
        component={ScheduleScreen}
        options={{
          tabBarLabel: "Horario",
          tabBarIcon: ({ color, size }) => (
            <Calendar size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Activities"
        component={ActivitiesListScreen}
        options={{
          tabBarLabel: "Actividades",
          tabBarIcon: ({ color, size }) => (
            <BookOpen size={size} color={color} />
          ),
        }}
      />
      </Tab.Navigator>
    </View>
  );
}
