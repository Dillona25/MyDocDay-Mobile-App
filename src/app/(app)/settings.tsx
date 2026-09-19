import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import { CareScopeSelector } from "@/components/family/care-scope-selector";
import { showNotificationsUi } from "@/config/launch-features";
import { useNotificationPreferences } from "@/hooks/useNotificationPreferences";
import {
  cancelAllLocalNotificationsForUser,
  scheduleDevelopmentTestNotification,
} from "@/services/notifications/local-notification-scheduler";
import { notificationPermissionAllowsDelivery } from "@/services/notifications/notification-runtime";
import { useToast } from "@/store/ToastContext";
import { useAppLock } from "@/store/app-lock/AppLockContext";
import { useAuth } from "@/store/auth/AuthContext";
import { useCareScope } from "@/store/care-scope/CareScopeContext";
import { useNotifications } from "@/store/notifications/NotificationContext";
import type { NotificationMessagePrivacy } from "@/store/settings/notification-preferences";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { router, useNavigation, type Href } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

export default function SettingsScreen() {
  const navigation = useNavigation();
  const { showToast } = useToast();
  const { isEnabled: isAppLockEnabled } = useAppLock();
  const { user } = useAuth();
  const { careMembers } = useCareScope();
  const {
    isLoading: arePreferencesLoading,
    preferences,
    setMessagePrivacy,
    setNotificationsEnabled,
  } = useNotificationPreferences();
  const {
    canDeliverNotifications,
    isLoading: isPermissionLoading,
    permissionState,
    requestPermission,
  } = useNotifications();
  const [isUpdatingNotifications, setIsUpdatingNotifications] =
    useState(false);
  const [isSchedulingTest, setIsSchedulingTest] = useState(false);

  async function updatePrivacy(nextPrivacy: NotificationMessagePrivacy) {
    try {
      await setMessagePrivacy(nextPrivacy);
      showToast("Notification message preference saved", "success");
    } catch {
      showToast("Unable to save the notification preference.", "error");
    }
  }

  async function updateNotificationsEnabled(enabled: boolean) {
    setIsUpdatingNotifications(true);

    try {
      if (enabled) {
        const nextPermissionState = await requestPermission();

        if (!notificationPermissionAllowsDelivery(nextPermissionState)) {
          if (user) await cancelAllLocalNotificationsForUser(user.id);
          await setNotificationsEnabled(false);
          showToast(
            "Notifications are blocked. Allow them in device settings to continue.",
            "error",
          );
          return;
        }
      }

      if (!enabled && user) {
        await cancelAllLocalNotificationsForUser(user.id);
      }
      await setNotificationsEnabled(enabled);
      showToast(
        enabled ? "Notifications enabled" : "Notifications turned off",
        "success",
      );
    } catch {
      showToast("Unable to save the notification preference.", "error");
    } finally {
      setIsUpdatingNotifications(false);
    }
  }

  async function scheduleTestNotification() {
    if (!user) return;
    setIsSchedulingTest(true);

    try {
      const result = await scheduleDevelopmentTestNotification({
        messagePrivacy: preferences.messagePrivacy,
        userId: user.id,
      });
      if (result.status !== "scheduled") {
        throw new Error("The test reminder could not be scheduled.");
      }
      showToast("Test reminder scheduled for 10 seconds from now", "success");
    } catch {
      showToast("Unable to schedule the test reminder.", "error");
    } finally {
      setIsSchedulingTest(false);
    }
  }

  async function openDeviceSettings() {
    try {
      await Linking.openSettings();
    } catch {
      showToast("Unable to open device settings.", "error");
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BackButton
          href="/account"
          onPress={() => navigation.navigate("account" as never)}
        />

        <View style={styles.header}>
          <Text style={styles.eyebrow}>Settings</Text>
          <Text style={styles.title}>App preferences</Text>
          <Text style={styles.subtitle}>
            Choose how MyDocDay looks, filters care, and protects information on this device.
          </Text>
        </View>

        <SettingsSection title="Navigation">
          <SettingsLink
            description="Keep Home fixed and choose three more items around the center Add button."
            icon={require("../../assets/gear-solid-full.svg")}
            label="Customize tabs"
            onPress={() => router.push("/customize-navigation" as Href)}
            value="4 + Add"
          />
          <Text style={styles.sectionHelp}>
            Anything not shown in the tab bar remains available from the Home
            dashboard.
          </Text>
        </SettingsSection>

        <SettingsSection title="Dashboard">
          <SettingsLink
            description="Set one widget order used across every family view."
            icon={require("../../assets/gear-solid-full.svg")}
            label="Arrange dashboard"
            onPress={() => router.navigate("/dashboard?arrange=true" as Href)}
          />
        </SettingsSection>

        {careMembers.length > 0 ? (
          <SettingsSection title="Care view">
            <CareScopeSelector embedded />
            <Text style={styles.sectionHelp}>
              This selection filters appointments, medications, reminders, and providers throughout the app.
            </Text>
          </SettingsSection>
        ) : null}

        <SettingsSection title="Privacy & security">
          <SettingsLink
            description="Require a five-digit PIN when reopening MyDocDay."
            icon={require("../../assets/circle-user-solid-full.svg")}
            label="App lock"
            onPress={() => router.push("/app-lock" as Href)}
            value={isAppLockEnabled ? "On" : "Off"}
          />
        </SettingsSection>

        {showNotificationsUi ? (
          <SettingsSection title="Notifications">
          <View style={styles.notificationIntro}>
            <IconFrame source={require("../../assets/bell-solid-full.svg")} />
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Notifications</Text>
              <Text style={styles.rowDescription}>
                Allow reminder notifications when delivery is available.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Notifications"
              disabled={
                arePreferencesLoading ||
                isPermissionLoading ||
                isUpdatingNotifications
              }
              ios_backgroundColor="#cbd3dd"
              onValueChange={(enabled) =>
                void updateNotificationsEnabled(enabled)
              }
              thumbColor="#ffffff"
              trackColor={{ false: "#cbd3dd", true: colors.secondary }}
              value={
                preferences.notificationsEnabled && canDeliverNotifications
              }
            />
          </View>

          {arePreferencesLoading || isPermissionLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.secondary} />
              <Text style={styles.loadingText}>Loading preference...</Text>
            </View>
          ) : (
            <>
              <View style={styles.messagePrivacyHeading}>
                <Text style={styles.messagePrivacyTitle}>Message privacy</Text>
                <Text style={styles.rowDescription}>
                  Choose what future reminder notifications may show.
                </Text>
              </View>
              <View accessibilityRole="radiogroup">
                <NotificationPrivacyOption
                  description={'Messages may include care information, such as "Medication reminder at 8:00 AM."'}
                  isSelected={preferences.messagePrivacy === "detailed"}
                  label="Show reminder details"
                  onPress={() => void updatePrivacy("detailed")}
                />
                <NotificationPrivacyOption
                  description={'Messages stay general, such as "You have a MyDocDay reminder."'}
                  isSelected={preferences.messagePrivacy === "general"}
                  label="Keep messages private"
                  onPress={() => void updatePrivacy("general")}
                />
              </View>
              <HapticButton
                accessibilityRole="button"
                onPress={() => void openDeviceSettings()}
                style={styles.deviceSettingsRow}
              >
                <View style={styles.rowCopy}>
                  <Text style={styles.privacyLabel}>Device settings</Text>
                  <Text style={styles.rowDescription}>
                    Manage MyDocDay notification permission on this phone.
                  </Text>
                </View>
                <Text style={styles.openLabel}>Open</Text>
                <Image
                  contentFit="contain"
                  source={require("../../assets/caret-right-solid-full.svg")}
                  style={styles.caret}
                />
              </HapticButton>
              {permissionState === "denied" ? (
                <Text style={styles.permissionWarning}>
                  Notification access is blocked on this device. Use Device
                  settings to allow notifications.
                </Text>
              ) : null}
              {__DEV__ &&
              preferences.notificationsEnabled &&
              canDeliverNotifications ? (
                <HapticButton
                  accessibilityRole="button"
                  disabled={isSchedulingTest}
                  onPress={() => void scheduleTestNotification()}
                  style={({ pressed }) => [
                    styles.testButton,
                    pressed && styles.testButtonPressed,
                    isSchedulingTest && styles.testButtonDisabled,
                  ]}
                >
                  {isSchedulingTest ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.testButtonText}>
                      Send test notification in 10 seconds
                    </Text>
                  )}
                </HapticButton>
              ) : null}
            </>
          )}
          </SettingsSection>
        ) : null}

        {showNotificationsUi ? (
          <View style={styles.note}>
            <Text style={styles.noteTitle}>Notification delivery</Text>
            <Text style={styles.noteText}>
              Local reminders can be delivered by this device. Server-managed
              remote notifications will be connected closer to launch.
            </Text>
          </View>
        ) : null}

        <SettingsSection title="Account">
          <DangerSettingsLink
            description="Permanently remove your account and saved care information."
            label="Delete account"
            onPress={() => router.push("/delete-account" as Href)}
          />
        </SettingsSection>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingsSection({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.panel}>{children}</View>
    </View>
  );
}

function SettingsLink({ description, icon, label, onPress, value }: {
  description: string;
  icon: number;
  label: string;
  onPress: () => void;
  value?: string;
}) {
  return (
    <HapticButton
      accessibilityLabel={`${label}${value ? `, ${value}` : ""}`}
      accessibilityRole="button"
      onPress={onPress}
      style={styles.actionRow}
    >
      <IconFrame source={icon} />
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{label}</Text>
        <Text style={styles.rowDescription}>{description}</Text>
      </View>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      <Image contentFit="contain" source={require("../../assets/caret-right-solid-full.svg")} style={styles.caret} />
    </HapticButton>
  );
}

function NotificationPrivacyOption({ description, isSelected, label, onPress }: {
  description: string;
  isSelected: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <HapticButton
      accessibilityRole="radio"
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      style={styles.privacyOption}
    >
      <View style={styles.rowCopy}>
        <Text style={styles.privacyLabel}>{label}</Text>
        <Text style={styles.rowDescription}>{description}</Text>
      </View>
      <View style={[styles.radio, isSelected ? styles.radioSelected : null]}>
        {isSelected ? <View style={styles.radioDot} /> : null}
      </View>
    </HapticButton>
  );
}

function DangerSettingsLink({ description, label, onPress }: {
  description: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <HapticButton
      accessibilityLabel={`Open ${label}`}
      accessibilityRole="button"
      onPress={onPress}
      style={styles.actionRow}
    >
      <View style={styles.dangerIconFrame}>
        <Text style={styles.dangerIcon}>!</Text>
      </View>
      <View style={styles.rowCopy}>
        <Text style={styles.dangerRowTitle}>{label}</Text>
        <Text style={styles.rowDescription}>{description}</Text>
      </View>
      <Image contentFit="contain" source={require("../../assets/caret-right-solid-full.svg")} style={styles.caret} />
    </HapticButton>
  );
}

function IconFrame({ source }: { source: number }) {
  return (
    <View style={styles.iconFrame}>
      <Image contentFit="contain" source={source} style={styles.icon} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#f4f7fa", flex: 1 },
  content: { gap: 24, paddingBottom: 120, paddingHorizontal: 24, paddingTop: 24 },
  header: { gap: 7 },
  eyebrow: { color: colors.secondary, fontFamily: fonts.heading, fontSize: 14, fontWeight: fontWeights.bold, textTransform: "uppercase" },
  title: { color: colors.primary, fontFamily: fonts.heading, fontSize: 30, fontWeight: fontWeights.bold, lineHeight: 36 },
  subtitle: { color: "#5f6e82", fontFamily: fonts.body, fontSize: 14, lineHeight: 21 },
  section: { gap: 10 },
  sectionTitle: { color: "#536173", fontFamily: fonts.body, fontSize: 13, fontWeight: fontWeights.semibold, textTransform: "uppercase" },
  panel: { backgroundColor: "#ffffff", borderColor: "rgba(31, 53, 87, 0.08)", borderRadius: 8, borderWidth: 1, overflow: "hidden" },
  actionRow: { alignItems: "center", flexDirection: "row", minHeight: 78, paddingHorizontal: 16, paddingVertical: 14 },
  iconFrame: { alignItems: "center", backgroundColor: "rgba(28, 184, 178, 0.14)", borderRadius: 8, height: 38, justifyContent: "center", marginRight: 12, width: 38 },
  icon: { height: 18, tintColor: colors.primary, width: 18 },
  dangerIconFrame: { alignItems: "center", backgroundColor: "#fff1f1", borderRadius: 8, height: 38, justifyContent: "center", marginRight: 12, width: 38 },
  dangerIcon: { color: "#d24747", fontFamily: fonts.heading, fontSize: 20, fontWeight: fontWeights.bold },
  dangerRowTitle: { color: "#d24747", fontFamily: fonts.heading, fontSize: 15, fontWeight: fontWeights.semibold },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: { color: colors.primary, fontFamily: fonts.heading, fontSize: 15, fontWeight: fontWeights.semibold },
  rowDescription: { color: "#687588", fontFamily: fonts.body, fontSize: 12, lineHeight: 17, marginTop: 3 },
  rowValue: { color: colors.secondary, fontFamily: fonts.body, fontSize: 12, fontWeight: fontWeights.bold, marginLeft: 12 },
  caret: { height: 11, marginLeft: 10, tintColor: "#8a96a8", width: 11 },
  sectionHelp: { borderTopColor: "rgba(31, 53, 87, 0.08)", borderTopWidth: 1, color: "#687588", fontFamily: fonts.body, fontSize: 11, lineHeight: 17, paddingHorizontal: 16, paddingVertical: 12 },
  notificationIntro: { alignItems: "center", borderBottomColor: "rgba(31, 53, 87, 0.08)", borderBottomWidth: 1, flexDirection: "row", minHeight: 78, paddingHorizontal: 16, paddingVertical: 14 },
  messagePrivacyHeading: {
    backgroundColor: "rgba(31, 53, 87, 0.035)",
    borderBottomColor: "rgba(31, 53, 87, 0.08)",
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  messagePrivacyTitle: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
  privacyOption: { alignItems: "center", borderBottomColor: "rgba(31, 53, 87, 0.08)", borderBottomWidth: 1, flexDirection: "row", minHeight: 78, paddingHorizontal: 16, paddingVertical: 13 },
  privacyLabel: { color: colors.primary, fontFamily: fonts.body, fontSize: 14, fontWeight: fontWeights.semibold },
  radio: { alignItems: "center", borderColor: "#aab4c2", borderRadius: 10, borderWidth: 1.5, height: 20, justifyContent: "center", marginLeft: 16, width: 20 },
  radioSelected: { borderColor: colors.secondary },
  radioDot: { backgroundColor: colors.secondary, borderRadius: 5, height: 10, width: 10 },
  deviceSettingsRow: {
    alignItems: "center",
    flexDirection: "row",
    minHeight: 72,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  openLabel: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.bold,
    marginLeft: 12,
  },
  loadingRow: { alignItems: "center", flexDirection: "row", gap: 10, minHeight: 78, paddingHorizontal: 16 },
  loadingText: { color: "#687588", fontFamily: fonts.body, fontSize: 13 },
  permissionWarning: {
    backgroundColor: "#fff8e6",
    borderTopColor: "rgba(31, 53, 87, 0.08)",
    borderTopWidth: 1,
    color: "#745300",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  testButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 16,
  },
  testButtonPressed: { opacity: 0.88 },
  testButtonDisabled: { opacity: 0.55 },
  testButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.bold,
  },
  note: { borderLeftColor: colors.secondary, borderLeftWidth: 3, gap: 4, paddingHorizontal: 14, paddingVertical: 4 },
  noteTitle: { color: colors.primary, fontFamily: fonts.heading, fontSize: 13, fontWeight: fontWeights.semibold },
  noteText: { color: "#687588", fontFamily: fonts.body, fontSize: 12, lineHeight: 18 },
});
