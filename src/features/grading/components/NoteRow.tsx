import { View, Text, TextInput } from "react-native";
import type { GradingRosterEntry } from "../types/grading.types";

interface Props {
  entry: GradingRosterEntry;
  maxScore: number;
  onScoreChange: (score: number | null) => void;
  onObservationChange: (text: string) => void;
}

export default function NoteRow({
  entry,
  maxScore,
  onScoreChange = () => {},
  onObservationChange = () => {},
}: Props) {
  const displayScore =
    entry.numericScore != null && !isNaN(entry.numericScore)
      ? entry.numericScore.toString()
      : "";

  return (
    <View className="bg-white rounded-xl p-4 mb-2 border border-gray-100">
      <Text className="text-sm font-semibold text-gray-900 mb-3">
        {entry.studentName}
      </Text>

      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <Text className="text-xs font-medium text-gray-500 mb-1">
            Nota (0-{maxScore})
          </Text>
          <TextInput
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
            style={{ textAlign: "center" }}
            placeholder="-"
            keyboardType="decimal-pad"
            value={displayScore}
            onChangeText={(text) => {
              const cleaned = text.replace(/[^0-9.]/g, "");
              const val =
                cleaned === "" || cleaned === "." ? null : Number(cleaned);
              if (val === null) {
                onScoreChange(null);
              } else if (!isNaN(val) && !isNaN(maxScore)) {
                onScoreChange(Math.min(val, maxScore));
              }
            }}
          />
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
