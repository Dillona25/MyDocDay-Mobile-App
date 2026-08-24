import { BackButton } from "@/components/common/BackButton";
import AddCareTaskForm from "@/components/reminders/add-care-task-form";
import { useCareTasks } from "@/hooks/useCareTasks";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function EditTaskScreen() {
  const { taskId } = useLocalSearchParams<{ taskId?: string }>();
  const { error, isLoading, tasks } = useCareTasks();
  const numericTaskId = Number(taskId);
  const task = tasks.find((careTask) => careTask.id === numericTaskId);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <BackButton
          href={{
            pathname: "/reminders/[taskId]",
            params: { taskId: numericTaskId },
          }}
          navigationMode="dismiss"
        />

        <View style={styles.header}>
          <Text style={styles.eyebrow}>Health Reminders</Text>
          <Text style={styles.title}>Edit Health Reminder</Text>
          <Text style={styles.description}>
            Update when this reminder is due or adjust its care details.
          </Text>
        </View>

        {isLoading ? (
          <View style={styles.statusContainer}>
            <ActivityIndicator color={colors.secondary} />
            <Text style={styles.statusText}>Loading health reminder...</Text>
          </View>
        ) : null}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {!isLoading && !error && !task ? (
          <View style={styles.statusContainer}>
            <Text style={styles.notFoundTitle}>Reminder not found</Text>
            <Text style={styles.statusText}>
              This health reminder may no longer be available.
            </Text>
          </View>
        ) : null}

        {task ? (
          <View style={styles.formContainer}>
            <AddCareTaskForm task={task} />
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: "#f4f7fa",
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  header: {
    gap: 8,
    marginTop: 8,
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
  formContainer: {
    flex: 1,
    paddingTop: 24,
  },
  statusContainer: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 48,
  },
  statusText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  notFoundTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 18,
    fontWeight: fontWeights.semibold,
  },
  errorText: {
    color: "#d24747",
    fontFamily: fonts.body,
    fontSize: 14,
    marginTop: 24,
  },
});
