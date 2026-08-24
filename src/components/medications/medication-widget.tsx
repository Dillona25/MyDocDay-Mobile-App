import { HapticButton } from "@/components/common/HapticButton";
import { formatMedicationSchedule } from "@/components/medications/medication-display";
import { useMedicationUiPreview } from "@/hooks/useMedicationUiPreview";
import { useAuth } from "@/store/auth/AuthContext";
import { useCareScope } from "@/store/care-scope/CareScopeContext";
import { borderPrimary } from "@/theme/borders";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { Image } from "expo-image";
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

const maximumVisibleMedications = 2;

export function MedicationWidget() {
  const { user } = useAuth();
  const { matchesCareMember } = useCareScope();
  const { medications } = useMedicationUiPreview();
  const activeMedications = medications.filter(
    (medication) =>
      medication.status === "active" &&
      matchesCareMember(medication.careMemberId),
  );
  const visibleMedications = activeMedications.slice(
    0,
    maximumVisibleMedications,
  );

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Medications</Text>
          <Text style={styles.summary}>{activeMedications.length} active</Text>
        </View>
      </View>

      {visibleMedications.length > 0 ? (
        <View style={styles.list}>
          {visibleMedications.map((medication) => (
            <View key={medication.id} style={styles.row}>
              <View style={styles.iconFrame}>
                <Image
                  contentFit="contain"
                  source={require("../../assets/pills-solid-full.svg")}
                  style={styles.icon}
                />
              </View>
              <View style={styles.rowCopy}>
                <Text numberOfLines={1} style={styles.medicationName}>
                  {medication.name}
                </Text>
                <Text numberOfLines={1} style={styles.schedule}>
                  {formatMedicationSchedule(medication.schedule)}
                </Text>
                <Text style={styles.person}>
                  For {medication.careMember?.firstName || user?.firstName || "Account owner"}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No active medications</Text>
          <Text style={styles.emptyText}>
            Add a medication and the reminder cadence you choose.
          </Text>
        </View>
      )}

      <HapticButton
        accessibilityLabel="View all medications"
        accessibilityRole="button"
        onPress={() => router.push("/dashboard/medications")}
        style={styles.footerButton}
      >
        <Text style={styles.footerButtonText}>View all medications</Text>
      </HapticButton>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...borderPrimary,
    backgroundColor: "#ffffff",
    borderRadius: 8,
    elevation: 3,
    padding: 18,
    shadowColor: colors.primary,
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
  },
  header: {
    alignItems: "center",
    borderBottomColor: "rgba(31, 53, 87, 0.1)",
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 14,
  },
  title: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 20,
    fontWeight: fontWeights.semibold,
  },
  summary: {
    color: "#7b8798",
    fontFamily: fonts.body,
    fontSize: 11,
    marginTop: 2,
  },
  list: {
    gap: 0,
  },
  row: {
    alignItems: "center",
    borderBottomColor: "rgba(31, 53, 87, 0.08)",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 11,
    minHeight: 76,
    paddingVertical: 12,
  },
  iconFrame: {
    alignItems: "center",
    backgroundColor: "rgba(28, 184, 178, 0.12)",
    borderRadius: 8,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  icon: {
    height: 20,
    tintColor: colors.secondary,
    width: 20,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
  },
  medicationName: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 15,
    fontWeight: fontWeights.semibold,
  },
  schedule: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  person: {
    color: "#8a96a8",
    fontFamily: fonts.body,
    fontSize: 11,
    marginTop: 2,
  },
  emptyState: {
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  emptyTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 16,
    fontWeight: fontWeights.semibold,
  },
  emptyText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
    textAlign: "center",
  },
  footerButton: {
    alignItems: "center",
    borderTopColor: "rgba(31, 53, 87, 0.12)",
    borderTopWidth: 1,
    marginTop: 14,
    paddingTop: 15,
  },
  footerButtonText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
});
