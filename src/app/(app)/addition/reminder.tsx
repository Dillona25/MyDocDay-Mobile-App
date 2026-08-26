import { AddFlowScreen } from "@/components/addition/add-flow-screen";
import AddCareTaskForm from "@/components/reminders/add-care-task-form";
import { router } from "expo-router";

export default function AddReminderScreen() {
  return (
    <AddFlowScreen
      description="Create an action item for something you or a family member needs to do."
      eyebrow="Health reminders"
      title="Add Health Reminder"
    >
      <AddCareTaskForm onCreateSuccess={() => router.navigate("/reminders")} />
    </AddFlowScreen>
  );
}
