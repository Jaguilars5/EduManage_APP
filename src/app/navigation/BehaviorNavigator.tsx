import { useState } from "react";
import BehaviorListScreen from "../../features/behavior/screens/BehaviorListScreen";
import BehaviorCreateScreen from "../../features/behavior/screens/BehaviorCreateScreen";

export default function BehaviorNavigator() {
  const [creating, setCreating] = useState(false);

  if (creating) {
    return (
      <BehaviorCreateScreen
        onBack={() => setCreating(false)}
        onSuccess={() => setCreating(false)}
      />
    );
  }

  return <BehaviorListScreen onCreate={() => setCreating(true)} />;
}
