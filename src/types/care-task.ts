import type { ProviderType } from "./provider";

export type CareTaskStatus = "pending" | "completed";
export type CareTaskOrigin = "manual" | "mydocday";
export type CareTaskType =
  | "manual"
  | "schedule_provider"
  | "schedule_recurring_care";

export type CareTask = {
  id: number;
  userId: number;
  providerId: number | null;
  careMemberId: number | null;
  careMember: {
    id: number;
    firstName: string;
    lastName: string | null;
    relationship: string;
  } | null;
  providerName: string | null;
  providerType: ProviderType | null;
  title: string;
  notes: string | null;
  dueDate: string;
  dueTime: string | null;
  status: CareTaskStatus;
  origin: CareTaskOrigin;
  taskType: CareTaskType;
  expectedCareDate: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type GetCareTasksResponse = {
  message: string;
  tasks: CareTask[];
};

export type CreateCareTaskInput = {
  careMemberId?: number;
  providerId?: number;
  title: string;
  notes?: string;
  dueDate: string;
  dueTime?: string;
};

export type CreateCareTaskResponse = {
  message: string;
  task: CareTask;
};

export type UpdateCareTaskInput = CreateCareTaskInput & {
  taskId: number;
  status: CareTaskStatus;
};

export type UpdateCareTaskResponse = CreateCareTaskResponse;
