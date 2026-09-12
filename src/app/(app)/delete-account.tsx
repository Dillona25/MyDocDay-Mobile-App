import { AccountDeletionApiError } from "@/api/users/delete-account";
import { DeleteAccountConfirmationModal } from "@/components/account/delete-account-confirmation-modal";
import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import { useDeleteAccount } from "@/hooks/useDeleteAccount";
import { useToast } from "@/store/ToastContext";
import { clearDeletedAccountLocalData } from "@/store/auth/account-deletion-storage";
import { useAuth } from "@/store/auth/AuthContext";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { waitForToastPresentation } from "@/utils/navigation-feedback";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const accountDataItems = [
  "Your profile and account access",
  "Family members and their saved care information",
  "Providers, appointments, and appointment reviews",
  "Medications, medication logs, and reminder schedules",
  "Health Actions and other reminders",
];

export default function DeleteAccountScreen() {
  const { showToast } = useToast();
  const { signOut, token, user } = useAuth();
  const deleteAccountMutation = useDeleteAccount();
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [hasAcknowledged, setHasAcknowledged] = useState(false);
  const [isConfirmationVisible, setIsConfirmationVisible] = useState(false);
  const canContinue =
    password.length > 0 && hasAcknowledged && !deleteAccountMutation.isPending;

  const resetDeletionState = useCallback(() => {
    setPassword("");
    setPasswordError("");
    setIsPasswordVisible(false);
    setHasAcknowledged(false);
    setIsConfirmationVisible(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      return resetDeletionState;
    }, [resetDeletionState]),
  );

  async function confirmDeletion() {
    if (!token || !user || deleteAccountMutation.isPending) return;

    try {
      await deleteAccountMutation.mutateAsync([password, token]);
      setIsConfirmationVisible(false);
      setPassword("");
      setPasswordError("");
      setHasAcknowledged(false);
      showToast("Your MyDocDay account was deleted.", "success");
      await waitForToastPresentation();
      await Promise.allSettled([
        clearDeletedAccountLocalData(user.id),
        signOut(),
      ]);
      router.replace("/welcome");
    } catch (error) {
      setIsConfirmationVisible(false);
      setPassword("");

      if (error instanceof AccountDeletionApiError && error.statusCode === 401) {
        showToast("Your session has expired. Please sign in again.", "error");
        await waitForToastPresentation();
        await signOut().catch(() => undefined);
        router.replace("/welcome");
        return;
      }

      if (
        error instanceof AccountDeletionApiError &&
        (error.field === "password" ||
          error.statusCode === 400 ||
          error.statusCode === 429)
      ) {
        setPasswordError(error.message);
        return;
      }

      showToast(
        error instanceof Error
          ? error.message
          : "Unable to delete your account. Please try again.",
        "error",
      );
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <BackButton href="/settings" navigationMode="navigate" />

          <View style={styles.header}>
            <Text style={styles.eyebrow}>Account</Text>
            <Text style={styles.title}>Delete your account</Text>
            <Text style={styles.subtitle}>
              Permanently remove your MyDocDay account and the care information
              stored with it.
            </Text>
          </View>

          <View style={styles.warningCard}>
            <View style={styles.warningMark}>
              <Text style={styles.warningMarkText}>!</Text>
            </View>
            <View style={styles.warningCopy}>
              <Text style={styles.warningTitle}>This cannot be undone</Text>
              <Text style={styles.warningText}>
                Deletion is permanent. MyDocDay will not be able to restore the
                account or its saved care information afterward.
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>What will be deleted</Text>
            <View style={styles.dataCard}>
              {accountDataItems.map((item, index) => (
                <View
                  key={item}
                  style={[
                    styles.dataRow,
                    index < accountDataItems.length - 1
                      ? styles.dataRowBorder
                      : null,
                  ]}
                >
                  <View style={styles.dataDot} />
                  <Text style={styles.dataText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Verify your identity</Text>
            <View style={styles.formCard}>
              <Text style={styles.label}>Current password</Text>
              <Text style={styles.fieldHelp}>
                Your password will be verified before any information is
                deleted.
              </Text>
              <View style={styles.passwordField}>
                <TextInput
                  accessibilityLabel="Current password"
                  autoCapitalize="none"
                  autoComplete="current-password"
                  maxLength={72}
                  onChangeText={(value) => {
                    setPassword(value);
                    setPasswordError("");
                  }}
                  placeholder="Enter your current password"
                  placeholderTextColor="#8a96a8"
                  returnKeyType="done"
                  secureTextEntry={!isPasswordVisible}
                  style={styles.input}
                  textContentType="password"
                  value={password}
                />
                <HapticButton
                  accessibilityLabel={
                    isPasswordVisible ? "Hide password" : "Show password"
                  }
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => setIsPasswordVisible((current) => !current)}
                  style={styles.visibilityButton}
                >
                  <Text style={styles.visibilityText}>
                    {isPasswordVisible ? "Hide" : "Show"}
                  </Text>
                </HapticButton>
              </View>
              {passwordError ? (
                <Text accessibilityLiveRegion="polite" style={styles.fieldError}>
                  {passwordError}
                </Text>
              ) : null}

              <HapticButton
                accessibilityLabel="I understand that account deletion is permanent"
                accessibilityRole="checkbox"
                accessibilityState={{ checked: hasAcknowledged }}
                onPress={() => setHasAcknowledged((current) => !current)}
                style={styles.acknowledgement}
              >
                <View
                  style={[
                    styles.checkbox,
                    hasAcknowledged ? styles.checkboxSelected : null,
                  ]}
                >
                  {hasAcknowledged ? (
                    <Text style={styles.checkmark}>✓</Text>
                  ) : null}
                </View>
                <Text style={styles.acknowledgementText}>
                  I understand this permanently deletes my account and saved
                  care information.
                </Text>
              </HapticButton>
            </View>
          </View>

          <HapticButton
            accessibilityRole="button"
            accessibilityState={{ disabled: !canContinue }}
            disabled={!canContinue}
            onPress={() => setIsConfirmationVisible(true)}
            style={[
              styles.reviewButton,
              !canContinue ? styles.reviewButtonDisabled : null,
            ]}
          >
            <Text style={styles.reviewButtonText}>Review account deletion</Text>
          </HapticButton>

          <Text style={styles.footerNote}>
            Deleting MyDocDay does not cancel appointments, contact providers,
            or change medication instructions.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <DeleteAccountConfirmationModal
        isDeleting={deleteAccountMutation.isPending}
        onClose={() => setIsConfirmationVisible(false)}
        onConfirm={confirmDeletion}
        visible={isConfirmationVisible}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#f4f7fa", flex: 1 },
  keyboardView: { flex: 1 },
  content: {
    gap: 24,
    paddingBottom: 120,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  header: { gap: 7 },
  eyebrow: {
    color: "#d24747",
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
  warningCard: {
    alignItems: "flex-start",
    backgroundColor: "#fff7f7",
    borderColor: "rgba(210, 71, 71, 0.26)",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    padding: 16,
  },
  warningMark: {
    alignItems: "center",
    backgroundColor: "#ffe2e2",
    borderRadius: 8,
    height: 38,
    justifyContent: "center",
    marginRight: 12,
    width: 38,
  },
  warningMarkText: {
    color: "#d24747",
    fontFamily: fonts.heading,
    fontSize: 21,
    fontWeight: fontWeights.bold,
  },
  warningCopy: { flex: 1 },
  warningTitle: {
    color: "#a52e2e",
    fontFamily: fonts.heading,
    fontSize: 15,
    fontWeight: fontWeights.bold,
  },
  warningText: {
    color: "#734848",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  section: { gap: 10 },
  sectionTitle: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
    textTransform: "uppercase",
  },
  dataCard: {
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.08)",
    borderRadius: 8,
    borderWidth: 1,
    overflow: "hidden",
  },
  dataRow: {
    alignItems: "center",
    flexDirection: "row",
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  dataRowBorder: {
    borderBottomColor: "rgba(31, 53, 87, 0.08)",
    borderBottomWidth: 1,
  },
  dataDot: {
    backgroundColor: "#d24747",
    borderRadius: 3,
    height: 6,
    marginRight: 12,
    width: 6,
  },
  dataText: {
    color: "#536173",
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  formCard: {
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.08)",
    borderRadius: 8,
    borderWidth: 1,
    padding: 16,
  },
  label: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  fieldHelp: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  fieldError: {
    color: "#b73737",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
  },
  passwordField: {
    alignItems: "center",
    borderColor: "rgba(31, 53, 87, 0.2)",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    marginTop: 12,
    minHeight: 50,
  },
  input: {
    color: colors.primary,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  visibilityButton: {
    alignItems: "center",
    alignSelf: "stretch",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  visibilityText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.bold,
  },
  acknowledgement: {
    alignItems: "flex-start",
    flexDirection: "row",
    marginTop: 18,
  },
  checkbox: {
    alignItems: "center",
    borderColor: "#9da9b9",
    borderRadius: 5,
    borderWidth: 1.5,
    height: 22,
    justifyContent: "center",
    marginRight: 10,
    marginTop: 1,
    width: 22,
  },
  checkboxSelected: {
    backgroundColor: "#d24747",
    borderColor: "#d24747",
  },
  checkmark: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.bold,
  },
  acknowledgementText: {
    color: "#536173",
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  reviewButton: {
    alignItems: "center",
    backgroundColor: "#d24747",
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: 16,
  },
  reviewButtonDisabled: { opacity: 0.42 },
  reviewButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.bold,
  },
  footerNote: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 17,
    paddingHorizontal: 8,
    textAlign: "center",
  },
});
