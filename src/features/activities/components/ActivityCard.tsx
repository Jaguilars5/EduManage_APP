import { View, Text } from "react-native";
import { BookOpen, Calendar, Award } from "lucide-react-native";
import type { EvaluativeActivityT } from "../types/activities.types";

interface Props {
  activity: EvaluativeActivityT;
}

export default function ActivityCard({ activity }: Props) {
  return (
    <View className="bg-white rounded-xl p-4 mx-4 mb-3 border border-violet-100 shadow-sm">
      <View className="flex-row items-start">
        <View className="bg-violet-50 rounded-lg p-2.5 mr-3">
          <BookOpen size={18} color="#7C3AED" />
        </View>

        <View className="flex-1">
          <Text className="text-sm font-semibold text-gray-900">
            {activity.title}
          </Text>

          <Text className="text-xs text-gray-500 mt-1">
            {activity.teacher_subject_section_name}
          </Text>

          <View className="flex-row items-center mt-2 gap-4">
            <View className="flex-row items-center">
              <Award size={12} color="#9CA3AF" />
              <Text className="text-xs text-gray-400 ml-1">
                Punt. máx: {activity.max_score}
              </Text>
            </View>

            <View className="flex-row items-center">
              <Calendar size={12} color="#9CA3AF" />
              <Text className="text-xs text-gray-400 ml-1">
                {activity.due_date}
              </Text>
            </View>
          </View>

          {activity.block_component_name && (
            <View className="mt-2">
              <Text className="text-xs text-violet-500 font-medium">
                {activity.block_component_name}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
