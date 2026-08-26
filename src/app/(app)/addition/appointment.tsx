import { AddFlowScreen } from "@/components/addition/add-flow-screen";
import AddAppointmentForm from "@/components/appointments/add-appointment-form";
import { router } from "expo-router";

export default function AddAppointmentScreen() {
  return (
    <AddFlowScreen
      description="Add the visit details MyDocDay will use to keep your schedule organized."
      eyebrow="Appointments"
      title="Add Appointment"
    >
      <AddAppointmentForm
        onCreateSuccess={() => router.navigate("/appointments")}
      />
    </AddFlowScreen>
  );
}
