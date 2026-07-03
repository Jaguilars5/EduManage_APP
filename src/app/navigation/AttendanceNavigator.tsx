import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AttendanceSelectScreen from "../../features/attendance/screens/AttendanceSelectScreen";
import TakeAttendanceScreen from "../../features/attendance/screens/TakeAttendanceScreen";

export type AttendanceStackParamList = {
  AttendanceSelect: undefined;
  TakeAttendance: {
    tssId: number;
    date: string;
    periodId: number;
    classScheduleId: number;
  };
};

const Stack = createNativeStackNavigator<AttendanceStackParamList>();

export default function AttendanceNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AttendanceSelect" component={AttendanceSelectScreen} />
      <Stack.Screen name="TakeAttendance" component={TakeAttendanceScreen} />
    </Stack.Navigator>
  );
}
