import { BackButton } from "@/components/common/BackButton";
import { AddMedicationForm } from "@/components/medications/add-medication-form";
import { HapticButton } from "@/components/common/HapticButton";
import { useMedications } from "@/hooks/useMedications";
import { useUpdateMedication } from "@/hooks/useUpdateMedication";
import { useToast } from "@/store/ToastContext";
import { useAuth } from "@/store/auth/AuthContext";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type { CreateMedicationInput } from "@/types/medication";
import { waitForToastPresentation } from "@/utils/navigation-feedback";
import * as Haptics from "expo-haptics";
import { router, type Href, useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function EditMedicationScreen() {
  const { medicationId } = useLocalSearchParams<{ medicationId: string }>();
  const numericMedicationId = Number(medicationId);
  const { token } = useAuth();
  const { showToast } = useToast();
  const { error, isLoading, medications } = useMedications();
  const updateMutation = useUpdateMedication();
  const medication = medications.find(
    (item) => item.id === numericMedicationId,
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.centeredState}>
          <ActivityIndicator color={colors.secondary} />
          <Text style={styles.stateText}>Loading medication...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !medication) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.centeredState}>
          <Text style={styles.stateTitle}>Medication not available</Text>
          <Text style={styles.stateText}>
            {error || "This medication could not be found."}
          </Text>
          <HapticButton
            onPress={() =>
              router.dismissTo("/dashboard/medications" as Href)
            }
            style={styles.returnButton}
          >
            <Text style={styles.returnButtonText}>Return to medications</Text>
          </HapticButton>
        </View>
      </SafeAreaView>
    );
  }

  async function handleEdit(data: CreateMedicationInput) {
    if (!token || !medication) {
      showToast("Your session has expired. Please sign in again.", "error");
      return;
    }

    try {
      const result = await updateMutation.mutateAsync([
        {
          ...data,
          medicationId: medication.id,
          status: medication.status,
        },
        token,
      ]);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`${result.medication.name} updated`, "success");
      await waitForToastPresentation();
      router.dismissTo(`/dashboard/medications/${medication.id}` as Href);
    } catch (updateError) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast(
        updateError instanceof Error
          ? updateError.message
          : "Unable to update medication.",
        "error",
      );
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <BackButton
          href={`/dashboard/medications/${medication.id}` as Href}
        />
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Medications</Text>
          <Text style={styles.title}>Edit Medication</Text>
          <Text style={styles.description}>
            Update the information and reminder schedule you entered for {" "}
            {medication.name}.
          </Text>
        </View>
        <View style={styles.formContainer}>
          <AddMedicationForm
            initialMedication={medication}
            isSubmitting={updateMutation.isPending}
            mode="edit"
            onEditSubmit={handleEdit}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#f4f7fa", flex: 1 },
  content: { flex: 1, gap: 12, paddingHorizontal: 24, paddingTop: 24 },
  header: { gap: 7 },
  eyebrow: {
    color: colors.secondary,
    fontFamily: fonts.heading,
    fontSize: 14,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  title: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 30,
    fontWeight: fontWeights.bold,
    lineHeight: 36,
  },
  description: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
  formContainer: { flex: 1, paddingTop: 8 },
  centeredState: {
    alignItems: "center",
    flex: 1,
    gap: 10,
    justifyContent: "center",
    padding: 24,
  },
  stateTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 22,
    fontWeight: fontWeights.semibold,
  },
  stateText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 14,
    textAlign: "center",
  },
  returnButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  returnButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontWeight: fontWeights.semibold,
  },
});
