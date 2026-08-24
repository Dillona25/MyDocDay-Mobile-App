import { useMedicationPreview } from "@/store/medications/MedicationPreviewContext";

// Keeps medication screens independent from the temporary preview store so an
// API-backed implementation can replace it without changing their UI contract.
export function useMedicationUiPreview() {
  return useMedicationPreview();
}
