import { HapticButton } from "@/components/common/HapticButton";
import {
  formatTaskTime,
  getDuePresentation,
} from "@/components/reminders/reminder-display";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type { CareTask } from "@/types/care-task";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

type FamilyCareTaskCardProps = {
  accountOwnerName?: string;
  completingTaskId?: number;
  onComplete: (task: CareTask) => void;
  onOpenTask: (task: CareTask) => void;
  tasks: CareTask[];
};

export function FamilyCareTaskCard({
  accountOwnerName,
  completingTaskId,
  onComplete,
  onOpenTask,
  tasks,
}: FamilyCareTaskCardProps) {
  const primaryTask = tasks.find((task) => task.status === "pending") ?? tasks[0];
  const due = getDuePresentation(primaryTask.dueDate);
  const completedCount = tasks.filter(
    (task) => task.status === "completed",
  ).length;
  const [year, month, day] = primaryTask.dueDate
    .slice(0, 10)
    .split("-")
    .map(Number);
  const date = new Date(year, month - 1, day);

  return (
    <View
      accessibilityLabel={`${primaryTask.title} for ${tasks.length} people, ${completedCount} complete`}
      style={[
        styles.card,
        due.tone === "safe" ? styles.cardSafe : null,
        due.tone === "warning" ? styles.cardWarning : null,
        due.tone === "urgent" ? styles.cardUrgent : null,
      ]}
    >
      <View style={styles.summaryRow}>
        <View style={styles.dateBlock}>
          <Text style={styles.dateMonth}>
            {date.toLocaleDateString("en-US", { month: "short" })}
          </Text>
          <Text style={styles.dateDay}>{day}</Text>
          <Text style={styles.dateYear}>{year}</Text>
        </View>

        <View style={styles.summaryContent}>
          <Text numberOfLines={2} style={styles.title}>
            {primaryTask.title}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.familyBadge}>
              <Image
                contentFit="contain"
                source={require("../../assets/people-roof-solid-full.svg")}
                style={styles.familyIcon}
              />
              <Text style={styles.familyText}>{tasks.length} people</Text>
            </View>
            <View
              style={[
                styles.dueBadge,
                due.tone === "safe" ? styles.dueBadgeSafe : null,
                due.tone === "warning" ? styles.dueBadgeWarning : null,
                due.tone === "urgent" ? styles.dueBadgeUrgent : null,
              ]}
            >
              <Text
                style={[
                  styles.dueText,
                  due.tone === "safe" ? styles.dueTextSafe : null,
                  due.tone === "warning" ? styles.dueTextWarning : null,
                  due.tone === "urgent" ? styles.dueTextUrgent : null,
                ]}
              >
                {due.label}
              </Text>
            </View>
          </View>
          {primaryTask.providerName ? (
            <Text numberOfLines={1} style={styles.sharedMeta}>
              {primaryTask.providerName}
              {formatTaskTime(primaryTask.dueTime)
                ? ` · ${formatTaskTime(primaryTask.dueTime)}`
                : ""}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.progressHeader}>
        <Text style={styles.progressTitle}>Family progress</Text>
        <Text style={styles.progressCount}>
          {completedCount} of {tasks.length} complete
        </Text>
      </View>

      <View style={styles.memberList}>
        {tasks.map((task) => {
          const name =
            task.careMember?.firstName || accountOwnerName || "Account owner";
          const isCompleted = task.status === "completed";
          const isCompleting = completingTaskId === task.id;

          return (
            <HapticButton
              accessibilityLabel={`Open ${name}'s ${task.title} action`}
              accessibilityRole="button"
              key={task.id}
              onPress={() => onOpenTask(task)}
              style={({ pressed }) => [
                styles.memberRow,
                pressed ? styles.memberRowPressed : null,
              ]}
            >
              <HapticButton
                accessibilityLabel={
                  isCompleted
                    ? `${name}'s action is complete`
                    : `Mark ${name}'s action complete`
                }
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isCompleted }}
                disabled={isCompleted || isCompleting}
                onPress={(event) => {
                  event.stopPropagation();
                  onComplete(task);
                }}
                style={[
                  styles.completionButton,
                  isCompleted ? styles.completionButtonComplete : null,
                  isCompleting ? styles.completionButtonPending : null,
                ]}
              >
                {isCompleted || isCompleting ? (
                  <View style={styles.completionDot} />
                ) : null}
              </HapticButton>
              <Text
                numberOfLines={1}
                style={[
                  styles.memberName,
                  isCompleted ? styles.memberNameComplete : null,
                ]}
              >
                {name}
              </Text>
              <Text
                style={[
                  styles.memberStatus,
                  isCompleted ? styles.memberStatusComplete : null,
                ]}
              >
                {isCompleted ? "Complete" : "Needs action"}
              </Text>
              <Image
                contentFit="contain"
                source={require("../../assets/caret-right-solid-full.svg")}
                style={styles.caret}
              />
            </HapticButton>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.12)",
    borderLeftColor: colors.secondary,
    borderLeftWidth: 3,
    borderRadius: 8,
    borderWidth: 1,
    overflow: "hidden",
  },
  cardUrgent: { borderLeftColor: "#c94b4b" },
  cardSafe: { borderLeftColor: "#2f7d57" },
  cardWarning: { borderLeftColor: "#c48b17" },
  summaryRow: { flexDirection: "row", gap: 12, padding: 15 },
  dateBlock: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#f4f7fa",
    borderColor: "rgba(31, 53, 87, 0.1)",
    borderRadius: 7,
    borderWidth: 1,
    height: 62,
    justifyContent: "center",
    width: 48,
  },
  dateMonth: {
    color: colors.secondary,
    fontFamily: fonts.body,
    fontSize: 9,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  dateDay: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 19,
    fontWeight: fontWeights.bold,
    lineHeight: 22,
  },
  dateYear: {
    color: "#7b8798",
    fontFamily: fonts.body,
    fontSize: 8,
    fontWeight: fontWeights.medium,
  },
  summaryContent: { flex: 1, minWidth: 0 },
  title: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 15,
    fontWeight: fontWeights.semibold,
    lineHeight: 21,
  },
  metaRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  familyBadge: {
    alignItems: "center",
    backgroundColor: "rgba(28, 184, 178, 0.1)",
    borderRadius: 5,
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  familyIcon: { height: 10, tintColor: "#39716f", width: 11 },
  familyText: {
    color: "#39716f",
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.bold,
  },
  dueBadge: { borderRadius: 5, paddingHorizontal: 8, paddingVertical: 5 },
  dueBadgeSafe: { backgroundColor: "rgba(47, 125, 87, 0.13)" },
  dueBadgeWarning: { backgroundColor: "rgba(196, 139, 23, 0.14)" },
  dueBadgeUrgent: { backgroundColor: "rgba(201, 75, 75, 0.12)" },
  dueText: {
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.bold,
  },
  dueTextSafe: { color: "#2f7d57" },
  dueTextWarning: { color: "#9a6a0d" },
  dueTextUrgent: { color: "#b53e3e" },
  sharedMeta: {
    color: "#7b8798",
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.medium,
    marginTop: 8,
  },
  progressHeader: {
    alignItems: "center",
    backgroundColor: "rgba(31, 53, 87, 0.035)",
    borderBottomColor: "rgba(31, 53, 87, 0.08)",
    borderTopColor: "rgba(31, 53, 87, 0.08)",
    borderBottomWidth: 1,
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    paddingVertical: 9,
  },
  progressTitle: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
  },
  progressCount: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.medium,
  },
  memberList: { paddingHorizontal: 15 },
  memberRow: {
    alignItems: "center",
    borderBottomColor: "rgba(31, 53, 87, 0.08)",
    borderBottomWidth: 1,
    flexDirection: "row",
    minHeight: 52,
  },
  memberRowPressed: { opacity: 0.76 },
  completionButton: {
    alignItems: "center",
    borderColor: "#9ba8b9",
    borderRadius: 10,
    borderWidth: 2,
    height: 20,
    justifyContent: "center",
    marginRight: 10,
    width: 20,
  },
  completionButtonComplete: { borderColor: "#2f7d57" },
  completionButtonPending: { opacity: 0.5 },
  completionDot: {
    backgroundColor: "#2f7d57",
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  memberName: {
    color: colors.primary,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
  memberNameComplete: { color: "#758195" },
  memberStatus: {
    color: "#9a6a0d",
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.semibold,
  },
  memberStatusComplete: { color: "#2f7d57" },
  caret: { height: 9, marginLeft: 8, tintColor: "#8a96a8", width: 9 },
});
