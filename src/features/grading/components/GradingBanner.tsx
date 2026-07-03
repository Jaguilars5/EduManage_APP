import { View, Text, TouchableOpacity } from "react-native";
import { AlertTriangle, CalendarClock, Lock } from "lucide-react-native";
import type { GradingContextT, GradingRosterEntry } from "../types/grading.types";
import {
  getGlobalGradingLockReason,
  getGradingStatusMessage,
  isDueDatePassed,
} from "../utils/grading.utils";

interface Props {
  gradingContext: GradingContextT | null;
  roster: GradingRosterEntry[];
  onExtendDueDate?: () => void;
}

export default function GradingBanner({
  gradingContext,
  roster,
  onExtendDueDate,
}: Props) {
  if (!gradingContext) return null;

  const message = getGradingStatusMessage(gradingContext, roster);
  const globalLock = getGlobalGradingLockReason(gradingContext);
  const duePassed = isDueDatePassed(gradingContext);
  const hasLockedRegistered = roster.some(
    (e) =>
      e.originalNumericScore !== null && duePassed && globalLock === null,
  );

  const isError = globalLock !== null;
  const isWarning = !isError && duePassed;

  if (!message) return null;

  const containerClass = isError
    ? "bg-red-50 border-red-200"
    : isWarning
      ? "bg-amber-50 border-amber-200"
      : "bg-slate-50 border-slate-200";

  const textClass = isError
    ? "text-red-800"
    : isWarning
      ? "text-amber-900"
      : "text-slate-700";

  return (
    <View className={`mx-4 mt-3 rounded-xl border px-4 py-3 ${containerClass}`}>
      <View className="flex-row items-start gap-2">
        {isError ? (
          <Lock size={16} color="#991B1B" style={{ marginTop: 2 }} />
        ) : isWarning ? (
          <AlertTriangle size={16} color="#92400E" style={{ marginTop: 2 }} />
        ) : (
          <CalendarClock size={16} color="#334155" style={{ marginTop: 2 }} />
        )}
        <View className="flex-1">
          <Text className={`text-sm font-semibold ${textClass}`}>
            {gradingContext.activityTitle}
          </Text>
          <Text className={`text-xs mt-1 ${textClass}`}>{message}</Text>
        </View>
      </View>

      {hasLockedRegistered && !globalLock && onExtendDueDate && (
        <TouchableOpacity
          className="mt-3 self-start rounded-lg bg-amber-600 px-3 py-2"
          onPress={onExtendDueDate}
        >
          <Text className="text-xs font-bold text-white">
            Extender fecha de entrega
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
