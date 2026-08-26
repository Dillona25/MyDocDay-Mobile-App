import * as SecureStore from "expo-secure-store";

function storageKey(userId: number) {
  return `mydocday.app-lock-pin.${userId}`;
}

const secureStoreOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export function getAppLockPin(userId: number) {
  return SecureStore.getItemAsync(storageKey(userId), secureStoreOptions);
}

export function saveAppLockPin(userId: number, pin: string) {
  return SecureStore.setItemAsync(storageKey(userId), pin, secureStoreOptions);
}

export function deleteAppLockPin(userId: number) {
  return SecureStore.deleteItemAsync(storageKey(userId), secureStoreOptions);
}
