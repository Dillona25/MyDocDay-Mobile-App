import { getTaskSortValue } from "@/components/reminders/reminder-display";
import type { CareTask } from "@/types/care-task";

export type SingleCareTaskItem = {
  key: string;
  kind: "single";
  primaryTask: CareTask;
  tasks: [CareTask];
};

export type FamilyCareTaskItem = {
  key: string;
  kind: "family";
  primaryTask: CareTask;
  tasks: CareTask[];
};

export type CareTaskDisplayItem = SingleCareTaskItem | FamilyCareTaskItem;

function getPersonKey(task: CareTask) {
  return task.careMemberId === null
    ? "account-owner"
    : `care-member-${task.careMemberId}`;
}

function getGeneratedGroupKey(task: CareTask) {
  if (
    task.origin !== "mydocday" ||
    task.taskType === "manual" ||
    !task.expectedCareDate
  ) {
    return null;
  }

  return [
    task.taskType,
    task.providerId ?? task.providerName ?? "no-provider",
    task.expectedCareDate,
    task.dueDate,
    task.dueTime ?? "no-time",
    task.title.trim().toLocaleLowerCase(),
  ].join("::");
}

function sortTasks(first: CareTask, second: CareTask) {
  if (first.status !== second.status) {
    return first.status === "pending" ? -1 : 1;
  }

  return getTaskSortValue(first).localeCompare(getTaskSortValue(second));
}

/**
 * Consolidates matching MyDocDay-generated actions in the Everyone view while
 * preserving each person's task for completion, filtering, and history.
 */
export function getCareTaskDisplayItems(
  tasks: CareTask[],
  groupFamilyActions: boolean,
): CareTaskDisplayItem[] {
  if (!groupFamilyActions) {
    return tasks
      .filter((task) => task.status === "pending")
      .sort(sortTasks)
      .map((task) => ({
        key: `task-${task.id}`,
        kind: "single" as const,
        primaryTask: task,
        tasks: [task] as [CareTask],
      }));
  }

  const groupedTasks = new Map<string, CareTask[]>();
  const standaloneTasks: CareTask[] = [];

  for (const task of tasks) {
    const groupKey = getGeneratedGroupKey(task);

    if (!groupKey) {
      if (task.status === "pending") standaloneTasks.push(task);
      continue;
    }

    const existingTasks = groupedTasks.get(groupKey) ?? [];
    existingTasks.push(task);
    groupedTasks.set(groupKey, existingTasks);
  }

  const items: CareTaskDisplayItem[] = standaloneTasks.map((task) => ({
    key: `task-${task.id}`,
    kind: "single",
    primaryTask: task,
    tasks: [task],
  }));

  for (const [groupKey, matchingTasks] of groupedTasks) {
    const sortedTasks = [...matchingTasks].sort(sortTasks);
    const pendingTasks = sortedTasks.filter((task) => task.status === "pending");

    if (pendingTasks.length === 0) continue;

    const personCount = new Set(sortedTasks.map(getPersonKey)).size;

    if (personCount < 2) {
      for (const task of pendingTasks) {
        items.push({
          key: `task-${task.id}`,
          kind: "single",
          primaryTask: task,
          tasks: [task],
        });
      }
      continue;
    }

    items.push({
      key: `family-${groupKey}`,
      kind: "family",
      primaryTask: pendingTasks[0],
      tasks: sortedTasks,
    });
  }

  return items.sort((first, second) =>
    getTaskSortValue(first.primaryTask).localeCompare(
      getTaskSortValue(second.primaryTask),
    ),
  );
}

export function getCareTaskAssigneeName(
  task: CareTask,
  accountOwnerName?: string,
) {
  return task.careMember?.firstName || accountOwnerName || "Account owner";
}
