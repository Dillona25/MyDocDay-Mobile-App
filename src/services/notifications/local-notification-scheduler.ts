import {
  DEFAULT_NOTIFICATION_CHANNEL_ID,
  getNotificationPermissionState,
  initializeNotificationPlatform,
  notificationPermissionAllowsDelivery,
  type NotificationPermissionState,
} from "@/services/notifications/notification-runtime";
import type { NotificationMessagePrivacy } from "@/store/settings/notification-preferences";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const NOTIFICATION_IDENTIFIER_PREFIX = "mydocday.v1";
const NOTIFICATION_DATA_VERSION = 1;
const PRIVATE_NOTIFICATION_COPY = {
  body: "You have a MyDocDay reminder.",
  title: "MyDocDay reminder",
} as const;

export type NotificationFeature =
  | "appointment"
  | "health-action"
  | "medication"
  | "provider"
  | "system";

export type NotificationAudience =
  | { type: "account-owner" }
  | { type: "care-member"; careMemberId: number }
  | { type: "everyone" };

export type NotificationDestination =
  | { screen: "appointments" }
  | { screen: "appointment-detail"; entityId: number }
  | { screen: "appointment-review"; entityId: number }
  | { screen: "health-actions" }
  | { screen: "health-action-detail"; entityId: number }
  | { screen: "medications" }
  | { screen: "medication-detail"; entityId: number }
  | { screen: "providers" }
  | { screen: "provider-detail"; entityId: number };

export type NotificationScheduleOwner = {
  audience: NotificationAudience;
  entityId: number | string;
  feature: NotificationFeature;
  scheduleKey: string;
  userId: number;
};

export type LocalNotificationScheduleInput = {
  detailedCopy: {
    body: string;
    title: string;
  };
  destination?: NotificationDestination;
  isEnabled: boolean;
  messagePrivacy: NotificationMessagePrivacy;
  owner: NotificationScheduleOwner;
  trigger: Notifications.SchedulableNotificationTriggerInput;
};

export type LocalNotificationScheduleResult =
  | {
      identifier: string;
      nextTriggerDate: number;
      status: "scheduled";
    }
  | {
      identifier: string;
      reason: "disabled" | "no-future-trigger";
      status: "cancelled";
    }
  | {
      identifier: string;
      permissionState: NotificationPermissionState;
      status: "permission-required";
    };

export type MyDocDayNotificationData = {
  audience: NotificationAudience;
  destination?: NotificationDestination;
  entityId: string;
  feature: NotificationFeature;
  myDocDayNotification: true;
  ownerUserId: number;
  version: typeof NOTIFICATION_DATA_VERSION;
};

export async function reconcileLocalNotification(
  input: LocalNotificationScheduleInput,
): Promise<LocalNotificationScheduleResult> {
  const identifier = buildNotificationIdentifier(input.owner);
  const detailedCopy = normalizeDetailedCopy(input.detailedCopy);

  if (!input.isEnabled) {
    await cancelNotificationIdentifier(identifier);
    return { identifier, reason: "disabled", status: "cancelled" };
  }

  const permissionState = await getNotificationPermissionState();
  if (!notificationPermissionAllowsDelivery(permissionState)) {
    await cancelNotificationIdentifier(identifier);
    return { identifier, permissionState, status: "permission-required" };
  }

  await initializeNotificationPlatform();
  const trigger = addPlatformChannel(input.trigger);
  const nextTriggerDate = await Notifications.getNextTriggerDateAsync(trigger);

  if (nextTriggerDate === null) {
    await cancelNotificationIdentifier(identifier);
    return {
      identifier,
      reason: "no-future-trigger",
      status: "cancelled",
    };
  }

  const copy =
    input.messagePrivacy === "detailed"
      ? detailedCopy
      : PRIVATE_NOTIFICATION_COPY;

  await cancelNotificationIdentifier(identifier);
  await Notifications.scheduleNotificationAsync({
    content: {
      body: copy.body,
      data: createNotificationData(input),
      sound: "default",
      title: copy.title,
    },
    identifier,
    trigger,
  });

  return { identifier, nextTriggerDate, status: "scheduled" };
}

export function cancelLocalNotification(owner: NotificationScheduleOwner) {
  return cancelNotificationIdentifier(buildNotificationIdentifier(owner));
}

export async function cancelLocalNotificationsForEntity({
  entityId,
  feature,
  userId,
}: Pick<NotificationScheduleOwner, "entityId" | "feature" | "userId">) {
  const entityPrefix = buildEntityIdentifierPrefix({
    entityId,
    feature,
    userId,
  });
  await cancelNotificationsMatching((identifier) =>
    identifier.startsWith(entityPrefix),
  );
}

export async function cancelAllLocalNotificationsForUser(userId: number) {
  const userPrefix = `${NOTIFICATION_IDENTIFIER_PREFIX}.u${validateUserId(userId)}.`;
  await cancelNotificationsMatching((identifier) =>
    identifier.startsWith(userPrefix),
  );
}

export async function clearAllLocalNotificationsForUser(userId: number) {
  if (Platform.OS === "web") return;

  const validUserId = validateUserId(userId);
  const [scheduledResult, presentedResult] = await Promise.allSettled([
    Notifications.getAllScheduledNotificationsAsync(),
    Notifications.getPresentedNotificationsAsync(),
  ]);
  const scheduledNotifications =
    scheduledResult.status === "fulfilled" ? scheduledResult.value : [];
  const presentedNotifications =
    presentedResult.status === "fulfilled" ? presentedResult.value : [];
  const userPrefix = `${NOTIFICATION_IDENTIFIER_PREFIX}.u${validUserId}.`;
  const scheduledIdentifiers = scheduledNotifications
    .map((notification) => notification.identifier)
    .filter((identifier) => identifier.startsWith(userPrefix));
  const presentedIdentifiers = presentedNotifications
    .filter((notification) => {
      const metadata = parseMyDocDayNotificationData(
        notification.request.content.data,
      );
      return metadata?.ownerUserId === validUserId;
    })
    .map((notification) => notification.request.identifier);

  await Promise.all([
    ...scheduledIdentifiers.map((identifier) =>
      Notifications.cancelScheduledNotificationAsync(identifier),
    ),
    ...presentedIdentifiers.map((identifier) =>
      Notifications.dismissNotificationAsync(identifier),
    ),
  ]);
}

export async function getScheduledLocalNotificationsForUser(userId: number) {
  if (Platform.OS === "web") return [];

  const userPrefix = `${NOTIFICATION_IDENTIFIER_PREFIX}.u${validateUserId(userId)}.`;
  const scheduledNotifications =
    await Notifications.getAllScheduledNotificationsAsync();
  return scheduledNotifications.filter((notification) =>
    notification.identifier.startsWith(userPrefix),
  );
}

export function buildNotificationIdentifier(owner: NotificationScheduleOwner) {
  const audience = buildAudienceIdentifier(owner.audience);
  return [
    NOTIFICATION_IDENTIFIER_PREFIX,
    `u${validateUserId(owner.userId)}`,
    validateIdentifierSegment(owner.feature, "feature"),
    `e${validateIdentifierSegment(owner.entityId, "entity ID")}`,
    audience,
    validateIdentifierSegment(owner.scheduleKey, "schedule key"),
  ].join(".");
}

export function parseMyDocDayNotificationData(
  data: Record<string, unknown> | undefined,
): MyDocDayNotificationData | null {
  if (
    !data ||
    data.myDocDayNotification !== true ||
    data.version !== NOTIFICATION_DATA_VERSION ||
    !isValidPositiveInteger(data.ownerUserId) ||
    typeof data.entityId !== "string" ||
    !/^[A-Za-z0-9_-]+$/.test(data.entityId) ||
    !isNotificationFeature(data.feature) ||
    !isNotificationAudience(data.audience) ||
    !isNotificationDestination(data.destination)
  ) {
    return null;
  }

  return data as MyDocDayNotificationData;
}

export async function scheduleDevelopmentTestNotification({
  messagePrivacy,
  userId,
}: {
  messagePrivacy: NotificationMessagePrivacy;
  userId: number;
}) {
  if (!__DEV__) {
    throw new Error("Test notifications are only available in development.");
  }

  return reconcileLocalNotification({
    detailedCopy: {
      body: "This is a test medication reminder from MyDocDay.",
      title: "Medication reminder",
    },
    isEnabled: true,
    messagePrivacy,
    owner: {
      audience: { type: "account-owner" },
      entityId: "local-test",
      feature: "system",
      scheduleKey: "manual",
      userId,
    },
    trigger: {
      seconds: 10,
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
    },
  });
}

async function cancelNotificationsMatching(
  matches: (identifier: string) => boolean,
) {
  if (Platform.OS === "web") return;

  const scheduledNotifications =
    await Notifications.getAllScheduledNotificationsAsync();
  const identifiers = scheduledNotifications
    .map((notification) => notification.identifier)
    .filter(matches);

  await Promise.all(
    identifiers.map((identifier) =>
      Notifications.cancelScheduledNotificationAsync(identifier),
    ),
  );
}

function cancelNotificationIdentifier(identifier: string) {
  if (Platform.OS === "web") return Promise.resolve();
  return Notifications.cancelScheduledNotificationAsync(identifier);
}

function addPlatformChannel(
  trigger: Notifications.SchedulableNotificationTriggerInput,
): Notifications.SchedulableNotificationTriggerInput {
  if (Platform.OS !== "android") return trigger;
  return {
    ...trigger,
    channelId: trigger.channelId ?? DEFAULT_NOTIFICATION_CHANNEL_ID,
  };
}

function createNotificationData(
  input: LocalNotificationScheduleInput,
): MyDocDayNotificationData {
  return {
    audience: input.owner.audience,
    destination: input.destination,
    entityId: String(input.owner.entityId),
    feature: input.owner.feature,
    myDocDayNotification: true,
    ownerUserId: input.owner.userId,
    version: NOTIFICATION_DATA_VERSION,
  };
}

function normalizeDetailedCopy(copy: { body: string; title: string }) {
  const body = copy.body.trim();
  const title = copy.title.trim();
  if (!body || !title) {
    throw new Error("Detailed notification copy requires a title and body.");
  }
  return { body, title };
}

function buildEntityIdentifierPrefix({
  entityId,
  feature,
  userId,
}: Pick<NotificationScheduleOwner, "entityId" | "feature" | "userId">) {
  return [
    NOTIFICATION_IDENTIFIER_PREFIX,
    `u${validateUserId(userId)}`,
    validateIdentifierSegment(feature, "feature"),
    `e${validateIdentifierSegment(entityId, "entity ID")}`,
    "",
  ].join(".");
}

function buildAudienceIdentifier(audience: NotificationAudience) {
  switch (audience.type) {
    case "account-owner":
      return "owner";
    case "everyone":
      return "everyone";
    case "care-member":
      return `member_${validateUserId(audience.careMemberId)}`;
  }
}

function validateUserId(userId: number) {
  if (!isValidPositiveInteger(userId)) {
    throw new Error("Notification ownership requires a valid user ID.");
  }
  return userId;
}

function validateIdentifierSegment(value: number | string, label: string) {
  const segment = String(value);
  if (!/^[A-Za-z0-9_-]+$/.test(segment)) {
    throw new Error(`Notification ${label} contains unsupported characters.`);
  }
  return segment;
}

function isNotificationFeature(value: unknown): value is NotificationFeature {
  return (
    value === "appointment" ||
    value === "health-action" ||
    value === "medication" ||
    value === "provider" ||
    value === "system"
  );
}

function isNotificationAudience(
  value: unknown,
): value is NotificationAudience {
  if (!value || typeof value !== "object" || !("type" in value)) return false;
  if (value.type === "account-owner" || value.type === "everyone") return true;
  return (
    value.type === "care-member" &&
    "careMemberId" in value &&
    isValidPositiveInteger(value.careMemberId)
  );
}

function isNotificationDestination(
  value: unknown,
): value is NotificationDestination | undefined {
  if (value === undefined) return true;
  if (!value || typeof value !== "object" || !("screen" in value)) return false;

  if (
    value.screen === "appointments" ||
    value.screen === "health-actions" ||
    value.screen === "medications" ||
    value.screen === "providers"
  ) {
    return true;
  }

  return (
    (value.screen === "appointment-detail" ||
      value.screen === "appointment-review" ||
      value.screen === "health-action-detail" ||
      value.screen === "medication-detail" ||
      value.screen === "provider-detail") &&
    "entityId" in value &&
    isValidPositiveInteger(value.entityId)
  );
}

function isValidPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
