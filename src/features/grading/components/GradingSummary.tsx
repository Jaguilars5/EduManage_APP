import { View, Text } from "react-native";

interface Props {
  total: number;
  graded: number;
}

export default function GradingSummary({ total, graded }: Props) {
  return (
    <View className="flex-row items-center justify-between bg-white px-4 py-3 border-b border-gray-100">
      <Text className="text-sm text-gray-500">
        {graded} de {total} calificados
      </Text>
      <View className="bg-emerald-50 rounded-full px-2.5 py-0.5">
        <Text className="text-xs font-medium text-emerald-700">
          {total > 0 ? Math.round((graded / total) * 100) : 0}% completo
        </Text>
      </View>
    </View>
  );
}
