import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import { DeleteMedicationLogModal } from "@/components/medications/delete-medication-log-modal";
import { MedicationLogEntryCard } from "@/components/medications/medication-log-entry-card";
import { useMedications } from "@/hooks/useMedications";
import { useToast } from "@/store/ToastContext";
import { useAuth } from "@/store/auth/AuthContext";
import { useMedicationLogs } from "@/store/medication-logs/MedicationLogContext";
import { borderPrimary } from "@/theme/borders";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { router, type Href, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function MedicationLogHistoryScreen() {
  const { medicationId } = useLocalSearchParams<{ medicationId: string }>();
  const numericMedicationId = Number(medicationId);
  const { user } = useAuth();
  const { error, isLoading, medications } = useMedications();
  const { deleteEntry, entries } = useMedicationLogs();
  const { showToast } = useToast();
  const [entryToDelete, setEntryToDelete] = useState<string | null>(null);
  const medication = medications.find((item) => item.id === numericMedicationId);
  const medicationEntries = useMemo(
    () =>
      entries
        .filter((entry) => entry.medicationId === numericMedicationId)
        .sort(
          (first, second) =>
            new Date(second.occurredAt).getTime() -
            new Date(first.occurredAt).getTime(),
        ),
    [entries, numericMedicationId],
  );

  if (isLoading) {
    return <LoadingState />;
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
            onPress={() => router.dismissTo("/dashboard/medications" as Href)}
            style={styles.returnButton}
          >
            <Text style={styles.returnButtonText}>Return to medications</Text>
          </HapticButton>
        </View>
      </SafeAreaView>
    );
  }

  const personName =
    medication.careMember?.firstName || user?.firstName || "Account owner";

  function handleDelete() {
    if (!entryToDelete) return;

    deleteEntry(entryToDelete);
    setEntryToDelete(null);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast("Log entry deleted", "success");
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <BackButton
          href={`/dashboard/medications/${medication.id}` as Href}
        />

        <View style={styles.header}>
          <Text style={styles.eyebrow}>Medication log</Text>
          <Text style={styles.title}>{medication.name}</Text>
          <Text style={styles.description}>
            A timestamped history of the information you chose to record.
          </Text>
        </View>

        <View style={styles.medicationCard}>
          <View style={styles.iconFrame}>
            <Image
              contentFit="contain"
              source={require("../../../../../../assets/pills-solid-full.svg")}
              style={styles.icon}
            />
          </View>
          <View style={styles.medicationCopy}>
            <Text style={styles.medicationName}>{medication.name}</Text>
            <View style={styles.assignee}>
              <Image
                contentFit="contain"
                source={require("../../../../../../assets/people-roof-solid-full.svg")}
                style={styles.assigneeIcon}
              />
              <Text numberOfLines={1} style={styles.assigneeText}>
                For {personName}
              </Text>
            </View>
          </View>
          <Text style={styles.entryCount}>
            {medicationEntries.length} {medicationEntries.length === 1 ? "entry" : "entries"}
          </Text>
        </View>

        <HapticButton
          onPress={() =>
            router.push(
              `/dashboard/medications/${medication.id}/logs/add` as Href,
            )
          }
          style={styles.addButton}
        >
          <Text style={styles.addButtonText}>+ Add Log Entry</Text>
        </HapticButton>

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Log history</Text>
          {medicationEntries.length > 0 ? (
            <Text style={styles.listHelper}>Newest first</Text>
          ) : null}
        </View>

        {medicationEntries.length > 0 ? (
          <View style={styles.entryList}>
            {medicationEntries.map((entry) => (
              <MedicationLogEntryCard
                entry={entry}
                key={entry.id}
                onDelete={() => setEntryToDelete(entry.id)}
                onEdit={() =>
                  router.push(
                    `/dashboard/medications/${medication.id}/logs/${entry.id}/edit` as Href,
                  )
                }
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No log entries yet</Text>
            <Text style={styles.emptyText}>
              Add an observation, general note, or question you want to
              remember. Nothing is recorded automatically.
            </Text>
          </View>
        )}

        <View style={styles.safetyCard}>
          <Text style={styles.safetyTitle}>About your medication log</Text>
          <Text style={styles.safetyText}>
            These entries are private organizational notes. MyDocDay does not
            monitor them, determine whether a medication caused an observation,
            or send them to a healthcare professional. Contact a qualified
            healthcare professional for medical questions and use emergency
            services for urgent help.
          </Text>
        </View>
      </ScrollView>

      <DeleteMedicationLogModal
        hasHealthAction={Boolean(
          medicationEntries.find((entry) => entry.id === entryToDelete)
            ?.careTaskId,
        )}
        onClose={() => setEntryToDelete(null)}
        onConfirm={handleDelete}
        visible={Boolean(entryToDelete)}
      />
    </SafeAreaView>
  );
}

function LoadingState() {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.centeredState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.stateText}>Loading medication log...</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#f4f7fa", flex: 1 },
  content: { gap: 17, padding: 24, paddingBottom: 120 },
  header: { gap: 6 },
  eyebrow: {
    color: colors.secondary,
    fontFamily: fonts.heading,
    fontSize: 13,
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
  medicationCard: {
    ...borderPrimary,
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 10,
    flexDirection: "row",
    gap: 12,
    padding: 15,
  },
  iconFrame: {
    alignItems: "center",
    backgroundColor: "rgba(28, 184, 178, 0.12)",
    borderRadius: 8,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  icon: { height: 22, tintColor: colors.secondary, width: 22 },
  medicationCopy: { flex: 1, gap: 5, minWidth: 0 },
  medicationName: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 16,
    fontWeight: fontWeights.semibold,
  },
  assignee: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(28, 184, 178, 0.1)",
    borderRadius: 5,
    flexDirection: "row",
    gap: 4,
    maxWidth: 140,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  assigneeIcon: { height: 10, tintColor: "#39716f", width: 11 },
  assigneeText: {
    color: "#39716f",
    flexShrink: 1,
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.bold,
  },
  entryCount: {
    color: "#6b788a",
    fontFamily: fonts.body,
    fontSize: 11,
  },
  addButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 50,
  },
  addButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.bold,
  },
  listHeader: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 2,
  },
  listTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 19,
    fontWeight: fontWeights.semibold,
  },
  listHelper: { color: "#7b8798", fontFamily: fonts.body, fontSize: 11 },
  entryList: { gap: 11 },
  emptyCard: {
    ...borderPrimary,
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 10,
    gap: 6,
    padding: 24,
  },
  emptyTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 17,
    fontWeight: fontWeights.semibold,
  },
  emptyText: {
    color: "#647286",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
  safetyCard: {
    backgroundColor: "#e9edf2",
    borderLeftColor: colors.primary,
    borderLeftWidth: 3,
    borderRadius: 8,
    gap: 5,
    marginTop: 5,
    padding: 15,
  },
  safetyTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
  safetyText: {
    color: "#5d6979",
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 17,
  },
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
