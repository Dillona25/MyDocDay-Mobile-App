import { HapticButton } from "@/components/common/HapticButton";
import { borderPrimary } from "@/theme/borders";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type {
  MedicationLogEntry,
  MedicationLogEntryType,
} from "@/types/medication-log";
import { StyleSheet, Text, View } from "react-native";

const entryTypeLabels: Record<MedicationLogEntryType, string> = {
  observation: "Symptom or observation",
  note: "General note",
  provider_question: "Question for provider",
};

export function MedicationLogEntryCard({
  entry,
  onDelete,
  onEdit,
}: {
  entry: MedicationLogEntry;
  onDelete?: () => void;
  onEdit?: () => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.metaRow}>
        <View style={styles.badgeRow}>
          <View style={styles.typeBadge}>
            <Text style={styles.typeText}>{entryTypeLabels[entry.entryType]}</Text>
          </View>
          {entry.careTaskId ? (
            <View style={styles.actionBadge}>
              <Text style={styles.actionBadgeText}>Health Action created</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.timestamp}>{formatLogTimestamp(entry.occurredAt)}</Text>
      </View>
      <Text style={styles.description}>{entry.description}</Text>
      {onEdit || onDelete ? (
        <View style={styles.actions}>
          {onEdit ? (
            <HapticButton onPress={onEdit} style={styles.editButton}>
              <Text style={styles.editText}>Edit</Text>
            </HapticButton>
          ) : null}
          {onDelete ? (
            <HapticButton onPress={onDelete} style={styles.deleteButton}>
              <Text style={styles.deleteText}>Delete</Text>
            </HapticButton>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export function formatLogTimestamp(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

const styles = StyleSheet.create({
  card: {
    ...borderPrimary,
    backgroundColor: "#ffffff",
    borderRadius: 10,
    gap: 10,
    padding: 15,
  },
  metaRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "space-between",
  },
  badgeRow: { flexDirection: "row", flexShrink: 1, flexWrap: "wrap", gap: 6 },
  typeBadge: {
    backgroundColor: "#eef2f6",
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  typeText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.bold,
  },
  actionBadge: {
    backgroundColor: "rgba(28, 184, 178, 0.12)",
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  actionBadgeText: {
    color: "#39716f",
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.bold,
  },
  timestamp: {
    color: "#6b788a",
    fontFamily: fonts.body,
    fontSize: 11,
  },
  description: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
  actions: {
    borderTopColor: "rgba(31, 53, 87, 0.09)",
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 8,
    justifyContent: "flex-end",
    paddingTop: 10,
  },
  editButton: { paddingHorizontal: 10, paddingVertical: 5 },
  editText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.bold,
  },
  deleteButton: { paddingHorizontal: 10, paddingVertical: 5 },
  deleteText: {
    color: "#d24747",
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.bold,
  },
});
