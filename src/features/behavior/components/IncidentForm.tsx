import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  ActivityIndicator,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { format } from "date-fns";
import { ArrowLeft, Save, Calendar } from "lucide-react-native";
import type {
  TeacherSubjectSection,
  Enrollment,
  AcademicPeriod,
} from "../../../shared/types/attendance.types";
import type { IncidentTypeT, SeverityT } from "../types/behavior.types";
import type { CreateConductIncidentPayload } from "../types/behavior.types";

interface Props {
  selectedTss: TeacherSubjectSection | null;
  enrollments: Enrollment[];
  incidentTypes: IncidentTypeT[];
  severities: SeverityT[];
  selectedPeriod: AcademicPeriod | null;
  isSaving: boolean;
  onSubmit: (payload: CreateConductIncidentPayload) => Promise<void>;
  onBack: () => void;
}

export default function IncidentForm({
  selectedTss,
  enrollments,
  incidentTypes,
  severities,
  selectedPeriod,
  isSaving,
  onSubmit,
  onBack,
}: Props) {
  const [selectedEnrollment, setSelectedEnrollment] = useState<number | null>(
    null,
  );
  const [selectedIncidentType, setSelectedIncidentType] = useState<
    number | null
  >(null);
  const [selectedSeverity, setSelectedSeverity] = useState<number | null>(null);
  const [incidentDate, setIncidentDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [description, setDescription] = useState("");
  const [actionsTaken, setActionsTaken] = useState("");
  const [familyNotified, setFamilyNotified] = useState(false);

  const handleSubmit = async () => {
    if (
      !selectedTss ||
      !selectedEnrollment ||
      !selectedIncidentType ||
      !selectedSeverity ||
      !selectedPeriod
    )
      return;

    await onSubmit({
      incident_type: selectedIncidentType,
      severity: selectedSeverity,
      academic_period: selectedPeriod.id,
      enrollment: selectedEnrollment,
      incident_date: format(incidentDate, "yyyy-MM-dd"),
      description,
      actions_taken: actionsTaken,
      family_notified: familyNotified,
    });
  };

  const isValid =
    selectedEnrollment &&
    selectedIncidentType &&
    selectedSeverity &&
    selectedPeriod;

  return (
    <View className="flex-1 bg-gray-50">
      <View className="bg-white px-4 py-3 flex-row items-center border-b border-gray-200">
        <TouchableOpacity onPress={onBack} className="flex-row items-center">
          <ArrowLeft size={22} color="#4B5563" />
        </TouchableOpacity>
        <Text className="text-lg font-semibold text-gray-900 ml-3">
          Reportar Incidente
        </Text>
      </View>

      <ScrollView className="flex-1 px-4 pt-4">
        <View className="bg-white rounded-xl p-4 mb-4 border border-gray-200">
          <Text className="text-xs text-gray-500">Materia</Text>
          <Text className="font-semibold text-gray-900 mt-0.5">
            {selectedTss?.subject_offering_name ?? "—"}
          </Text>
          {selectedTss?.subject_offering_section_name ? (
            <Text className="text-xs text-gray-500 mt-0.5">
              {selectedTss.subject_offering_section_name}
            </Text>
          ) : null}
        </View>

        <Text className="text-sm font-medium text-gray-700 mb-2">
          Estudiante
        </Text>
        <View className="bg-white rounded-xl overflow-hidden mb-4 border border-gray-200">
          {enrollments.map((enr) => (
            <TouchableOpacity
              key={enr.id}
              className={`p-3 border-b border-gray-100 ${
                selectedEnrollment === enr.id ? "bg-blue-50" : ""
              }`}
              onPress={() => setSelectedEnrollment(enr.id)}
            >
              <Text
                className={`text-sm ${
                  selectedEnrollment === enr.id
                    ? "text-blue-700 font-semibold"
                    : "text-gray-900"
                }`}
              >
                {enr.student_name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text className="text-sm font-medium text-gray-700 mb-2">
          Tipo de Incidente
        </Text>
        <View className="bg-white rounded-xl overflow-hidden mb-4 border border-gray-200">
          {incidentTypes.map((type) => (
            <TouchableOpacity
              key={type.id}
              className={`p-3 border-b border-gray-100 ${
                selectedIncidentType === type.id ? "bg-blue-50" : ""
              }`}
              onPress={() => setSelectedIncidentType(type.id)}
            >
              <Text
                className={`text-sm ${
                  selectedIncidentType === type.id
                    ? "text-blue-700 font-semibold"
                    : "text-gray-900"
                }`}
              >
                {type.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text className="text-sm font-medium text-gray-700 mb-2">
          Severidad
        </Text>
        <View className="flex-row flex-wrap gap-2 mb-4">
          {severities.map((sev) => (
            <TouchableOpacity
              key={sev.id}
              className={`px-4 py-2 rounded-full border ${
                selectedSeverity === sev.id
                  ? "bg-blue-600 border-blue-600"
                  : "bg-white border-gray-200"
              }`}
              onPress={() => setSelectedSeverity(sev.id)}
            >
              <Text
                className={`text-sm ${
                  selectedSeverity === sev.id ? "text-white" : "text-gray-700"
                }`}
              >
                {sev.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text className="text-sm font-medium text-gray-700 mb-2">Fecha</Text>
        <TouchableOpacity
          className="bg-white rounded-xl p-4 border border-gray-200 flex-row items-center mb-4"
          onPress={() => setShowDatePicker(true)}
        >
          <Calendar size={20} color="#6B7280" />
          <Text className="ml-3 text-gray-900">
            {format(incidentDate, "dd/MM/yyyy")}
          </Text>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={incidentDate}
            mode="date"
            display="default"
            onChange={(_, date) => {
              setShowDatePicker(false);
              if (date) setIncidentDate(date);
            }}
          />
        )}

        <Text className="text-sm font-medium text-gray-700 mb-2">
          Descripción
        </Text>
        <TextInput
          className="bg-white rounded-xl p-4 border border-gray-200 text-sm mb-4 min-h-[80px]"
          placeholder="Describa el incidente..."
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
        />

        <Text className="text-sm font-medium text-gray-700 mb-2">
          Acciones Tomadas
        </Text>
        <TextInput
          className="bg-white rounded-xl p-4 border border-gray-200 text-sm mb-4 min-h-[80px]"
          placeholder="Acciones realizadas..."
          value={actionsTaken}
          onChangeText={setActionsTaken}
          multiline
          textAlignVertical="top"
        />

        <View className="flex-row items-center justify-between bg-white rounded-xl p-4 border border-gray-200 mb-6">
          <Text className="text-sm text-gray-700">Familia Notificada</Text>
          <Switch
            value={familyNotified}
            onValueChange={setFamilyNotified}
            trackColor={{ false: "#D1D5DB", true: "#93C5FD" }}
            thumbColor={familyNotified ? "#2563EB" : "#F9FAFB"}
          />
        </View>

        <TouchableOpacity
          className={`rounded-xl py-4 items-center flex-row justify-center mb-8 ${
            isValid ? "bg-blue-600" : "bg-gray-300"
          }`}
          onPress={handleSubmit}
          disabled={!isValid || isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Save size={20} color="white" />
              <Text className="text-white font-semibold ml-2">
                Reportar Incidente
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
