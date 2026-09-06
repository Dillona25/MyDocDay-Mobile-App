import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import { PinKeypad } from "@/components/security/pin-keypad";
import { useToast } from "@/store/ToastContext";
import { useAppLock } from "@/store/app-lock/AppLockContext";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { useCallback, useEffect, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";

type PinFlow =
  | "create"
  | "confirm-create"
  | "verify-change"
  | "create-change"
  | "confirm-change"
  | "disable";

export default function AppLockSettingsScreen() {
  const {
    changePin,
    disableAppLock,
    enableAppLock,
    isEnabled,
    verifyPin,
  } = useAppLock();
  const { showToast } = useToast();
  const [flow, setFlow] = useState<PinFlow | null>(null);
  const [pin, setPin] = useState("");
  const [pendingPin, setPendingPin] = useState("");
  const [verifiedPin, setVerifiedPin] = useState("");
  const [error, setError] = useState("");

  const finishFlow = useCallback(
    (message: string) => {
      setFlow(null);
      setPin("");
      setPendingPin("");
      setVerifiedPin("");
      setError("");
      showToast(message, "success");
    },
    [showToast],
  );

  useEffect(() => {
    if (!flow || pin.length !== 5) return;

    let isCurrent = true;

    async function continueFlow() {
      if (flow === "create") {
        setPendingPin(pin);
        setPin("");
        setFlow("confirm-create");
        return;
      }

      if (flow === "confirm-create") {
        if (pin !== pendingPin) {
          setError("The PINs did not match. Try again.");
          setPin("");
          return;
        }

        await enableAppLock(pin);
        if (!isCurrent) return;
        finishFlow("App lock turned on");
        return;
      }

      if (flow === "verify-change") {
        if (!(await verifyPin(pin))) {
          if (!isCurrent) return;
          setError("That PIN is not correct.");
          setPin("");
          return;
        }

        if (!isCurrent) return;
        setVerifiedPin(pin);
        setPin("");
        setFlow("create-change");
        return;
      }

      if (flow === "create-change") {
        setPendingPin(pin);
        setPin("");
        setFlow("confirm-change");
        return;
      }

      if (flow === "confirm-change") {
        if (pin !== pendingPin) {
          setError("The PINs did not match. Try again.");
          setPin("");
          return;
        }

        const changed = await changePin(verifiedPin, pin);
        if (!isCurrent) return;
        if (!changed) {
          setError("Your current PIN could not be verified.");
          setPin("");
          return;
        }
        finishFlow("App lock PIN changed");
        return;
      }

      if (!(await disableAppLock(pin))) {
        if (!isCurrent) return;
        setError("That PIN is not correct.");
        setPin("");
        return;
      }

      if (isCurrent) finishFlow("App lock turned off");
    }

    void continueFlow().catch(() => {
      if (!isCurrent) return;
      setError("Unable to update app lock. Please try again.");
      setPin("");
    });

    return () => {
      isCurrent = false;
    };
  }, [
    changePin,
    disableAppLock,
    enableAppLock,
    finishFlow,
    flow,
    pendingPin,
    pin,
    verifiedPin,
    verifyPin,
  ]);

  function cancelFlow() {
    setFlow(null);
    setPin("");
    setPendingPin("");
    setVerifiedPin("");
    setError("");
  }

  const prompt = getPrompt(flow);

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <BackButton href="/settings" navigationMode="navigate" />

        {flow && prompt ? (
          <View style={styles.pinFlow}>
            <PinKeypad
              error={error}
              onChange={(value) => {
                setError("");
                setPin(value);
              }}
              subtitle={prompt.subtitle}
              title={prompt.title}
              value={pin}
            />
            <HapticButton onPress={cancelFlow} style={styles.cancelButton}>
              <Text style={styles.cancelText}>Cancel</Text>
            </HapticButton>
          </View>
        ) : (
          <>
            <View style={styles.header}>
              <Text style={styles.eyebrow}>Privacy</Text>
              <Text style={styles.title}>App lock</Text>
              <Text style={styles.subtitle}>
                Require a five-digit PIN whenever MyDocDay is reopened.
              </Text>
            </View>

            <View style={styles.statusCard}>
              <View style={styles.statusHeader}>
                <View
                  style={[
                    styles.statusDot,
                    isEnabled ? styles.statusDotEnabled : null,
                  ]}
                />
                <Text style={styles.statusTitle}>
                  App lock is {isEnabled ? "on" : "off"}
                </Text>
              </View>
              <Text style={styles.statusDescription}>
                {isEnabled
                  ? "Your PIN is stored securely on this device."
                  : "Anyone who can open your phone can currently open MyDocDay."}
              </Text>
            </View>

            {isEnabled ? (
              <View style={styles.actions}>
                <HapticButton
                  onPress={() => setFlow("verify-change")}
                  style={styles.primaryButton}
                >
                  <Text style={styles.primaryButtonText}>Change PIN</Text>
                </HapticButton>
                <HapticButton
                  onPress={() => setFlow("disable")}
                  style={styles.dangerButton}
                >
                  <Text style={styles.dangerButtonText}>Turn off app lock</Text>
                </HapticButton>
              </View>
            ) : (
              <HapticButton
                onPress={() => setFlow("create")}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>Set up app lock</Text>
              </HapticButton>
            )}

            <View style={styles.note}>
              <Text style={styles.noteTitle}>Keep your PIN safe</Text>
              <Text style={styles.noteText}>
                MyDocDay cannot recover a PIN stored only on this device. If you
                forget it, you will need to log out and create a new one.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function getPrompt(flow: PinFlow | null) {
  if (flow === "create" || flow === "create-change") {
    return {
      title: "Create a five-digit PIN",
      subtitle: "Choose a PIN you can remember but others cannot easily guess.",
    };
  }
  if (flow === "confirm-create" || flow === "confirm-change") {
    return {
      title: "Confirm your PIN",
      subtitle: "Enter the same five digits again.",
    };
  }
  if (flow === "verify-change") {
    return {
      title: "Enter your current PIN",
      subtitle: "Confirm your existing PIN before choosing a new one.",
    };
  }
  if (flow === "disable") {
    return {
      title: "Turn off app lock",
      subtitle: "Enter your current PIN to remove app lock from this device.",
    };
  }
  return null;
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#f4f7fa", flex: 1 },
  content: {
    gap: 24,
    minHeight: "100%",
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
  statusCard: {
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.09)",
    borderRadius: 8,
    borderWidth: 1,
    gap: 9,
    padding: 18,
  },
  statusHeader: { alignItems: "center", flexDirection: "row", gap: 9 },
  statusDot: { backgroundColor: "#9aa5b4", borderRadius: 6, height: 10, width: 10 },
  statusDotEnabled: { backgroundColor: colors.secondary },
  statusTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 17,
    fontWeight: fontWeights.semibold,
  },
  statusDescription: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  actions: { gap: 10 },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 50,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  dangerButton: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: "rgba(210, 71, 71, 0.55)",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 50,
  },
  dangerButtonText: {
    color: "#d24747",
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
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
  pinFlow: { alignItems: "center", flex: 1, paddingTop: 8 },
  cancelButton: { marginTop: 24, padding: 10 },
  cancelText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
});
