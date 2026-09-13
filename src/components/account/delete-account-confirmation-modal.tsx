import { HapticButton } from "@/components/common/HapticButton";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

export function DeleteAccountConfirmationModal({
  isDeleting,
  onClose,
  onConfirm,
  visible,
}: {
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
  visible: boolean;
}) {
  return (
    <Modal
      animationType="fade"
      onRequestClose={isDeleting ? undefined : onClose}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <Pressable
        accessibilityViewIsModal
        onPress={isDeleting ? undefined : onClose}
        style={styles.backdrop}
      >
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={styles.modal}
        >
          <View style={styles.warningMark}>
            <Text style={styles.warningMarkText}>!</Text>
          </View>
          <Text style={styles.title}>Delete your MyDocDay account?</Text>
          <Text style={styles.description}>
            Your account and the care information stored under it will be
            permanently removed. You will be signed out on every device. This
            action cannot be undone.
          </Text>

          <View style={styles.actionStack}>
            <HapticButton
              accessibilityRole="button"
              accessibilityState={{ disabled: isDeleting }}
              disabled={isDeleting}
              onPress={onConfirm}
              style={[
                styles.deleteButton,
                isDeleting ? styles.buttonDisabled : null,
              ]}
            >
              <Text style={styles.deleteButtonText}>
                {isDeleting
                  ? "Deleting account..."
                  : "Delete account permanently"}
              </Text>
            </HapticButton>
            <HapticButton
              accessibilityRole="button"
              accessibilityState={{ disabled: isDeleting }}
              disabled={isDeleting}
              onPress={onClose}
              style={[
                styles.cancelButton,
                isDeleting ? styles.buttonDisabled : null,
              ]}
            >
              <Text style={styles.cancelButtonText}>Keep my account</Text>
            </HapticButton>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    alignItems: "center",
    backgroundColor: "rgba(11, 25, 45, 0.62)",
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  modal: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 8,
    maxWidth: 420,
    padding: 24,
    width: "100%",
  },
  warningMark: {
    alignItems: "center",
    backgroundColor: "#fff1f1",
    borderRadius: 8,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  warningMarkText: {
    color: "#d24747",
    fontFamily: fonts.heading,
    fontSize: 26,
    fontWeight: fontWeights.bold,
  },
  title: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 21,
    fontWeight: fontWeights.bold,
    marginTop: 16,
    textAlign: "center",
  },
  description: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    textAlign: "center",
  },
  actionStack: {
    gap: 10,
    marginTop: 22,
    width: "100%",
  },
  deleteButton: {
    alignItems: "center",
    backgroundColor: "#d24747",
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 50,
    paddingHorizontal: 16,
  },
  deleteButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  buttonDisabled: { opacity: 0.55 },
  cancelButton: {
    alignItems: "center",
    borderColor: "rgba(31, 53, 87, 0.16)",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 48,
  },
  cancelButtonText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
});
