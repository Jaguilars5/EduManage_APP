import { View, Text } from "react-native";

interface Props {
  severityName: string;
}

const SEVERITY_COLORS: Record<string, { bg: string; text: string }> = {
  ALTA: { bg: "bg-red-100", text: "text-red-700" },
  ALTO: { bg: "bg-red-100", text: "text-red-700" },
  MEDIA: { bg: "bg-yellow-100", text: "text-yellow-700" },
  MEDIO: { bg: "bg-yellow-100", text: "text-yellow-700" },
  BAJA: { bg: "bg-green-100", text: "text-green-700" },
  BAJO: { bg: "bg-green-100", text: "text-green-700" },
};

export default function SeverityBadge({ severityName }: Props) {
  const color = SEVERITY_COLORS[severityName.toUpperCase()] ?? {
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
