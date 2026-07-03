import { useEffect } from "react";
import { useNavigation } from "@react-navigation/native";
import { View, ActivityIndicator, Text } from "react-native";
import { useBehavior } from "../hooks/useBehavior";
import IncidentForm from "../components/IncidentForm";

export default function BehaviorCreateScreen() {
  const navigation = useNavigation();
  const {
    selectedTss,
    enrollments,
    incidentTypes,
    severities,
    selectedPeriod,
    isSaving,
    loadOptions,
    createIncident,
  } = useBehavior();

  useEffect(() => {
    loadOptions();
  }, []);

  async function handleSubmit(payload: Parameters<typeof createIncident>[0]) {
    await createIncident(payload);
    navigation.goBack();
  }

  if (incidentTypes.length === 0) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563EB" />
        <Text className="mt-2 text-gray-500">Cargando...</Text>
      </View>
    );
  }

  return (
    <IncidentForm
      selectedTss={selectedTss}
      enrollments={enrollments}
      incidentTypes={incidentTypes}
      severities={severities}
      selectedPeriod={selectedPeriod}
      isSaving={isSaving}
      onSubmit={handleSubmit}
      onBack={() => navigation.goBack()}
    />
  );
}
