import { AddFlowScreen } from "@/components/addition/add-flow-screen";
import { borderPrimary } from "@/theme/borders";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { StyleSheet, Text, View } from "react-native";

export default function AddMedicationScreen() {
  return (
    <AddFlowScreen
      description="Record a medication and choose the cadence MyDocDay will use for reminders."
      eyebrow="Medications"
      title="Add Medication"
    >
      <View style={styles.placeholder}>
        <Text style={styles.placeholderTitle}>Medication setup is next</Text>
        <Text style={styles.placeholderText}>
          This dedicated screen is ready for the medication details, cadence,
          and reminder flow. No medication information is being saved yet.
        </Text>
        <Text style={styles.safetyText}>
          MyDocDay will use only the schedule entered by the user and will not
          recommend medication or dosage instructions.
        </Text>
      </View>
    </AddFlowScreen>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    ...borderPrimary,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    gap: 10,
    padding: 20,
  },
  placeholderTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 19,
    fontWeight: fontWeights.semibold,
  },
  placeholderText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
  safetyText: {
    backgroundColor: "rgba(28, 184, 178, 0.09)",
    borderRadius: 8,
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
    padding: 12,
  },
});
