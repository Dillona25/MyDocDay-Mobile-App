import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import { useNotificationPreferences } from "@/hooks/useNotificationPreferences";
import { useToast } from "@/store/ToastContext";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import {
  ActivityIndicator,
  Linking,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

export default function SettingsScreen() {
  const { showToast } = useToast();
  const {
    error,
    isLoading,
    isUpdating,
    preferences,
    updateDetailsPreference,
  } = useNotificationPreferences();

  async function setShowNotificationDetails(value: boolean) {
    try {
      await updateDetailsPreference(value);
      showToast("Notification preference saved", "success");
    } catch (updateError) {
      showToast(
        updateError instanceof Error
          ? updateError.message
          : "Unable to save the notification preference.",
        "error",
      );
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
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <BackButton href="/account" />

        <View style={styles.header}>
          <Text style={styles.eyebrow}>Settings</Text>
          <Text style={styles.title}>App preferences</Text>
          <Text style={styles.subtitle}>
            Personalize your dashboard and how reminders appear on this device.
          </Text>
        </View>

        <SettingsSection title="Dashboard">
          <HapticButton
            accessibilityLabel="Arrange dashboard widgets"
            accessibilityRole="button"
            onPress={() =>
              router.replace("/dashboard?arrange=true" as Href)
            }
            style={styles.actionRow}
          >
            <IconFrame source={require("../../assets/gear-solid-full.svg")} />
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Arrange dashboard</Text>
              <Text style={styles.rowDescription}>
                Set one widget order used across every family filter.
              </Text>
            </View>
            <Image
              contentFit="contain"
              source={require("../../assets/caret-right-solid-full.svg")}
              style={styles.caret}
            />
          </HapticButton>
        </SettingsSection>

        <SettingsSection title="Notifications">
          {isLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.secondary} />
              <Text style={styles.loadingText}>Loading preferences...</Text>
            </View>
          ) : error ? (
            <View style={styles.errorRow}>
              <Text style={styles.errorTitle}>Preferences unavailable</Text>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : (
            <>
              <View style={[styles.actionRow, styles.rowBorder]}>
                <IconFrame source={require("../../assets/bell-solid-full.svg")} />
                <View style={styles.rowCopy}>
                  <Text style={styles.rowTitle}>Show reminder details</Text>
                  <Text style={styles.rowDescription}>
                    Include names and reminder details in notification previews.
                  </Text>
                </View>
                <Switch
                  accessibilityLabel="Show reminder details"
                  disabled={isUpdating}
                  ios_backgroundColor="#cbd3dd"
                  onValueChange={(value) =>
                    void setShowNotificationDetails(value)
                  }
                  thumbColor="#ffffff"
                  trackColor={{ false: "#cbd3dd", true: colors.secondary }}
                  value={preferences?.showNotificationDetails ?? false}
                />
              </View>

              <View style={[styles.informationRow, styles.rowBorder]}>
                <Text style={styles.informationLabel}>Reminder timezone</Text>
                <Text style={styles.informationValue}>
                  {formatTimezone(preferences?.timezone)}
                </Text>
              </View>

              <HapticButton
                accessibilityRole="button"
                onPress={() => void openDeviceSettings()}
                style={styles.informationRow}
              >
                <View style={styles.rowCopy}>
                  <Text style={styles.informationLabel}>Device permissions</Text>
                  <Text style={styles.rowDescription}>
                    Manage notification access in your phone settings.
                  </Text>
                </View>
                <Text style={styles.openLabel}>Open</Text>
              </HapticButton>
            </>
          )}
        </SettingsSection>

        <View style={styles.note}>
          <Text style={styles.noteTitle}>About reminder settings</Text>
          <Text style={styles.noteText}>
            MyDocDay reminders follow the schedules you enter. Device permission
            is also required before notifications can be delivered.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingsSection({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.panel}>{children}</View>
    </View>
  );
}

function IconFrame({ source }: { source: number }) {
  return (
    <View style={styles.iconFrame}>
      <Image contentFit="contain" source={source} style={styles.icon} />
    </View>
  );
}

function formatTimezone(timezone?: string) {
  return timezone?.replaceAll("_", " ") || "Set by this device";
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#f4f7fa", flex: 1 },
  content: {
    gap: 24,
    paddingBottom: 120,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  header: { gap: 7 },
  eyebrow: {
    color: colors.secondary,
    fontFamily: fonts.heading,
    fontSize: 14,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  title: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 30,
    fontWeight: fontWeights.bold,
    lineHeight: 36,
  },
  subtitle: {
    color: "#5f6e82",
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
  section: { gap: 10 },
  sectionTitle: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
    textTransform: "uppercase",
  },
  panel: {
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.08)",
    borderRadius: 8,
    borderWidth: 1,
    overflow: "hidden",
  },
  actionRow: {
    alignItems: "center",
    flexDirection: "row",
    minHeight: 78,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowBorder: {
    borderBottomColor: "rgba(31, 53, 87, 0.08)",
    borderBottomWidth: 1,
  },
  iconFrame: {
    alignItems: "center",
    backgroundColor: "rgba(28, 184, 178, 0.14)",
    borderRadius: 8,
    height: 38,
    justifyContent: "center",
    marginRight: 12,
    width: 38,
  },
  icon: { height: 18, tintColor: colors.primary, width: 18 },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 15,
    fontWeight: fontWeights.semibold,
  },
  rowDescription: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  caret: { height: 11, marginLeft: 12, tintColor: "#8a96a8", width: 11 },
  informationRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 68,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  informationLabel: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  informationValue: {
    color: "#687588",
    flexShrink: 1,
    fontFamily: fonts.body,
    fontSize: 13,
    marginLeft: 20,
    textAlign: "right",
  },
  openLabel: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.bold,
    marginLeft: 16,
  },
  loadingRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    minHeight: 82,
    paddingHorizontal: 16,
  },
  loadingText: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 13,
  },
  errorRow: { gap: 4, padding: 16 },
  errorTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  errorText: {
    color: "#d24747",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  note: {
    borderLeftColor: colors.secondary,
    borderLeftWidth: 3,
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  noteTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
  noteText: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
});
