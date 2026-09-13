import { getTaskSortValue } from "@/components/reminders/reminder-display";
import type { CareTask, CareTaskStatus } from "@/types/care-task";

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
  status: CareTaskStatus = "pending",
): CareTaskDisplayItem[] {
  if (!groupFamilyActions) {
    return tasks
      .filter((task) => task.status === status)
      .sort(status === "completed" ? sortCompletedTasks : sortTasks)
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
      if (task.status === status) standaloneTasks.push(task);
      continue;
    }

    const existingTasks = groupedTasks.get(groupKey) ?? [];
    existingTasks.push(task);
    groupedTasks.set(groupKey, existingTasks);
  }

  const sortedStandaloneTasks = standaloneTasks.sort(
    status === "completed" ? sortCompletedTasks : sortTasks,
  );
  const items: CareTaskDisplayItem[] = sortedStandaloneTasks.map((task) => ({
    key: `task-${task.id}`,
    kind: "single",
    primaryTask: task,
    tasks: [task],
  }));

  for (const [groupKey, matchingTasks] of groupedTasks) {
    const sortedTasks = [...matchingTasks].sort(sortTasks);
    const matchingStatusTasks = sortedTasks
      .filter((task) => task.status === status)
      .sort(status === "completed" ? sortCompletedTasks : sortTasks);

    if (matchingStatusTasks.length === 0) continue;

    const groupedDisplayTasks =
      status === "pending" ? sortedTasks : matchingStatusTasks;
    const personCount = new Set(groupedDisplayTasks.map(getPersonKey)).size;

    if (personCount < 2) {
      for (const task of matchingStatusTasks) {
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
      primaryTask: matchingStatusTasks[0],
      tasks: groupedDisplayTasks,
    });
  }

  return items.sort((first, second) => {
    if (status === "completed") {
      return sortCompletedTasks(first.primaryTask, second.primaryTask);
    }

    return getTaskSortValue(first.primaryTask).localeCompare(
      getTaskSortValue(second.primaryTask),
    );
  });
}

function sortCompletedTasks(first: CareTask, second: CareTask) {
  return (second.completedAt ?? second.updatedAt).localeCompare(
    first.completedAt ?? first.updatedAt,
  );
}

export function getCareTaskAssigneeName(
  task: CareTask,
  accountOwnerName?: string,
) {
  return task.careMember?.firstName || accountOwnerName || "Account owner";
}
