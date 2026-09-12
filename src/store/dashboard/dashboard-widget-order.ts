import * as SecureStore from "expo-secure-store";

export const dashboardWidgetIds = [
  "reminders",
  "medications",
  "appointments",
  "care-team",
  "family",
] as const;

export type DashboardWidgetId = (typeof dashboardWidgetIds)[number];

export const defaultDashboardWidgetOrder: DashboardWidgetId[] = [
  ...dashboardWidgetIds,
];

function storageKey(userId: number) {
  return `mydocday.dashboard-widget-order.${userId}`;
}

export async function getDashboardWidgetOrder(
  userId: number,
): Promise<DashboardWidgetId[]> {
  const storedValue = await SecureStore.getItemAsync(storageKey(userId));

  if (!storedValue) return [...defaultDashboardWidgetOrder];

  try {
    return normalizeDashboardWidgetOrder(JSON.parse(storedValue));
  } catch {
    return [...defaultDashboardWidgetOrder];
  }
}

export async function saveDashboardWidgetOrder(
  userId: number,
  order: DashboardWidgetId[],
): Promise<void> {
  await SecureStore.setItemAsync(
    storageKey(userId),
    JSON.stringify(normalizeDashboardWidgetOrder(order)),
  );
}

export function deleteDashboardWidgetOrder(userId: number) {
  return SecureStore.deleteItemAsync(storageKey(userId));
}

// Keeps saved preferences forward-compatible when widgets are added or removed.
export function normalizeDashboardWidgetOrder(
  value: unknown,
): DashboardWidgetId[] {
  const validIds = new Set<DashboardWidgetId>(dashboardWidgetIds);
  const storedIds = Array.isArray(value)
    ? value.filter(
        (id): id is DashboardWidgetId =>
          typeof id === "string" && validIds.has(id as DashboardWidgetId),
      )
    : [];
  const uniqueStoredIds = storedIds.filter(
    (id, index) => storedIds.indexOf(id) === index,
  );

  return [
    ...uniqueStoredIds,
    ...defaultDashboardWidgetOrder.filter(
      (id) => !uniqueStoredIds.includes(id),
    ),
  ];
}
