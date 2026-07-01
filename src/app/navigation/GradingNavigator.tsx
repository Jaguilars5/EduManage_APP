import { useState } from "react";
import GradingSelectScreen from "../../features/grading/screens/GradingSelectScreen";
import GradingEntryScreen from "../../features/grading/screens/GradingEntryScreen";

export default function GradingNavigator() {
  const [session, setSession] = useState<{
    tssId: number;
    activityId: number;
  } | null>(null);

  if (session) {
    return (
      <GradingEntryScreen
        tssId={session.tssId}
        activityId={session.activityId}
        onBack={() => setSession(null)}
      />
    );
  }

  return (
    <GradingSelectScreen
      onSelectActivity={(tssId, activityId) => setSession({ tssId, activityId })}
    />
  );
}
