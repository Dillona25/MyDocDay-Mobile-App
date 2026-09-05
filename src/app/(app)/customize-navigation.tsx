import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import { useToast } from "@/store/ToastContext";
import { useTabPreferences } from "@/store/settings/TabPreferencesContext";
import {
  customizableTabIds,
  defaultSelectedTabs,
  type CustomizableTabId,
} from "@/store/settings/tab-preferences";
import { borderPrimary } from "@/theme/borders";
import { buttonDisabled } from "@/theme/buttons";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { waitForToastPresentation } from "@/utils/navigation-feedback";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { router, type Href } from "expo-router";
import { useState } from "react";
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const tabDetails: Record<
  CustomizableTabId,
  { description: string; icon: number; label: string }
> = {
  appointments: {
    description: "Upcoming and past visits",
    icon: require("../../assets/calendar-solid-full.svg"),
    label: "Appointments",
  },
  medications: {
    description: "Medication schedules and logs",
    icon: require("../../assets/pills-solid-full.svg"),
    label: "Medications",
  },
  reminders: {
    description: "Tasks that keep care moving",
    icon: require("../../assets/bell-solid-full.svg"),
    label: "Health Actions",
  },
  providers: {
    description: "Providers and clinics",
    icon: require("../../assets/user-doctor-solid-full.svg"),
    label: "Providers",
  },
};

export default function CustomizeNavigationScreen() {
  const { saveTabs, selectedTabs } = useTabPreferences();
  const { showToast } = useToast();
  const [draftTabs, setDraftTabs] = useState<CustomizableTabId[]>([
    ...selectedTabs,
  ]);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const hasChanges = draftTabs.some(
    (tabId, index) => tabId !== selectedTabs[index],
  );
  const omittedTab = customizableTabIds.find(
    (tabId) => !draftTabs.includes(tabId),
  );
  const availableChoices = activeSlot === null ? [] : customizableTabIds;

  function selectTab(tabId: CustomizableTabId) {
    if (activeSlot === null) return;

    setDraftTabs((current) => {
      const nextTabs = [...current];
      const currentTab = nextTabs[activeSlot];
      const existingIndex = nextTabs.indexOf(tabId);

      nextTabs[activeSlot] = tabId;
      if (existingIndex >= 0 && existingIndex !== activeSlot) {
        nextTabs[existingIndex] = currentTab;
      }

      return nextTabs;
    });
    setActiveSlot(null);
  }

  async function handleSave() {
    if (!hasChanges || isSaving) return;

    setIsSaving(true);
    try {
      await saveTabs(draftTabs);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast("Navigation updated", "success");
      await waitForToastPresentation();
      router.dismissTo("/settings" as Href);
    } catch {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast("Unable to save navigation preferences.", "error");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <BackButton href="/settings" />

        <View style={styles.header}>
          <Text style={styles.eyebrow}>Navigation</Text>
          <Text style={styles.title}>Customize Tabs</Text>
          <Text style={styles.subtitle}>
            Home and Add stay fixed. Choose exactly three more destinations for
            four navigation items plus the center Add button.
          </Text>
        </View>

        <View style={styles.previewCard}>
          <Text style={styles.previewTitle}>Your tab order</Text>
          <Text style={styles.previewHelper}>
            Tap one of the numbered choices to replace it. The order below
            matches the tab bar from left to right.
          </Text>

          <FixedTabRow
            description="Always available"
            icon={require("../../assets/house-solid-full.svg")}
            label="Home"
            position="1"
          />
          <EditableTabRow
            onPress={() => setActiveSlot(0)}
            position="2"
            tabId={draftTabs[0]}
          />
          <FixedTabRow
            description="Fixed center action"
            icon={require("../../assets/circle-plus-solid-full.svg")}
            label="Add"
            position="Center"
          />
          <EditableTabRow
            onPress={() => setActiveSlot(1)}
            position="3"
            tabId={draftTabs[1]}
          />
          <EditableTabRow
            onPress={() => setActiveSlot(2)}
            position="4"
            tabId={draftTabs[2]}
          />
        </View>

        {omittedTab ? (
          <View style={styles.dashboardCard}>
            <View style={styles.dashboardIconFrame}>
              <Image
                contentFit="contain"
                source={tabDetails[omittedTab].icon}
                style={styles.dashboardIcon}
              />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.dashboardTitle}>
                {tabDetails[omittedTab].label} stays on Home
              </Text>
              <Text style={styles.rowDescription}>
                Items not shown in the tab bar are still available from the
                dashboard.
              </Text>
            </View>
          </View>
        ) : null}

        <HapticButton
          accessibilityState={{ disabled: !hasChanges || isSaving }}
          disabled={!hasChanges || isSaving}
          onPress={handleSave}
          style={[
            styles.saveButton,
            !hasChanges || isSaving ? buttonDisabled : null,
          ]}
        >
          <Text style={styles.saveButtonText}>
            {isSaving ? "Saving..." : "Save Navigation"}
          </Text>
        </HapticButton>

        <HapticButton
          disabled={isSaving}
          onPress={() => setDraftTabs([...defaultSelectedTabs])}
          style={styles.resetButton}
        >
          <Text style={styles.resetButtonText}>Restore Default Tabs</Text>
        </HapticButton>
      </ScrollView>

      <Modal
        animationType="fade"
        onRequestClose={() => setActiveSlot(null)}
        statusBarTranslucent
        transparent
        visible={activeSlot !== null}
      >
        <Pressable
          accessibilityViewIsModal
          onPress={() => setActiveSlot(null)}
          style={styles.modalBackdrop}
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={styles.modalCard}
          >
            <Text style={styles.modalTitle}>
              Choose navigation item {activeSlot === null ? "" : activeSlot + 2}
            </Text>
            <Text style={styles.modalDescription}>
              Choose a dashboard item to replace this position, or select an
              existing tab to swap their order.
            </Text>
            <View style={styles.choiceList}>
              {availableChoices.map((tabId) => {
                const details = tabDetails[tabId];
                const isSelected =
                  activeSlot !== null && draftTabs[activeSlot] === tabId;

                return (
                  <HapticButton
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                    key={tabId}
                    onPress={() => selectTab(tabId)}
                    style={styles.choiceRow}
                  >
                    <View style={styles.choiceIconFrame}>
                      <Image
                        contentFit="contain"
                        source={details.icon}
                        style={styles.choiceIcon}
                      />
                    </View>
                    <View style={styles.rowCopy}>
                      <Text style={styles.rowTitle}>{details.label}</Text>
                      <Text style={styles.rowDescription}>
                        {details.description}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.radio,
                        isSelected ? styles.radioSelected : null,
                      ]}
                    >
                      {isSelected ? <View style={styles.radioDot} /> : null}
                    </View>
                  </HapticButton>
                );
              })}
            </View>
            <HapticButton
              onPress={() => setActiveSlot(null)}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </HapticButton>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function FixedTabRow({
  description,
  icon,
  label,
  position,
}: {
  description: string;
  icon: number;
  label: string;
  position: string;
}) {
  return (
    <View style={styles.tabRow}>
      <Text style={styles.position}>{position}</Text>
      <View style={styles.fixedIconFrame}>
        <Image contentFit="contain" source={icon} style={styles.tabIcon} />
      </View>
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{label}</Text>
        <Text style={styles.rowDescription}>{description}</Text>
      </View>
      <Text style={styles.fixedLabel}>Fixed</Text>
    </View>
  );
}

function EditableTabRow({
  onPress,
  position,
  tabId,
}: {
  onPress: () => void;
  position: string;
  tabId: CustomizableTabId;
}) {
  const details = tabDetails[tabId];

  return (
    <HapticButton
      accessibilityHint="Opens the choices for this tab position"
      accessibilityRole="button"
      onPress={onPress}
      style={styles.tabRow}
    >
      <Text style={styles.position}>{position}</Text>
      <View style={styles.editableIconFrame}>
        <Image contentFit="contain" source={details.icon} style={styles.tabIcon} />
      </View>
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{details.label}</Text>
        <Text style={styles.rowDescription}>{details.description}</Text>
      </View>
      <Text style={styles.changeLabel}>Change</Text>
    </HapticButton>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#f4f7fa", flex: 1 },
  content: {
    gap: 18,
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
  previewCard: {
    ...borderPrimary,
    backgroundColor: "#ffffff",
    borderRadius: 10,
    overflow: "hidden",
  },
  previewTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 18,
    fontWeight: fontWeights.semibold,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  previewHelper: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    paddingBottom: 12,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  tabRow: {
    alignItems: "center",
    borderTopColor: "rgba(31, 53, 87, 0.08)",
    borderTopWidth: 1,
    flexDirection: "row",
    minHeight: 72,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  position: {
    color: "#7a8798",
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.bold,
    width: 42,
  },
  fixedIconFrame: {
    alignItems: "center",
    backgroundColor: "#eef2f6",
    borderRadius: 8,
    height: 38,
    justifyContent: "center",
    marginRight: 11,
    width: 38,
  },
  editableIconFrame: {
    alignItems: "center",
    backgroundColor: "rgba(28, 184, 178, 0.12)",
    borderRadius: 8,
    height: 38,
    justifyContent: "center",
    marginRight: 11,
    width: 38,
  },
  tabIcon: { height: 18, tintColor: colors.primary, width: 18 },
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
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
  fixedLabel: {
    color: "#7a8798",
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
    marginLeft: 10,
  },
  changeLabel: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.bold,
    marginLeft: 10,
  },
  dashboardCard: {
    ...borderPrimary,
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 10,
    flexDirection: "row",
    padding: 15,
  },
  dashboardIconFrame: {
    alignItems: "center",
    backgroundColor: "#eef2f6",
    borderRadius: 8,
    height: 40,
    justifyContent: "center",
    marginRight: 12,
    width: 40,
  },
  dashboardIcon: { height: 19, tintColor: colors.primary, width: 19 },
  dashboardTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  saveButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 50,
  },
  saveButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.bold,
  },
  resetButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 42,
  },
  resetButtonText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
  modalBackdrop: {
    alignItems: "center",
    backgroundColor: "rgba(11, 25, 45, 0.62)",
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    maxWidth: 420,
    padding: 20,
    width: "100%",
  },
  modalTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 20,
    fontWeight: fontWeights.bold,
    textAlign: "center",
  },
  modalDescription: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
    textAlign: "center",
  },
  choiceList: { marginTop: 16 },
  choiceRow: {
    alignItems: "center",
    borderTopColor: "rgba(31, 53, 87, 0.08)",
    borderTopWidth: 1,
    flexDirection: "row",
    minHeight: 70,
    paddingVertical: 10,
  },
  choiceIconFrame: {
    alignItems: "center",
    backgroundColor: "#eef2f6",
    borderRadius: 8,
    height: 38,
    justifyContent: "center",
    marginRight: 11,
    width: 38,
  },
  choiceIcon: { height: 18, tintColor: colors.primary, width: 18 },
  radio: {
    alignItems: "center",
    borderColor: "#aab4c2",
    borderRadius: 10,
    borderWidth: 1.5,
    height: 20,
    justifyContent: "center",
    marginLeft: 12,
    width: 20,
  },
  radioSelected: { borderColor: colors.secondary },
  radioDot: {
    backgroundColor: colors.secondary,
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  cancelButton: {
    alignItems: "center",
    borderColor: "rgba(31, 53, 87, 0.16)",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: 14,
    minHeight: 46,
  },
  cancelButtonText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
});
