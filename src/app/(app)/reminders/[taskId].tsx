import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import { DeleteCareTaskModal } from "@/components/reminders/delete-care-task-modal";
import { useCareTasks } from "@/hooks/useCareTasks";
import { useDeleteCareTask } from "@/hooks/useDeleteCareTask";
import { useUpdateCareTask } from "@/hooks/useUpdateCareTask";
import { useToast } from "@/store/ToastContext";
import { useAuth } from "@/store/auth/AuthContext";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { waitForToastPresentation } from "@/utils/navigation-feedback";
import * as Haptics from "expo-haptics";
import { router, type Href, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";

function formatDate(date: string) {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(time: string | null) {
  if (!time) return "No specific time";
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatCompletedAt(completedAt: string) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(completedAt));
}

export default function HealthReminderDetailsScreen() {
  const { taskId } = useLocalSearchParams<{ taskId?: string }>();
  const numericTaskId = Number(taskId);
  const { token, user } = useAuth();
  const { showToast } = useToast();
  const { error, isLoading, tasks } = useCareTasks();
  const deleteTaskMutation = useDeleteCareTask();
  const updateTaskMutation = useUpdateCareTask();
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const task = tasks.find((careTask) => careTask.id === numericTaskId);

  async function deleteReminder() {
    if (!token || !task) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast("Your session has expired. Please sign in again.", "error");
      return;
    }

    try {
      await deleteTaskMutation.mutateAsync([task.id, token]);
      setDeleteModalVisible(false);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast("Health reminder deleted successfully", "success");
      await waitForToastPresentation();
      router.dismissTo("/reminders" as Href);
    } catch (deleteError) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete health reminder",
        "error",
      );
    }
  }

  async function reopenReminder() {
    if (!token || !task) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast("Your session has expired. Please sign in again.", "error");
      return;
    }

    try {
      await updateTaskMutation.mutateAsync([
        {
          taskId: task.id,
          careMemberId: task.careMemberId ?? undefined,
          providerId: task.providerId ?? undefined,
          title: task.title,
          notes: task.notes ?? undefined,
          dueDate: task.dueDate,
          dueTime: task.dueTime ?? undefined,
          status: "pending",
        },
        token,
      ]);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast("Health reminder reopened", "success");
    } catch (reopenError) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast(
        reopenError instanceof Error
          ? reopenError.message
          : "Unable to reopen health reminder",
        "error",
      );
    }
  }

  if (isLoading) {
    return <SafeAreaView style={styles.screen}><View style={styles.centeredState}><ActivityIndicator color={colors.secondary} /><Text style={styles.stateText}>Loading health reminder...</Text></View></SafeAreaView>;
  }

  if (error || !task) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.centeredState}>
          <Text style={styles.stateTitle}>Reminder not available</Text>
          <Text style={styles.stateText}>{error || "This health reminder could not be found."}</Text>
          <HapticButton
            onPress={() => router.dismissTo("/reminders" as Href)}
            style={styles.returnButton}
          >
            <Text style={styles.returnButtonText}>Return to reminders</Text>
          </HapticButton>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <BackButton href="/reminders" navigationMode="dismiss" />
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Health Reminder</Text>
          <Text style={styles.title}>{task.title}</Text>
          <Text style={styles.status}>{task.status === "completed" ? "Completed" : "Open"}</Text>
        </View>
        <HapticButton onPress={() => router.push(`/reminders/${numericTaskId}/edit` as Href)} style={styles.editButton}>
          <Text style={styles.editButtonText}>Edit Health Reminder</Text>
        </HapticButton>
        <View style={styles.detailList}>
          <DetailRow
            label="For"
            value={
              task.careMember?.firstName ||
              user?.firstName ||
              "Account owner"
            }
          />
          <DetailRow label="Due date" value={formatDate(task.dueDate)} />
          <DetailRow label="Time" value={formatTime(task.dueTime)} />
          {task.completedAt ? (
            <DetailRow
              label="Completed"
              value={formatCompletedAt(task.completedAt)}
            />
          ) : null}
          {task.providerName ? <DetailRow label="Provider" value={task.providerName} /> : null}
          {task.notes ? <DetailRow label="Details" value={task.notes} /> : null}
        </View>
        {task.status === "completed" ? (
          <HapticButton
            disabled={updateTaskMutation.isPending}
            onPress={reopenReminder}
            style={[
              styles.reopenButton,
              updateTaskMutation.isPending ? styles.buttonPending : null,
            ]}
          >
            <Text style={styles.reopenButtonText}>
              {updateTaskMutation.isPending ? "Reopening..." : "Reopen Task"}
            </Text>
          </HapticButton>
        ) : null}
        <View style={styles.dangerSection}>
          <Text style={styles.dangerTitle}>Delete Health Reminder</Text>
          <Text style={styles.dangerText}>Permanently remove {task.title} from your health reminders.</Text>
          <HapticButton onPress={() => setDeleteModalVisible(true)} style={styles.deleteButton}>
            <Text style={styles.deleteButtonText}>Delete Health Reminder</Text>
          </HapticButton>
        </View>
      </ScrollView>
      <DeleteCareTaskModal isDeleting={deleteTaskMutation.isPending} onClose={() => setDeleteModalVisible(false)} onConfirm={deleteReminder} title={task.title} visible={deleteModalVisible} />
    </SafeAreaView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return <View style={styles.detailRow}><Text style={styles.detailLabel}>{label}</Text><Text style={styles.detailValue}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#f4f7fa", flex: 1 },
  content: { paddingBottom: 48, paddingHorizontal: 24, paddingTop: 14 },
  header: { alignItems: "center", paddingTop: 24 },
  eyebrow: { color: colors.secondary, fontFamily: fonts.body, fontSize: 11, fontWeight: fontWeights.bold, textTransform: "uppercase" },
  title: { color: colors.primary, fontFamily: fonts.heading, fontSize: 27, fontWeight: fontWeights.bold, marginTop: 5, textAlign: "center" },
  status: { color: "#536173", fontFamily: fonts.body, fontSize: 14, marginTop: 5 },
  editButton: { alignItems: "center", backgroundColor: colors.primary, borderRadius: 8, justifyContent: "center", marginTop: 24, minHeight: 48 },
  editButtonText: { color: "#ffffff", fontFamily: fonts.body, fontSize: 14, fontWeight: fontWeights.semibold },
  reopenButton: { alignItems: "center", backgroundColor: colors.secondary, borderRadius: 8, justifyContent: "center", marginTop: 16, minHeight: 48 },
  reopenButtonText: { color: "#ffffff", fontFamily: fonts.body, fontSize: 14, fontWeight: fontWeights.semibold },
  buttonPending: { opacity: 0.55 },
  detailList: { backgroundColor: "#ffffff", borderColor: "rgba(31, 53, 87, 0.1)", borderRadius: 8, borderWidth: 1, marginTop: 24, paddingHorizontal: 16 },
  detailRow: { borderBottomColor: "rgba(31, 53, 87, 0.08)", borderBottomWidth: 1, gap: 4, paddingVertical: 14 },
  detailLabel: { color: "#7b8798", fontFamily: fonts.body, fontSize: 11, fontWeight: fontWeights.semibold, textTransform: "uppercase" },
  detailValue: { color: colors.primary, fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  dangerSection: { borderTopColor: "rgba(210, 71, 71, 0.22)", borderTopWidth: 1, gap: 8, marginTop: 28, paddingTop: 22 },
  dangerTitle: { color: "#d24747", fontFamily: fonts.heading, fontSize: 17, fontWeight: fontWeights.semibold },
  dangerText: { color: "#536173", fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
  deleteButton: { alignItems: "center", backgroundColor: "#ffffff", borderColor: "#d24747", borderRadius: 8, borderWidth: 1, justifyContent: "center", marginTop: 6, minHeight: 48 },
  deleteButtonText: { color: "#d24747", fontFamily: fonts.body, fontSize: 14, fontWeight: fontWeights.semibold },
  centeredState: { alignItems: "center", flex: 1, justifyContent: "center", padding: 24 },
  stateTitle: { color: colors.primary, fontFamily: fonts.heading, fontSize: 22, fontWeight: fontWeights.semibold, textAlign: "center" },
  stateText: { color: "#536173", fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: 8, textAlign: "center" },
  returnButton: { alignItems: "center", backgroundColor: colors.secondary, borderRadius: 8, justifyContent: "center", marginTop: 20, minHeight: 46, paddingHorizontal: 18 },
  returnButtonText: { color: "#ffffff", fontFamily: fonts.body, fontSize: 14, fontWeight: fontWeights.semibold },
});
