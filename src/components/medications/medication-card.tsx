import { formatMedicationSchedule } from "@/components/medications/medication-display";
import { borderPrimary } from "@/theme/borders";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type { MedicationUiModel } from "@/types/medication";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

export function MedicationCard({
  medication,
  ownerName,
}: {
  medication: MedicationUiModel;
  ownerName: string;
}) {
  const personName = medication.careMember?.firstName || ownerName;
  const detail = [medication.strength, medication.form]
    .filter(Boolean)
    .join(" / ");

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.iconFrame}>
          <Image
            contentFit="contain"
            source={require("../../assets/pills-solid-full.svg")}
            style={styles.icon}
          />
        </View>
        <View style={styles.headingCopy}>
          <Text numberOfLines={2} style={styles.name}>
            {medication.name}
          </Text>
          {detail ? <Text style={styles.detail}>{detail}</Text> : null}
        </View>
        <View
          style={[
            styles.statusBadge,
            medication.status === "active" ? styles.statusBadgeActive : null,
          ]}
        >
          <Text
            style={[
              styles.statusText,
              medication.status === "active" ? styles.statusTextActive : null,
            ]}
          >
            {medication.status}
          </Text>
        </View>
      </View>

      <Text style={styles.schedule}>
        {formatMedicationSchedule(medication.schedule)}
      </Text>

      <View style={styles.metadataRow}>
        <Text style={styles.metadata}>For {personName}</Text>
        {medication.providerName ? (
          <>
            <View style={styles.metadataDivider} />
            <Text numberOfLines={1} style={styles.metadata}>
              {medication.providerName}
            </Text>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...borderPrimary,
    backgroundColor: "#ffffff",
    borderRadius: 10,
    gap: 13,
    padding: 17,
  },
  headerRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
  },
  iconFrame: {
    alignItems: "center",
    backgroundColor: "rgba(28, 184, 178, 0.12)",
    borderRadius: 9,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  icon: {
    height: 22,
    tintColor: colors.secondary,
    width: 22,
  },
  headingCopy: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 17,
    fontWeight: fontWeights.semibold,
  },
  detail: {
    color: "#647286",
    fontFamily: fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  statusBadge: {
    backgroundColor: "#f1f5f9",
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  statusBadgeActive: {
    backgroundColor: "rgba(28, 184, 178, 0.12)",
  },
  statusText: {
    color: "#68778b",
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  statusTextActive: {
    color: colors.secondary,
  },
  schedule: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.medium,
    lineHeight: 20,
  },
  metadataRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  metadata: {
    color: "#7b8798",
    flexShrink: 1,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  metadataDivider: {
    backgroundColor: "#cbd5e1",
    borderRadius: 1,
    height: 3,
    width: 3,
  },
});
