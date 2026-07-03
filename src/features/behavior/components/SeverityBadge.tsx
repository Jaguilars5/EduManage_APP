import { View, Text } from "react-native";

interface Props {
  severityName: string;
}

const SEVERITY_COLORS: Record<string, { bg: string; text: string }> = {
  HIGH: { bg: "bg-red-100", text: "text-red-700" },
  MEDIUM: { bg: "bg-yellow-100", text: "text-yellow-700" },
  LOW: { bg: "bg-green-100", text: "text-green-700" },
};

function normalizeSeverityKey(raw: string): string {
  const upper = raw.toUpperCase();
  if (upper === "ALTO" || upper === "ALTA") return "HIGH";
  if (upper === "MEDIO" || upper === "MEDIA") return "MEDIUM";
  if (upper === "BAJO" || upper === "BAJA") return "LOW";
  return upper;
}

export default function SeverityBadge({ severityName }: Props) {
  const color = SEVERITY_COLORS[normalizeSeverityKey(severityName)] ?? {
    bg: "bg-gray-100",
    text: "text-gray-700",
  };

  return (
    <View className={`px-2.5 py-0.5 rounded-full ${color.bg}`}>
      <Text className={`text-xs font-medium ${color.text}`}>
        {severityName}
      </Text>
    </View>
  );
}
