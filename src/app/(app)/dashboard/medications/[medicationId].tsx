import { medicationModelToInput } from "@/api/medications/medications";
import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import { DeleteMedicationModal } from "@/components/medications/delete-medication-modal";
import { MedicationLogEntryCard } from "@/components/medications/medication-log-entry-card";
import { formatMedicationSchedule } from "@/components/medications/medication-display";
import { useDeleteMedication } from "@/hooks/useDeleteMedication";
import { useMedications } from "@/hooks/useMedications";
import { useUpdateMedication } from "@/hooks/useUpdateMedication";
import { useToast } from "@/store/ToastContext";
import { useAuth } from "@/store/auth/AuthContext";
import { useMedicationLogs } from "@/store/medication-logs/MedicationLogContext";
import { borderPrimary } from "@/theme/borders";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type { MedicationStatus } from "@/types/medication";
import { waitForToastPresentation } from "@/utils/navigation-feedback";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { router, type Href, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function MedicationDetailsScreen() {
  const { medicationId } = useLocalSearchParams<{ medicationId: string }>();
  const numericMedicationId = Number(medicationId);
  const { token, user } = useAuth();
  const { showToast } = useToast();
  const { error, isLoading, medications } = useMedications();
  const updateMutation = useUpdateMedication();
  const deleteMutation = useDeleteMedication();
  const { deleteEntriesForMedication, entries: medicationLogEntries } =
    useMedicationLogs();
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const medication = medications.find(
    (item) => item.id === numericMedicationId,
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
            onPress={() => router.dismissTo("/dashboard/medications")}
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
  const detail = [medication.strength, medication.form]
    .filter(Boolean)
    .join(" / ");
  const statusAction = getStatusAction(medication.status);
  const allLogEntries = medicationLogEntries
    .filter((entry) => entry.medicationId === medication.id)
    .sort(
      (first, second) =>
        new Date(second.occurredAt).getTime() -
        new Date(first.occurredAt).getTime(),
    );
  const recentLogEntries = allLogEntries.slice(0, 3);

  async function updateStatus(status: MedicationStatus) {
    if (!token || !medication || updateMutation.isPending) return;

    try {
      await updateMutation.mutateAsync([
        {
          ...medicationModelToInput(medication),
          medicationId: medication.id,
          status,
        },
        token,
      ]);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(
        status === "active"
          ? `${medication.name} is active`
          : status === "paused"
            ? `${medication.name} paused`
            : `${medication.name} moved to completed`,
        "success",
      );
    } catch (statusError) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast(
        statusError instanceof Error
          ? statusError.message
          : "Unable to update medication status.",
        "error",
      );
    }
  }

  async function handleDelete() {
    if (!token || !medication || deleteMutation.isPending) return;

    try {
      await deleteMutation.mutateAsync([medication.id, token]);
      deleteEntriesForMedication(medication.id);
      setDeleteModalVisible(false);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`${medication.name} deleted`, "success");
      await waitForToastPresentation();
      router.dismissTo("/dashboard/medications" as Href);
    } catch (deleteError) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete medication.",
        "error",
      );
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <BackButton href={"/dashboard/medications" as Href} />

        <View style={styles.identitySection}>
          <View style={styles.iconFrame}>
            <Image
              contentFit="contain"
              source={require("../../../../assets/pills-solid-full.svg")}
              style={styles.icon}
            />
          </View>
          <View style={styles.identityCopy}>
            <View style={styles.identityMeta}>
              <Text style={styles.eyebrow}>Medication</Text>
              <View
                style={[
                  styles.statusBadge,
                  medication.status === "active"
                    ? styles.statusBadgeActive
                    : null,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    medication.status === "active"
                      ? styles.statusTextActive
                      : null,
                  ]}
                >
                  {medication.status}
                </Text>
              </View>
            </View>
            <Text style={styles.title}>{medication.name}</Text>
            {detail ? <Text style={styles.subtitle}>{detail}</Text> : null}
            <View
              accessibilityLabel={`For ${personName}`}
              accessible
              style={styles.assignee}
            >
              <Image
                contentFit="contain"
                source={require("../../../../assets/people-roof-solid-full.svg")}
                style={styles.assigneeIcon}
              />
              <Text numberOfLines={1} style={styles.assigneeText}>
                For {personName}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.actionRow}>
          <HapticButton
            onPress={() =>
              router.push(
                `/dashboard/medications/${medication.id}/edit` as Href,
              )
            }
            style={styles.editButton}
          >
            <Text style={styles.editButtonText}>Edit Medication</Text>
          </HapticButton>
          <HapticButton
            disabled={updateMutation.isPending}
            onPress={() => updateStatus(statusAction.status)}
            style={styles.stateButton}
          >
            <Text style={styles.stateButtonText}>
              {updateMutation.isPending ? "Updating..." : statusAction.label}
            </Text>
          </HapticButton>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionEyebrow}>Your reminder schedule</Text>
          <Text style={styles.scheduleText}>
            {formatMedicationSchedule(
              medication.schedule,
              medication.startDate,
            )}
          </Text>
          <Text style={styles.sectionHelper}>
            {medication.status === "active"
              ? "This medication is active and MyDocDay reminders follow the schedule you entered."
              : medication.status === "paused"
                ? "This medication and its scheduled MyDocDay reminders are paused."
                : "This medication is completed and its scheduled MyDocDay reminders are stopped."}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionEyebrow}>Medication information</Text>
          <DetailRow label="For" value={personName} />
          {medication.providerName ? (
            <DetailRow label="Provider" value={medication.providerName} />
          ) : null}
          {medication.startDate ? (
            <DetailRow
              label="Start date"
              value={formatDate(medication.startDate)}
            />
          ) : null}
          {medication.endDate ? (
            <DetailRow
              label="End date"
              value={formatDate(medication.endDate)}
            />
          ) : null}
          {!medication.providerName &&
          !medication.startDate &&
          !medication.endDate ? (
            <Text style={styles.emptyDetail}>No additional details entered.</Text>
          ) : null}
        </View>

        {medication.instructions || medication.notes ? (
          <View style={styles.section}>
            <Text style={styles.sectionEyebrow}>Reference notes</Text>
            {medication.instructions ? (
              <DetailBlock
                label="Instructions entered"
                value={medication.instructions}
              />
            ) : null}
            {medication.notes ? (
              <DetailBlock label="Notes" value={medication.notes} />
            ) : null}
          </View>
        ) : null}

        <View style={styles.logSection}>
          <View style={styles.logHeader}>
            <View style={styles.logHeaderCopy}>
              <Text style={styles.sectionEyebrow}>Medication log</Text>
              <Text style={styles.logTitle}>Notes over time</Text>
            </View>
            {allLogEntries.length > 0 ? (
              <Text style={styles.logCount}>
                {allLogEntries.length} {" "}
                {allLogEntries.length === 1
                  ? "entry"
                  : "entries"}
              </Text>
            ) : null}
          </View>
          <Text style={styles.sectionHelper}>
            Record an observation, note, or question with the date and time it
            happened.
          </Text>

          {recentLogEntries.length > 0 ? (
            <View style={styles.logList}>
              {recentLogEntries.map((entry) => (
                <MedicationLogEntryCard
                  entry={entry}
                  key={entry.id}
                  onEdit={() =>
                    router.push(
                      `/dashboard/medications/${medication.id}/logs/${entry.id}/edit?returnTo=detail` as Href,
                    )
                  }
                />
              ))}
            </View>
          ) : (
            <View style={styles.logEmptyState}>
              <Text style={styles.logEmptyTitle}>No log entries yet</Text>
              <Text style={styles.logEmptyText}>
                Nothing is logged automatically. Add only the information you
                want to remember.
              </Text>
            </View>
          )}

          <View style={styles.logActions}>
            <HapticButton
              onPress={() =>
                router.push(
                  `/dashboard/medications/${medication.id}/logs/add?returnTo=detail` as Href,
                )
              }
              style={styles.addLogButton}
            >
              <Text style={styles.addLogButtonText}>+ Add Log Entry</Text>
            </HapticButton>
            <HapticButton
              onPress={() =>
                router.push(
                  `/dashboard/medications/${medication.id}/logs` as Href,
                )
              }
              style={styles.viewLogButton}
            >
              <Text style={styles.viewLogButtonText}>View Log History</Text>
            </HapticButton>
          </View>
        </View>

        {medication.status !== "completed" ? (
          <HapticButton
            disabled={updateMutation.isPending}
            onPress={() => updateStatus("completed")}
            style={styles.completeButton}
          >
            <Text style={styles.completeButtonText}>Move to Completed</Text>
          </HapticButton>
        ) : null}

        <View style={styles.safetySection}>
          <Text style={styles.safetyTitle}>Your information, not advice</Text>
          <Text style={styles.safetyText}>
            Pausing, completing, editing, or deleting a MyDocDay record only
            changes this app and its reminders. It is not guidance to start,
            change, or stop a medication.
          </Text>
        </View>

        <View style={styles.dangerSection}>
          <Text style={styles.dangerTitle}>Delete Medication</Text>
          <Text style={styles.dangerText}>
            Permanently remove this medication, its log entries, and its
            attached MyDocDay reminders from your care information. Health
            Actions created from its log remain available.
          </Text>
          <HapticButton
            onPress={() => setDeleteModalVisible(true)}
            style={styles.deleteButton}
          >
            <Text style={styles.deleteButtonText}>Delete Medication</Text>
          </HapticButton>
        </View>
      </ScrollView>

      <DeleteMedicationModal
        isDeleting={deleteMutation.isPending}
        medicationName={medication.name}
        onClose={() => setDeleteModalVisible(false)}
        onConfirm={handleDelete}
        visible={deleteModalVisible}
      />
    </SafeAreaView>
  );
}

function LoadingState() {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.centeredState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.stateText}>Loading medication...</Text>
      </View>
    </SafeAreaView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function DetailBlock({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailBlock}>
      <Text style={styles.detailBlockLabel}>{label}</Text>
      <Text style={styles.detailBlockValue}>{value}</Text>
    </View>
  );
}

function getStatusAction(status: MedicationStatus): {
  label: string;
  status: MedicationStatus;
} {
  return status === "active"
    ? { label: "Pause Medication", status: "paused" }
    : status === "paused"
      ? { label: "Resume Medication", status: "active" }
      : { label: "Make Active", status: "active" };
}

function formatDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#f4f7fa", flex: 1 },
  content: { gap: 18, padding: 24, paddingBottom: 120 },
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
  identitySection: {
    ...borderPrimary,
    alignItems: "flex-start",
    backgroundColor: "#ffffff",
    borderRadius: 10,
    flexDirection: "row",
    gap: 14,
    padding: 18,
  },
  iconFrame: {
    alignItems: "center",
    backgroundColor: "rgba(28, 184, 178, 0.12)",
    borderRadius: 10,
    height: 52,
    justifyContent: "center",
    width: 52,
  },
  icon: { height: 27, tintColor: colors.secondary, width: 27 },
  identityCopy: { flex: 1, gap: 5, minWidth: 0 },
  identityMeta: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  eyebrow: {
    color: colors.secondary,
    fontFamily: fonts.heading,
    fontSize: 12,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  statusBadge: {
    backgroundColor: "#f1f5f9",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusBadgeActive: { backgroundColor: "rgba(28, 184, 178, 0.1)" },
  statusText: {
    color: "#68778b",
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  statusTextActive: { color: "#39716f" },
  title: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 25,
    fontWeight: fontWeights.bold,
  },
  subtitle: { color: "#647286", fontFamily: fonts.body, fontSize: 13 },
  assignee: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(28, 184, 178, 0.1)",
    borderRadius: 5,
    flexDirection: "row",
    gap: 4,
    marginTop: 3,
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
  actionRow: { flexDirection: "row", gap: 10 },
  editButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    flex: 1,
    justifyContent: "center",
    minHeight: 48,
  },
  editButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  stateButton: {
    alignItems: "center",
    backgroundColor: "#d9f1f0",
    borderRadius: 8,
    flex: 1,
    justifyContent: "center",
    minHeight: 48,
  },
  stateButtonText: {
    color: "#315f5d",
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.bold,
  },
  section: {
    ...borderPrimary,
    backgroundColor: "#ffffff",
    borderRadius: 10,
    gap: 11,
    padding: 18,
  },
  sectionEyebrow: {
    color: colors.secondary,
    fontFamily: fonts.heading,
    fontSize: 12,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  scheduleText: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 19,
    fontWeight: fontWeights.semibold,
    lineHeight: 25,
  },
  sectionHelper: {
    color: "#647286",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  detailRow: {
    borderTopColor: "rgba(31, 53, 87, 0.09)",
    borderTopWidth: 1,
    gap: 4,
    paddingTop: 11,
  },
  detailLabel: {
    color: "#7b8798",
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
    textTransform: "uppercase",
  },
  detailValue: { color: colors.primary, fontFamily: fonts.body, fontSize: 14 },
  emptyDetail: { color: "#7b8798", fontFamily: fonts.body, fontSize: 13 },
  detailBlock: { gap: 4 },
  detailBlockLabel: {
    color: "#7b8798",
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
    textTransform: "uppercase",
  },
  detailBlockValue: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
  logSection: { gap: 11 },
  logHeader: {
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  logHeaderCopy: { gap: 3 },
  logTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 19,
    fontWeight: fontWeights.semibold,
  },
  logCount: {
    color: "#6b788a",
    fontFamily: fonts.body,
    fontSize: 11,
  },
  logList: { gap: 10 },
  logEmptyState: {
    ...borderPrimary,
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 10,
    gap: 5,
    padding: 20,
  },
  logEmptyTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 16,
    fontWeight: fontWeights.semibold,
  },
  logEmptyText: {
    color: "#647286",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
  logActions: { flexDirection: "row", gap: 10 },
  addLogButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    flex: 1,
    justifyContent: "center",
    minHeight: 48,
  },
  addLogButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
  viewLogButton: {
    alignItems: "center",
    borderColor: "rgba(31, 53, 87, 0.2)",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 48,
  },
  viewLogButtonText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.semibold,
  },
  completeButton: {
    alignItems: "center",
    borderColor: "rgba(31, 53, 87, 0.2)",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 48,
  },
  completeButtonText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  safetySection: {
    borderTopColor: "rgba(31, 53, 87, 0.18)",
    borderTopWidth: 1,
    gap: 5,
    paddingTop: 16,
  },
  safetyTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  safetyText: {
    color: "#647286",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  dangerSection: {
    borderTopColor: "rgba(210, 71, 71, 0.22)",
    borderTopWidth: 1,
    gap: 8,
    marginTop: 10,
    paddingTop: 22,
  },
  dangerTitle: {
    color: "#d24747",
    fontFamily: fonts.heading,
    fontSize: 17,
    fontWeight: fontWeights.semibold,
  },
  dangerText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  deleteButton: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: "#d24747",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: 6,
    minHeight: 48,
  },
  deleteButtonText: {
    color: "#d24747",
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
});
