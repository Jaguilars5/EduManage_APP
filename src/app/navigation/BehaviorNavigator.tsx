import { createNativeStackNavigator } from "@react-navigation/native-stack";
import BehaviorListScreen from "../../features/behavior/screens/BehaviorListScreen";
import BehaviorCreateScreen from "../../features/behavior/screens/BehaviorCreateScreen";

export type BehaviorStackParamList = {
  BehaviorList: undefined;
  BehaviorCreate: undefined;
};

const Stack = createNativeStackNavigator<BehaviorStackParamList>();

export default function BehaviorNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="BehaviorList" component={BehaviorListScreen} />
      <Stack.Screen name="BehaviorCreate" component={BehaviorCreateScreen} />
    </Stack.Navigator>
  );
}
