import { AddFlowScreen } from "@/components/addition/add-flow-screen";
import { AddMedicationForm } from "@/components/medications/add-medication-form";

export default function AddMedicationScreen() {
  return (
    <AddFlowScreen
      description="Record a medication and choose the cadence MyDocDay will use for reminders."
      eyebrow="Medications"
      title="Add Medication"
    >
      <AddMedicationForm />
    </AddFlowScreen>
  );
}
