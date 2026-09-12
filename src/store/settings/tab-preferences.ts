import * as SecureStore from "expo-secure-store";

export const customizableTabIds = [
  "appointments",
  "medications",
  "reminders",
  "providers",
] as const;

export type CustomizableTabId = (typeof customizableTabIds)[number];

export const selectedTabCount = 3;

// Home is fixed, so these three choices produce four navigation items plus Add.
export const defaultSelectedTabs: CustomizableTabId[] = [
  "appointments",
  "medications",
  "reminders",
];

function storageKey(userId: number) {
  return `mydocday.tab-preferences.${userId}`;
}

export async function getSelectedTabs(
  userId: number,
): Promise<CustomizableTabId[]> {
  const storedValue = await SecureStore.getItemAsync(storageKey(userId));

  if (!storedValue) return [...defaultSelectedTabs];

  try {
    return normalizeSelectedTabs(JSON.parse(storedValue));
  } catch {
    return [...defaultSelectedTabs];
  }
}

export async function saveSelectedTabs(
  userId: number,
  tabs: CustomizableTabId[],
): Promise<void> {
  await SecureStore.setItemAsync(
    storageKey(userId),
    JSON.stringify(normalizeSelectedTabs(tabs)),
  );
}

export function deleteSelectedTabs(userId: number) {
  return SecureStore.deleteItemAsync(storageKey(userId));
}

// Rejects duplicates and fills removed or unknown destinations with safe defaults.
export function normalizeSelectedTabs(value: unknown): CustomizableTabId[] {
  const validIds = new Set<CustomizableTabId>(customizableTabIds);
  const storedIds = Array.isArray(value)
    ? value.filter(
        (id): id is CustomizableTabId =>
          typeof id === "string" && validIds.has(id as CustomizableTabId),
      )
    : [];
  const uniqueStoredIds = storedIds.filter(
    (id, index) => storedIds.indexOf(id) === index,
  );
  const fallbackIds = customizableTabIds.filter(
    (id) => !uniqueStoredIds.includes(id),
  );

  return [...uniqueStoredIds, ...fallbackIds].slice(0, selectedTabCount);
}
