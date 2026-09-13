import * as SecureStore from "expo-secure-store";

function storageKey(userId: number) {
  return `mydocday.medication-order.${userId}`;
}

export async function getMedicationOrder(userId: number): Promise<number[]> {
  const storedValue = await SecureStore.getItemAsync(storageKey(userId));

  if (!storedValue) return [];

  try {
    return normalizeStoredIds(JSON.parse(storedValue));
  } catch {
    return [];
  }
}

export async function saveMedicationOrder(
  userId: number,
  medicationIds: number[],
) {
  await SecureStore.setItemAsync(
    storageKey(userId),
    JSON.stringify(normalizeStoredIds(medicationIds)),
  );
}

export function deleteMedicationOrder(userId: number) {
  return SecureStore.deleteItemAsync(storageKey(userId));
}

// Keeps new medications visible and discards IDs that no longer exist.
export function normalizeMedicationOrder(
  storedIds: unknown,
  availableIds: number[],
) {
  const normalizedAvailableIds = normalizeStoredIds(availableIds);
  const availableIdSet = new Set(normalizedAvailableIds);
  const validStoredIds = normalizeStoredIds(storedIds).filter((id) =>
    availableIdSet.has(id),
  );

  return [
    ...validStoredIds,
    ...normalizedAvailableIds.filter((id) => !validStoredIds.includes(id)),
  ];
}

function normalizeStoredIds(value: unknown): number[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter(
      (id): id is number =>
        typeof id === "number" && Number.isInteger(id) && id > 0,
    )
    .filter((id, index, ids) => ids.indexOf(id) === index);
}
