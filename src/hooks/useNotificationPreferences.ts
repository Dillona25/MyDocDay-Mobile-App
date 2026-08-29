import { useAuth } from "@/store/auth/AuthContext";
import {
  getLocalNotificationPreferences,
  saveNotificationMessagePrivacy,
  saveNotificationsEnabled,
  type LocalNotificationPreferences,
  type NotificationMessagePrivacy,
} from "@/store/settings/notification-preferences";
import { useEffect, useState } from "react";

const defaultPreferences: LocalNotificationPreferences = {
  notificationsEnabled: false,
  messagePrivacy: "general",
};

export function useNotificationPreferences() {
  const { user } = useAuth();
  const userId = user?.id;
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isCurrent = true;

    if (!userId) {
      setPreferences(defaultPreferences);
      setIsLoading(false);
      return () => {
        isCurrent = false;
      };
    }

    setIsLoading(true);
    void getLocalNotificationPreferences(userId)
      .then((storedPreferences) => {
        if (isCurrent) setPreferences(storedPreferences);
      })
      .catch(() => {
        if (isCurrent) setPreferences(defaultPreferences);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [userId]);

  async function setNotificationsEnabled(enabled: boolean) {
    if (!userId) return;
    const previousPreferences = preferences;
    setPreferences((current) => ({
      ...current,
      notificationsEnabled: enabled,
    }));

    try {
      await saveNotificationsEnabled(userId, enabled);
    } catch (error) {
      setPreferences(previousPreferences);
      throw error;
    }
  }

  async function setMessagePrivacy(privacy: NotificationMessagePrivacy) {
    if (!userId) return;
    const previousPreferences = preferences;
    setPreferences((current) => ({ ...current, messagePrivacy: privacy }));

    try {
      await saveNotificationMessagePrivacy(userId, privacy);
    } catch (error) {
      setPreferences(previousPreferences);
      throw error;
    }
  }

  return {
    isLoading,
    preferences,
    setMessagePrivacy,
    setNotificationsEnabled,
  };
}
