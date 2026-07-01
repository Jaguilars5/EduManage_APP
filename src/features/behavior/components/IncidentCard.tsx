import { View, Text } from "react-native";
import { AlertTriangle, User, Calendar } from "lucide-react-native";
import SeverityBadge from "./SeverityBadge";
import type { ConductIncidentT } from "../types/behavior.types";

interface Props {
  incident: ConductIncidentT;
}

export default function IncidentCard({ incident }: Props) {
  return (
    <View className="bg-white rounded-xl p-4 mx-4 mb-3 border border-gray-100 shadow-sm">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 mr-3">
          <View className="flex-row items-center">
            <User size={14} color="#4B5563" />
            <Text className="text-sm font-semibold text-gray-900 ml-1.5">
              {incident.enrollment_name}
            </Text>
          </View>

          <View className="flex-row items-center mt-2">
            <AlertTriangle size={14} color="#6B7280" />
            <Text className="text-xs text-gray-600 ml-1.5">
              {incident.incident_type_name}
            </Text>
          </View>

          <View className="flex-row items-center mt-1.5">
            <Calendar size={14} color="#9CA3AF" />
            <Text className="text-xs text-gray-400 ml-1.5">
              {incident.incident_date}
            </Text>
          </View>
        </View>

        <SeverityBadge severityName={incident.severity_name} />
      </View>

      {incident.description ? (
        <Text
          className="text-xs text-gray-500 mt-2 leading-relaxed"
          numberOfLines={2}
        >
          {incident.description}
        </Text>
      ) : null}
    </View>
  );
}
