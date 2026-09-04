import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import { MedicationLogForm } from "@/components/medications/medication-log-form";
import { buildMedicationLogCareTask } from "@/components/medications/medication-log-actions";
import { useCreateCareTask } from "@/hooks/useCreateCareTask";
import { useMedications } from "@/hooks/useMedications";
import { useToast } from "@/store/ToastContext";
import { useAuth } from "@/store/auth/AuthContext";
import { useMedicationLogs } from "@/store/medication-logs/MedicationLogContext";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type { MedicationLogFormSubmission } from "@/types/medication-log";
import { waitForToastPresentation } from "@/utils/navigation-feedback";
import * as Haptics from "expo-haptics";
import { router, type Href, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, View } from "react-native";

export default function EditMedicationLogScreen() {
  const { logId, medicationId, returnTo } = useLocalSearchParams<{
    logId: string;
    medicationId: string;
    returnTo?: string;
  }>();
  const numericMedicationId = Number(medicationId);
  const { token, user } = useAuth();
  const { error, isLoading, medications } = useMedications();
  const { entries, updateEntry } = useMedicationLogs();
  const { showToast } = useToast();
  const createTaskMutation = useCreateCareTask();
  const medication = medications.find((item) => item.id === numericMedicationId);
  const entry = entries.find(
    (item) => item.id === logId && item.medicationId === numericMedicationId,
  );
  const historyPath = `/dashboard/medications/${numericMedicationId}/logs` as Href;
  const detailPath = `/dashboard/medications/${numericMedicationId}` as Href;
  const destination = returnTo === "detail" ? detailPath : historyPath;

  if (isLoading) {
    return <LoadingState />;
  }

  if (error || !medication || !entry) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.centeredState}>
          <Text style={styles.stateTitle}>Log entry not available</Text>
          <Text style={styles.stateText}>
            {error || "This medication log entry could not be found."}
          </Text>
          <HapticButton
            onPress={() => router.dismissTo(historyPath)}
            style={styles.returnButton}
          >
            <Text style={styles.returnButtonText}>Return to medication log</Text>
          </HapticButton>
        </View>
      </SafeAreaView>
    );
  }

  const personName =
    medication.careMember?.firstName || user?.firstName || "Account owner";
  const medicationRecord = medication;
  const logEntry = entry;

  async function handleSubmit(submission: MedicationLogFormSubmission) {
    try {
      let careTaskId = logEntry.careTaskId ?? undefined;

      if (submission.createHealthAction && !careTaskId) {
        if (!token || !submission.healthActionDueDate) {
          showToast("Your session has expired. Please sign in again.", "error");
          return;
        }

        const taskResult = await createTaskMutation.mutateAsync([
          buildMedicationLogCareTask(medicationRecord, submission),
          token,
        ]);
        careTaskId = taskResult.task.id;
      }

      updateEntry(logId, {
        ...submission.logEntry,
        ...(careTaskId ? { careTaskId } : {}),
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(
        submission.createHealthAction
          ? "Log entry and Health Action updated"
          : "Log entry updated",
        "success",
      );
      await waitForToastPresentation();
      router.dismissTo(destination);
    } catch (saveError) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast(
        saveError instanceof Error
          ? saveError.message
          : "Unable to update the log entry.",
        "error",
      );
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <BackButton href={destination} />
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Medication log</Text>
          <Text style={styles.title}>Edit Log Entry</Text>
          <Text style={styles.description}>
            Update this note for {personName}&apos;s {medication.name}.
          </Text>
        </View>
        <View style={styles.formContainer}>
          <MedicationLogForm
            initialCareTaskId={entry.careTaskId}
            initialDescription={entry.description}
            initialOccurredAt={entry.occurredAt}
            initialType={entry.entryType}
            medicationId={medication.id}
            mode="edit"
            onSubmit={handleSubmit}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

function LoadingState() {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.centeredState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.stateText}>Loading log entry...</Text>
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
    textAlign: "center",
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
