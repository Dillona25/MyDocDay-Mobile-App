import { HapticButton } from "@/components/common/HapticButton";
import { borderPrimary } from "@/theme/borders";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { Image, type ImageSource } from "expo-image";
import { router, type Href } from "expo-router";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

type AdditionOption = {
  description: string;
  eyebrow: string;
  href: Href;
  icon: ImageSource;
  title: string;
};

const additionOptions: AdditionOption[] = [
  {
    description: "Save a doctor or clinic and keep their care details together.",
    eyebrow: "Care team",
    href: "/addition/provider",
    icon: require("../../../assets/user-doctor-solid-full.svg"),
    title: "Add Provider",
  },
  {
    description: "Schedule an upcoming visit for you or a family member.",
    eyebrow: "Appointments",
    href: "/addition/appointment",
    icon: require("../../../assets/calendar-solid-full.svg"),
    title: "Add Appointment",
  },
  {
    description: "Record a medication and the reminder cadence you choose.",
    eyebrow: "Medications",
    href: "/addition/medication",
    icon: require("../../../assets/pills-solid-full.svg"),
    title: "Add Medication",
  },
  {
    description: "Create an action item that helps keep care on track.",
    eyebrow: "Health reminders",
    href: "/addition/reminder",
    icon: require("../../../assets/bell-solid-full.svg"),
    title: "Add Health Reminder",
  },
];

export default function AddScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Add to MyDocDay</Text>
          <Text style={styles.title}>What would you like to add?</Text>
          <Text style={styles.description}>
            Choose an item to keep your care organized.
          </Text>
        </View>

        <View style={styles.cardList}>
          {additionOptions.map((option) => (
            <AdditionCard key={option.title} option={option} />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function AdditionCard({ option }: { option: AdditionOption }) {
  return (
    <HapticButton
      accessibilityHint={`Opens the ${option.title.toLowerCase()} form`}
      accessibilityLabel={option.title}
      accessibilityRole="button"
      onPress={() => router.push(option.href)}
      style={({ pressed }) => [
        styles.card,
        pressed ? styles.cardPressed : null,
      ]}
    >
      <View style={styles.iconFrame}>
        <Image
          accessibilityIgnoresInvertColors
          contentFit="contain"
          source={option.icon}
          style={styles.icon}
        />
      </View>

      <View style={styles.cardCopy}>
        <Text style={styles.cardEyebrow}>{option.eyebrow}</Text>
        <Text style={styles.cardTitle}>{option.title}</Text>
        <Text style={styles.cardDescription}>{option.description}</Text>
      </View>

      <Text aria-hidden style={styles.arrow}>
        ›
      </Text>
    </HapticButton>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: "#f4f7fa",
    flex: 1,
  },
  content: {
    gap: 24,
    padding: 24,
    paddingBottom: 120,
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
  description: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
  cardList: {
    gap: 14,
  },
  card: {
    ...borderPrimary,
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 12,
    elevation: 2,
    flexDirection: "row",
    gap: 14,
    minHeight: 128,
    padding: 18,
    shadowColor: colors.primary,
    shadowOffset: { height: 6, width: 0 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
  },
  cardPressed: {
    backgroundColor: "#f8fbfc",
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  iconFrame: {
    alignItems: "center",
    backgroundColor: "rgba(28, 184, 178, 0.12)",
    borderRadius: 12,
    height: 52,
    justifyContent: "center",
    width: 52,
  },
  icon: {
    height: 26,
    tintColor: colors.secondary,
    width: 26,
  },
  cardCopy: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  cardEyebrow: {
    color: colors.secondary,
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.bold,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  cardTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 19,
    fontWeight: fontWeights.semibold,
  },
  cardDescription: {
    color: "#647286",
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  arrow: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 30,
    lineHeight: 32,
  },
});
