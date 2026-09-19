import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import { useToast } from "@/store/ToastContext";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import * as Linking from "expo-linking";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const contactEmail = "contact@mydocday.com";
const contactUrl = `mailto:${contactEmail}?subject=${encodeURIComponent(
  "MyDocDay Support",
)}`;
export default function ContactScreen() {
  const { showToast } = useToast();

  async function openEmailApp() {
    try {
      await Linking.openURL(contactUrl);
    } catch {
      showToast(
        `Unable to open your email app. Email us at ${contactEmail}.`,
        "error",
      );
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
          <Text style={styles.eyebrow}>Support</Text>
          <Text style={styles.title}>Contact MyDocDay</Text>
          <Text style={styles.subtitle}>
            Questions, feedback, or something not working as expected? Send us
            a message and we&apos;ll help point you in the right direction.
          </Text>
        </View>

        <View style={styles.contactCard}>
          <View style={styles.contactCopy}>
            <Text style={styles.cardLabel}>Email support</Text>
            <Text selectable style={styles.email}>
              {contactEmail}
            </Text>
            <Text style={styles.cardDescription}>
              Your device will open its default email app with a MyDocDay
              support subject already added.
            </Text>
          </View>

          <HapticButton
            accessibilityLabel={`Email MyDocDay support at ${contactEmail}`}
            accessibilityRole="link"
            onPress={() => void openEmailApp()}
            style={styles.emailButton}
          >
            <Text style={styles.emailButtonText}>Email MyDocDay</Text>
          </HapticButton>
        </View>

        <View style={styles.privacyNote}>
          <Text style={styles.noteTitle}>Protect your information</Text>
          <Text style={styles.noteText}>
            Please do not include medication names, appointment details, or
            other sensitive health information in a support email.
          </Text>
        </View>

        <View style={styles.supportBoundary}>
          <Text style={styles.boundaryTitle}>Care and emergencies</Text>
          <Text style={styles.boundaryText}>
            MyDocDay support cannot provide medical advice or emergency help.
            Contact a qualified healthcare professional for medical questions
            and local emergency services for urgent assistance.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: "#f4f7fa",
    flex: 1,
  },
  content: {
    gap: 24,
    paddingBottom: 120,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  header: {
    gap: 8,
  },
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
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
  contactCard: {
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.1)",
    borderRadius: 8,
    borderWidth: 1,
    gap: 20,
    padding: 18,
  },
  contactCopy: {
    gap: 6,
  },
  cardLabel: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
    textTransform: "uppercase",
  },
  email: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 20,
    fontWeight: fontWeights.semibold,
  },
  cardDescription: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  emailButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 20,
  },
  emailButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.bold,
  },
  privacyNote: {
    borderLeftColor: colors.secondary,
    borderLeftWidth: 3,
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  noteTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  noteText: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  supportBoundary: {
    borderTopColor: "rgba(31, 53, 87, 0.12)",
    borderTopWidth: 1,
    gap: 6,
    paddingTop: 20,
  },
  boundaryTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  boundaryText: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
});
