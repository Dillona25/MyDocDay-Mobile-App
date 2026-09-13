import * as SecureStore from "expo-secure-store";

export type NotificationMessagePrivacy = "general" | "detailed";

export type LocalNotificationPreferences = {
  notificationsEnabled: boolean;
  messagePrivacy: NotificationMessagePrivacy;
};

const defaultPreferences: LocalNotificationPreferences = {
  notificationsEnabled: false,
  messagePrivacy: "general",
};

function enabledStorageKey(userId: number) {
  return `mydocday.notifications-enabled.${userId}`;
}

function privacyStorageKey(userId: number) {
  return `mydocday.notification-message-privacy.${userId}`;
}

export async function getLocalNotificationPreferences(
  userId: number,
): Promise<LocalNotificationPreferences> {
  const [storedEnabled, storedPrivacy] = await Promise.all([
    SecureStore.getItemAsync(enabledStorageKey(userId)),
    SecureStore.getItemAsync(privacyStorageKey(userId)),
  ]);

  return {
    notificationsEnabled:
      storedEnabled === "true"
        ? true
        : storedEnabled === "false"
          ? false
          : defaultPreferences.notificationsEnabled,
    messagePrivacy:
      storedPrivacy === "detailed" || storedPrivacy === "general"
        ? storedPrivacy
        : defaultPreferences.messagePrivacy,
  };
}

export function saveNotificationsEnabled(userId: number, enabled: boolean) {
  return SecureStore.setItemAsync(
    enabledStorageKey(userId),
    String(enabled),
  );
}

export function saveNotificationMessagePrivacy(
  userId: number,
  privacy: NotificationMessagePrivacy,
) {
  return SecureStore.setItemAsync(privacyStorageKey(userId), privacy);
}

export async function deleteLocalNotificationPreferences(userId: number) {
  await Promise.all([
    SecureStore.deleteItemAsync(enabledStorageKey(userId)),
    SecureStore.deleteItemAsync(privacyStorageKey(userId)),
  ]);
}
