import { HapticButton } from "@/components/common/HapticButton";
import { CareScopeNotice } from "@/components/family/care-scope-notice";
import { CareTaskCard } from "@/components/reminders/care-task-card";
import {
  getCareTaskDisplayItems,
  type CareTaskDisplayItem,
} from "@/components/reminders/care-task-grouping";
import { FamilyCareTaskCard } from "@/components/reminders/family-care-task-card";
import {
  formatTaskTime,
  getDaysUntilDue,
  getDuePresentation,
} from "@/components/reminders/reminder-display";
import { useCareTasks } from "@/hooks/useCareTasks";
import { useUpdateCareTask } from "@/hooks/useUpdateCareTask";
import { useAuth } from "@/store/auth/AuthContext";
import { useCareScope } from "@/store/care-scope/CareScopeContext";
import { useToast } from "@/store/ToastContext";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type { CareTask } from "@/types/care-task";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

type TaskView = "open" | "completed";
const dueSoonDays = 30;
type TaskGroup = {
  key: string;
  title: string;
  description?: string;
  items: CareTaskDisplayItem[];
};

function getCompletedLabel(completedAt: string | null) {
  if (!completedAt) {
    return "Completed";
  }

  return `Completed ${new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(completedAt))}`;
}

function groupLaterTasksByMonth(items: CareTaskDisplayItem[]) {
  const months = new Map<string, CareTaskDisplayItem[]>();

  for (const item of items) {
    const dueDate = item.primaryTask.dueDate;
    if (getDaysUntilDue(dueDate) <= dueSoonDays) continue;

    const monthKey = dueDate.slice(0, 7);
    const monthItems = months.get(monthKey) ?? [];
    monthItems.push(item);
    months.set(monthKey, monthItems);
  }

  return [...months.entries()]
    .sort(([firstMonth], [secondMonth]) => firstMonth.localeCompare(secondMonth))
    .map(([monthKey, monthItems]) => {
      const [year, month] = monthKey.split("-").map(Number);

      return {
        key: monthKey,
        title: new Date(year, month - 1, 1).toLocaleDateString(undefined, {
          month: "long",
          year: "numeric",
        }),
        items: monthItems,
      };
    });
}

export default function RemindersScreen() {
  const { token, user } = useAuth();
  const { showToast } = useToast();
  const { matchesCareMember, scope } = useCareScope();
  const { error, isLoading, tasks } = useCareTasks();
  const updateTaskMutation = useUpdateCareTask();
  const [taskView, setTaskView] = useState<TaskView>("open");
  const scopedTasks = tasks.filter((task) =>
    matchesCareMember(task.careMemberId),
  );
  const openTaskItems = getCareTaskDisplayItems(
    scopedTasks,
    scope.type === "all",
  );
  const completedTaskItems = getCareTaskDisplayItems(
    scopedTasks,
    scope.type === "all",
    "completed",
  );
  const taskItems =
    taskView === "open" ? openTaskItems : completedTaskItems;
  const taskGroups: TaskGroup[] =
    taskView === "completed"
      ? [
          {
            key: "completed",
            title: "Completed Tasks",
            description: "Most recently completed first",
            items: completedTaskItems,
          },
        ]
      : [
          {
            key: "due-soon",
            title: "Due Soon",
            description: "Due within 30 days",
            items: openTaskItems.filter(
              (item) => getDaysUntilDue(item.primaryTask.dueDate) <= dueSoonDays,
            ),
          },
          ...groupLaterTasksByMonth(openTaskItems),
        ];

  async function completeReminder(task: CareTask) {
    if (!token) {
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
          status: "completed",
        },
        token,
      ]);

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast("Health reminder completed", "success");
    } catch (requestError) {
      console.log(requestError);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast("Unable to complete health reminder", "error");
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Health Reminders</Text>
          <Text style={styles.title}>Stay Ahead of Your Care</Text>
          <Text style={styles.description}>
            Keep every upcoming health reminder visible in one place.
          </Text>
        </View>

        <CareScopeNotice />

        <View accessibilityRole="tablist" style={styles.filterRow}>
          {(["open", "completed"] as const).map((view) => {
            const isActive = taskView === view;

            return (
              <HapticButton
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                key={view}
                onPress={() => setTaskView(view)}
                style={[
                  styles.filterButton,
                  isActive ? styles.filterButtonActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    isActive ? styles.filterTextActive : null,
                  ]}
                >
                  {view === "open" ? "Open" : "Completed"}
                </Text>
              </HapticButton>
            );
          })}
        </View>

        <View style={styles.taskSection}>
          <View style={styles.taskList}>
            {isLoading ? (
              <View style={styles.statusContainer}>
                <ActivityIndicator color={colors.secondary} />
                <Text style={styles.statusText}>Loading health reminders...</Text>
              </View>
            ) : null}

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            {!isLoading && !error && taskItems.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>
                  {taskView === "open"
                    ? "No open health reminders"
                    : "No completed health reminders"}
                </Text>
                <Text style={styles.emptyText}>
                  {taskView === "open"
                    ? "Use the + button to add a health reminder. It will appear here."
                    : "Health reminders you complete will appear here for future reference."}
                </Text>
              </View>
            ) : null}

            {!isLoading && !error
              ? taskGroups.map((group) =>
                  group.items.length > 0 ? (
                    <View key={group.key} style={styles.timelineGroup}>
                      <View style={styles.timelineHeader}>
                        <View style={styles.timelineHeadingGroup}>
                          <Text style={styles.timelineTitle}>{group.title}</Text>
                          {group.description ? (
                            <Text style={styles.timelineDescription}>
                              {group.description}
                            </Text>
                          ) : null}
                        </View>
                      </View>

                      <View style={styles.groupTaskList}>
                        {group.items.map((item: CareTaskDisplayItem) => {
                          const task = item.primaryTask;
                          const due = getDuePresentation(task.dueDate);

                          if (item.kind === "family") {
                            return (
                              <FamilyCareTaskCard
                                accountOwnerName={user?.firstName}
                                completionLabel={
                                  taskView === "completed"
                                    ? getCompletedLabel(task.completedAt)
                                    : undefined
                                }
                                completingTaskId={
                                  updateTaskMutation.isPending
                                    ? updateTaskMutation.variables?.[0].taskId
                                    : undefined
                                }
                                key={item.key}
                                onComplete={completeReminder}
                                onOpenTask={(memberTask) =>
                                  router.push({
                                    pathname: "/reminders/[taskId]",
                                    params: { taskId: memberTask.id },
                                  })
                                }
                                tasks={item.tasks}
                              />
                            );
                          }

                          return (
                            <CareTaskCard
                              dueDate={task.dueDate}
                              dueLabel={
                                taskView === "completed"
                                  ? getCompletedLabel(task.completedAt)
                                  : due.label
                              }
                              dueTone={
                                taskView === "completed" ? "safe" : due.tone
                              }
                              isCompleted={taskView === "completed"}
                              isCompleting={
                                updateTaskMutation.isPending &&
                                updateTaskMutation.variables?.[0].taskId ===
                                  task.id
                              }
                              key={item.key}
                              notes={task.notes ?? undefined}
                              onComplete={
                                taskView === "open"
                                  ? () => completeReminder(task)
                                  : undefined
                              }
                              onPress={() =>
                                router.push({
                                  pathname: "/reminders/[taskId]",
                                  params: { taskId: task.id },
                                })
                              }
                              timeLabel={
                                taskView === "open"
                                  ? formatTaskTime(task.dueTime)
                                  : undefined
                              }
                              title={task.title}
                            />
                          );
                        })}
                      </View>
                    </View>
                  ) : null,
                )
              : null}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: "#f4f7fa",
    flex: 1,
  },
  content: {
    gap: 22,
    padding: 24,
    paddingBottom: 36,
  },
  header: {
    gap: 8,
  },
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
    fontSize: 15,
    lineHeight: 22,
  },
  taskSection: {
    gap: 14,
  },
  filterRow: {
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.1)",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    padding: 5,
  },
  filterButton: {
    alignItems: "center",
    borderRadius: 6,
    flex: 1,
    justifyContent: "center",
    minHeight: 42,
    paddingHorizontal: 8,
  },
  filterButtonActive: {
    backgroundColor: colors.secondary,
  },
  filterText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.semibold,
  },
  filterTextActive: {
    color: "#ffffff",
  },
  taskList: {
    gap: 22,
  },
  timelineGroup: {
    gap: 12,
  },
  timelineHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  timelineHeadingGroup: {
    flex: 1,
    minWidth: 0,
  },
  timelineTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 16,
    fontWeight: fontWeights.semibold,
  },
  timelineDescription: {
    color: "#7b8798",
    fontFamily: fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  groupTaskList: {
    gap: 10,
  },
  statusContainer: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 36,
  },
  statusText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 14,
  },
  errorText: {
    color: "#d24747",
    fontFamily: fonts.body,
    fontSize: 14,
  },
  emptyState: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.1)",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  emptyTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 17,
    fontWeight: fontWeights.semibold,
  },
  emptyText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
    textAlign: "center",
  },
});
