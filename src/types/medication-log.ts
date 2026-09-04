export type MedicationLogEntryType =
  | "observation"
  | "note"
  | "provider_question";

export type MedicationLogEntry = {
  id: string;
  medicationId: number;
  careTaskId: number | null;
  entryType: MedicationLogEntryType;
  description: string;
  occurredAt: string;
  createdAt: string;
  updatedAt: string;
};

export type MedicationLogEntryInput = Pick<
  MedicationLogEntry,
  "medicationId" | "entryType" | "description" | "occurredAt"
> & {
  careTaskId?: number;
};

export type MedicationLogFormSubmission = {
  createHealthAction: boolean;
  healthActionDueDate?: string;
  logEntry: MedicationLogEntryInput;
};
