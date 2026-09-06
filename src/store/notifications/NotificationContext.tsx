import {
  clearLastNotificationResponse,
  configureForegroundNotificationBehavior,
  getLastNotificationResponse,
  getNotificationPermissionState,
  initializeNotificationPlatform,
  notificationPermissionAllowsDelivery,
  requestNotificationPermission,
  subscribeToNotificationEvents,
  type NotificationPermissionState,
} from "@/services/notifications/notification-runtime";
import type {
  Notification,
  NotificationResponse,
} from "expo-notifications";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";

type NotificationContextValue = {
  canDeliverNotifications: boolean;
  consumeNotificationResponse: () => NotificationResponse | null;
  error: Error | null;
  isLoading: boolean;
  lastNotification: Notification | null;
  lastNotificationResponse: NotificationResponse | null;
  permissionState: NotificationPermissionState;
  refreshPermissionState: () => Promise<NotificationPermissionState>;
  requestPermission: () => Promise<NotificationPermissionState>;
};

const NotificationContext = createContext<
  NotificationContextValue | undefined
>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [permissionState, setPermissionState] =
    useState<NotificationPermissionState>("undetermined");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [lastNotification, setLastNotification] =
    useState<Notification | null>(null);
  const [lastNotificationResponse, setLastNotificationResponse] =
    useState<NotificationResponse | null>(null);

  const refreshPermissionState = useCallback(async () => {
    try {
      const nextPermissionState = await getNotificationPermissionState();
      setPermissionState(nextPermissionState);
      setError(null);
      return nextPermissionState;
    } catch (nextError) {
      const normalizedError = normalizeError(nextError);
      setError(normalizedError);
      throw normalizedError;
    }
  }, []);

  const requestPermission = useCallback(async () => {
    try {
      const nextPermissionState = await requestNotificationPermission();
      setPermissionState(nextPermissionState);
      setError(null);
      return nextPermissionState;
    } catch (nextError) {
      const normalizedError = normalizeError(nextError);
      setError(normalizedError);
      throw normalizedError;
    }
  }, []);

  const consumeNotificationResponse = useCallback(() => {
    const response = lastNotificationResponse;
    if (!response) return null;

    clearLastNotificationResponse();
    setLastNotificationResponse(null);
    return response;
  }, [lastNotificationResponse]);

  useEffect(() => {
    let isCurrent = true;

    configureForegroundNotificationBehavior();
    setLastNotificationResponse(getLastNotificationResponse());

    const unsubscribe = subscribeToNotificationEvents({
      onNotificationReceived: setLastNotification,
      onNotificationResponse: setLastNotificationResponse,
    });

    void Promise.all([
      initializeNotificationPlatform(),
      getNotificationPermissionState(),
    ])
      .then(([, nextPermissionState]) => {
        if (!isCurrent) return;
        setPermissionState(nextPermissionState);
        setError(null);
      })
      .catch((nextError) => {
        if (isCurrent) setError(normalizeError(nextError));
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") return;
      void refreshPermissionState().catch(() => undefined);
    });

    return () => subscription.remove();
  }, [refreshPermissionState]);

  const value = useMemo(
    () => ({
      canDeliverNotifications:
        notificationPermissionAllowsDelivery(permissionState),
      consumeNotificationResponse,
      error,
      isLoading,
      lastNotification,
      lastNotificationResponse,
      permissionState,
      refreshPermissionState,
      requestPermission,
    }),
    [
      consumeNotificationResponse,
      error,
      isLoading,
      lastNotification,
      lastNotificationResponse,
      permissionState,
      refreshPermissionState,
      requestPermission,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error("useNotifications must be used inside NotificationProvider.");
  }

  return context;
}

function normalizeError(error: unknown) {
  return error instanceof Error
    ? error
    : new Error("An unexpected notification error occurred.");
}
