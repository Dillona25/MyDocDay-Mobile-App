import { HapticButton } from "@/components/common/HapticButton";
import {
  formatMedicationSchedule,
  getMedicationEndDateNotice,
} from "@/components/medications/medication-display";
import { useMedicationOrder } from "@/hooks/useMedicationOrder";
import { useMedications } from "@/hooks/useMedications";
import { useAuth } from "@/store/auth/AuthContext";
import { useCareScope } from "@/store/care-scope/CareScopeContext";
import { borderPrimary } from "@/theme/borders";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

const maximumVisibleMedications = 2;

export function MedicationWidget() {
  const { user } = useAuth();
  const { matchesCareMember } = useCareScope();
  const { error, isLoading, medications, refreshMedications } =
    useMedications();
  const medicationIds = useMemo(
    () => medications.map((medication) => medication.id),
    [medications],
  );
  const { isLoading: isOrderLoading, order } =
    useMedicationOrder(medicationIds);
  const medicationById = useMemo(
    () => new Map(medications.map((medication) => [medication.id, medication])),
    [medications],
  );
  const activeMedications = order
    .map((id) => medicationById.get(id))
    .filter((medication) => medication !== undefined)
    .filter(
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
          <Text style={styles.summary}>
            {isLoading || isOrderLoading
              ? "Loading..."
              : `${activeMedications.length} active`}
          </Text>
        </View>
      </View>

      {isLoading || isOrderLoading ? (
        <View style={styles.loadingState}>
          <ActivityIndicator color={colors.secondary} />
          <Text style={styles.emptyText}>Loading medications...</Text>
        </View>
      ) : error ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Medications unavailable</Text>
          <Text style={styles.emptyText}>{error}</Text>
          <HapticButton
            onPress={() => void refreshMedications()}
            style={styles.retryButton}
          >
            <Text style={styles.retryButtonText}>Try Again</Text>
          </HapticButton>
        </View>
      ) : visibleMedications.length > 0 ? (
        <View style={styles.list}>
          {visibleMedications.map((medication) => (
            <HapticButton
              accessibilityHint="Opens medication details"
              accessibilityRole="button"
              key={medication.id}
              onPress={() =>
                router.push(
                  `/medications/${medication.id}` as Href,
                )
              }
              style={styles.row}
            >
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
                  {formatMedicationSchedule(
                    medication.schedule,
                    medication.startDate,
                  )}
                </Text>
                {getMedicationEndDateNotice(medication) ? (
                  <Text numberOfLines={1} style={styles.endDateRowText}>
                    {getMedicationEndDateNotice(medication)}
                  </Text>
                ) : null}
                <Text style={styles.person}>
                  For {medication.careMember?.firstName || user?.firstName || "Account owner"}
                </Text>
              </View>
            </HapticButton>
          ))}
        </View>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No active medications</Text>
          <Text style={styles.emptyText}>
            Add a medication to keep its details organized.
          </Text>
        </View>
      )}

      <HapticButton
        accessibilityLabel="View all medications"
        accessibilityRole="button"
        onPress={() => router.push("/medications")}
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
  endDateRowText: {
    color: "#805b1e",
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
    marginTop: 3,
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
  loadingState: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 26,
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
  retryButton: {
    borderColor: colors.primary,
    borderRadius: 7,
    borderWidth: 1,
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  retryButtonText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.semibold,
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
