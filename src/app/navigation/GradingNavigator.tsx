import { createNativeStackNavigator } from "@react-navigation/native-stack";
import GradingSelectScreen from "../../features/grading/screens/GradingSelectScreen";
import GradingEntryScreen from "../../features/grading/screens/GradingEntryScreen";

export type GradingStackParamList = {
  GradingSelect: undefined;
  GradingEntry: {
    tssId: number;
    activityId: number;
  };
};

const Stack = createNativeStackNavigator<GradingStackParamList>();

export default function GradingNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="GradingSelect" component={GradingSelectScreen} />
      <Stack.Screen name="GradingEntry" component={GradingEntryScreen} />
    </Stack.Navigator>
  );
}
