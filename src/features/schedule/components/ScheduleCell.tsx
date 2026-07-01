import { View, Text } from "react-native";
import { Clock, BookOpen, Users } from "lucide-react-native";
import type { ScheduleEntryT } from "../types/schedule.types";

interface Props {
  entry: ScheduleEntryT;
}

function formatTime(time: string): string {
  const [h, m] = time.split(":");
  return `${Number(h)}:${(m ?? "00").padStart(2, "0")}`;
}

export default function ScheduleCell({ entry }: Props) {
  return (
    <View className="bg-white rounded-xl p-4 mx-4 mb-3 border border-blue-100 shadow-sm">
      <View className="flex-row items-start">
        <View className="bg-blue-50 rounded-lg p-2 mr-3 items-center min-w-[52px]">
          <Clock size={16} color="#2563EB" />
          <Text className="text-xs font-bold text-blue-700 mt-1">
            {formatTime(entry.startTime)}
          </Text>
          <Text className="text-xs text-blue-400">
            {formatTime(entry.endTime)}
          </Text>
        </View>

        <View className="flex-1">
          <View className="flex-row items-center">
            <BookOpen size={14} color="#4B5563" />
            <Text className="text-sm font-semibold text-gray-900 ml-1.5">
              {entry.subjectOfferingName}
            </Text>
          </View>

          <View className="flex-row items-center mt-1.5">
            <Users size={14} color="#6B7280" />
            <Text className="text-xs text-gray-500 ml-1.5">
              {entry.sectionName}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
