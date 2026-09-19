import { getMedicationEndDateNotice } from "@/components/medications/medication-display";
import { fonts, fontWeights } from "@/theme/fonts";
import type { MedicationUiModel } from "@/types/medication";
import { StyleSheet, Text } from "react-native";

export function MedicationEndDateNotice({
  medication,
}: {
  medication: Pick<MedicationUiModel, "endDate" | "status">;
}) {
  const label = getMedicationEndDateNotice(medication);
  if (!label) return null;

  return <Text style={styles.text}>{label}</Text>;
}

const styles = StyleSheet.create({
  text: {
    color: "#805b1e",
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.semibold,
  },
});
