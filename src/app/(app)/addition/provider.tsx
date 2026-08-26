import { AddFlowScreen } from "@/components/addition/add-flow-screen";
import AddProviderForm from "@/components/providers/add-provider-form";
import { router } from "expo-router";

export default function AddProviderScreen() {
  return (
    <AddFlowScreen
      description="Save a doctor or clinic and connect them to the people they care for."
      eyebrow="Care team"
      title="Add Provider"
    >
      <AddProviderForm onCreateSuccess={() => router.navigate("/providers")} />
    </AddFlowScreen>
  );
}
