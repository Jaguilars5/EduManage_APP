import { View, Text, TextInput } from "react-native";
import type { GradingRosterEntry, GradingContextT } from "../types/grading.types";
import {
  canEditStudentScore,
  clampNumericScore,
  getNumericScoreError,
} from "../utils/grading.utils";

interface Props {
  entry: GradingRosterEntry;
  maxScore: number | null;
  gradingContext: GradingContextT | null;
  onScoreChange: (score: number | null) => void;
  onObservationChange: (text: string) => void;
}

export default function NoteRow({
  entry,
  maxScore,
  gradingContext,
  onScoreChange,
  onObservationChange,
}: Props) {
  const validationError = getNumericScoreError(entry.numericScore, maxScore);
  const { allowed, reason } = canEditStudentScore(entry, gradingContext);
  const isScoreChange =
    entry.numericScore !== entry.originalNumericScore &&
    !(entry.numericScore === null && entry.originalNumericScore === null);
  const scoreDisabled =
    !allowed && (entry.originalNumericScore !== null || isScoreChange);

  const displayScore =
    entry.numericScore != null && !isNaN(entry.numericScore)
      ? entry.numericScore.toString()
      : "";

  const error = validationError ?? (!allowed ? reason : null);

  const handleScoreChange = (text: string) => {
    if (scoreDisabled) return;

    if (text === "") {
      onScoreChange(null);
      return;
    }

    const cleaned = text.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
    if (cleaned === "" || cleaned === ".") {
      onScoreChange(null);
      return;
    }

    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed)) return;
    onScoreChange(parsed);
  };

  const handleScoreEndEditing = () => {
    if (scoreDisabled || entry.numericScore === null) return;
    onScoreChange(clampNumericScore(entry.numericScore, maxScore));
  };

  return (
    <View className="bg-white rounded-xl p-4 mb-2 border border-gray-100">
      <Text className="text-sm font-semibold text-gray-900 mb-3">
        {entry.studentName}
      </Text>

      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <Text className="text-xs font-medium text-gray-500 mb-1">
            Nota {maxScore !== null ? `(0-${maxScore})` : ""}
          </Text>
          <TextInput
            className={`border rounded-lg px-3 py-2 text-sm ${
              scoreDisabled
                ? "border-gray-200 bg-gray-100 text-gray-500"
                : error
                  ? "border-red-400"
                  : "border-gray-200"
            }`}
            style={{ textAlign: "center" }}
            placeholder="-"
            keyboardType="decimal-pad"
            value={displayScore}
            editable={!scoreDisabled}
            onChangeText={handleScoreChange}
            onEndEditing={handleScoreEndEditing}
          />
          {error && (
            <Text className="mt-1 text-xs text-red-500">{error}</Text>
          )}
        </View>

        <View style={{ flex: 2 }}>
          <Text className="text-xs font-medium text-gray-500 mb-1">
            Observación
          </Text>
          <TextInput
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
            placeholder="Opcional"
            value={entry.observation}
            onChangeText={onObservationChange}
          />
        </View>
      </View>
    </View>
  );
}
