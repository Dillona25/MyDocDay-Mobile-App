import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export const DEFAULT_NOTIFICATION_CHANNEL_ID = "mydocday-reminders";

export type NotificationPermissionState =
  | "undetermined"
  | "denied"
  | "granted"
  | "provisional"
  | "ephemeral"
  | "unsupported";

type NotificationEventHandlers = {
  onNotificationReceived: (notification: Notifications.Notification) => void;
  onNotificationResponse: (response: Notifications.NotificationResponse) => void;
};

let isForegroundHandlerConfigured = false;

export function configureForegroundNotificationBehavior() {
  if (isForegroundHandlerConfigured || Platform.OS === "web") return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  isForegroundHandlerConfigured = true;
}

export async function initializeNotificationPlatform() {
  if (Platform.OS !== "android") return;

  await Notifications.setNotificationChannelAsync(
    DEFAULT_NOTIFICATION_CHANNEL_ID,
    {
      name: "MyDocDay reminders",
      description: "Appointment, medication, and care reminders from MyDocDay.",
      importance: Notifications.AndroidImportance.HIGH,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
      showBadge: false,
      sound: "default",
      vibrationPattern: [0, 250],
    },
  );
}

export async function getNotificationPermissionState() {
  if (Platform.OS === "web") return "unsupported" as const;

  const permissions = await Notifications.getPermissionsAsync();
  return normalizePermissionState(permissions);
}

export async function requestNotificationPermission() {
  if (Platform.OS === "web") return "unsupported" as const;

  const currentPermissions = await Notifications.getPermissionsAsync();
  const currentState = normalizePermissionState(currentPermissions);

  if (currentState !== "undetermined") return currentState;

  const permissions = await Notifications.requestPermissionsAsync({
    android: {},
    ios: {
      allowAlert: true,
      allowBadge: false,
      allowCriticalAlerts: false,
      allowDisplayInCarPlay: false,
      allowProvisional: false,
      allowSound: true,
      provideAppNotificationSettings: false,
    },
  });

  return normalizePermissionState(permissions);
}

export function notificationPermissionAllowsDelivery(
  permissionState: NotificationPermissionState,
) {
  return (
    permissionState === "granted" ||
    permissionState === "provisional" ||
    permissionState === "ephemeral"
  );
}

export function getLastNotificationResponse() {
  if (Platform.OS === "web") return null;
  return Notifications.getLastNotificationResponse();
}

export function clearLastNotificationResponse() {
  if (Platform.OS === "web") return;
  Notifications.clearLastNotificationResponse();
}

export function subscribeToNotificationEvents({
  onNotificationReceived,
  onNotificationResponse,
}: NotificationEventHandlers) {
  if (Platform.OS === "web") return () => undefined;

  const receivedSubscription =
    Notifications.addNotificationReceivedListener(onNotificationReceived);
  const responseSubscription =
    Notifications.addNotificationResponseReceivedListener(
      onNotificationResponse,
    );

  return () => {
    receivedSubscription.remove();
    responseSubscription.remove();
  };
}

function normalizePermissionState(
  permissions: Notifications.NotificationPermissionsStatus,
): NotificationPermissionState {
  if (Platform.OS === "ios" && permissions.ios) {
    switch (permissions.ios.status) {
      case Notifications.IosAuthorizationStatus.AUTHORIZED:
        return "granted";
      case Notifications.IosAuthorizationStatus.PROVISIONAL:
        return "provisional";
      case Notifications.IosAuthorizationStatus.EPHEMERAL:
        return "ephemeral";
      case Notifications.IosAuthorizationStatus.DENIED:
        return "denied";
      case Notifications.IosAuthorizationStatus.NOT_DETERMINED:
        return "undetermined";
    }
  }

  switch (permissions.status) {
    case Notifications.PermissionStatus.GRANTED:
      return "granted";
    case Notifications.PermissionStatus.DENIED:
      return "denied";
    default:
      return "undetermined";
  }
}
