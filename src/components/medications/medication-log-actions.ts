import type { CreateCareTaskInput } from "@/types/care-task";
import type { MedicationLogFormSubmission } from "@/types/medication-log";
import type { MedicationUiModel } from "@/types/medication";

export function buildMedicationLogCareTask(
  medication: MedicationUiModel,
  submission: MedicationLogFormSubmission,
): CreateCareTaskInput {
  const question = submission.logEntry.description.trim();
  const sourceNote = `Created from the medication log for ${medication.name}.`;

  if (!submission.healthActionDueDate) {
    throw new Error("Choose a due date for the Health Action.");
  }

  return {
    ...(medication.careMemberId
      ? { careMemberId: medication.careMemberId }
      : {}),
    ...(medication.providerId ? { providerId: medication.providerId } : {}),
    title: question.slice(0, 150),
    notes:
      question.length > 150
        ? `${sourceNote}\n\nFull question: ${question}`
        : sourceNote,
    dueDate: submission.healthActionDueDate,
  };
}
