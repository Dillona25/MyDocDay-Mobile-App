import { HapticButton } from "@/components/common/HapticButton";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

type CareTaskCardProps = {
  title: string;
  dueDate: string;
  dueLabel: string;
  notes?: string;
  dueTone: "safe" | "warning" | "urgent";
  isCompleted?: boolean;
  isCompleting?: boolean;
  onComplete?: () => void;
  onPress?: () => void;
  timeLabel?: string;
};

export function CareTaskCard({
  title,
  dueDate,
  dueLabel,
  notes,
  dueTone,
  isCompleted = false,
  isCompleting = false,
  onComplete,
  onPress,
  timeLabel,
}: CareTaskCardProps) {
  const [year, month, day] = dueDate.slice(0, 10).split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    <HapticButton
      accessibilityLabel={`View ${title} reminder`}
      accessibilityRole="button"
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        dueTone === "safe" ? styles.cardSafe : null,
        dueTone === "warning" ? styles.cardWarning : null,
        dueTone === "urgent" ? styles.cardUrgent : null,
        pressed ? styles.cardPressed : null,
      ]}
    >
      <HapticButton
        accessibilityLabel={
          isCompleted ? `${title} is complete` : `Mark ${title} complete`
        }
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isCompleted }}
        disabled={isCompleted || !onComplete || isCompleting}
        onPress={(event) => {
          event.stopPropagation();
          onComplete?.();
        }}
        style={[
          styles.completionButton,
          isCompleted ? styles.completionButtonComplete : null,
          isCompleting ? styles.completionButtonPending : null,
        ]}
      >
        {isCompleted ? (
          <Text style={styles.completionCheck}>✓</Text>
        ) : (
          <View
            style={[
              styles.completionDot,
              isCompleting ? styles.completionDotPending : null,
            ]}
          />
        )}
      </HapticButton>

      <View style={styles.dateBlock}>
        <Text style={styles.dateMonth}>
          {date.toLocaleDateString("en-US", { month: "short" })}
        </Text>
        <Text style={styles.dateDay}>{day}</Text>
        <Text style={styles.dateYear}>{year}</Text>
      </View>

      <View style={styles.content}>
        <Text ellipsizeMode="tail" numberOfLines={1} style={styles.title}>
          {title}
        </Text>

        {notes ? (
          <Text ellipsizeMode="tail" numberOfLines={2} style={styles.notes}>
            {notes}
          </Text>
        ) : null}

        <View style={styles.dueRow}>
          {timeLabel ? (
            <View style={styles.timeRow}>
              <Image
                contentFit="contain"
                source={require("../../assets/calendar-solid-full.svg")}
                style={styles.metaIcon}
              />
              <Text style={styles.metaText}>{timeLabel}</Text>
            </View>
          ) : null}
          <View
            style={[
              styles.dueBadge,
              dueTone === "safe" ? styles.dueBadgeSafe : null,
              dueTone === "warning" ? styles.dueBadgeWarning : null,
              dueTone === "urgent" ? styles.dueBadgeUrgent : null,
            ]}
          >
            <Text
              style={[
                styles.dueText,
                dueTone === "safe" ? styles.dueTextSafe : null,
                dueTone === "warning" ? styles.dueTextWarning : null,
                dueTone === "urgent" ? styles.dueTextUrgent : null,
              ]}
            >
              {dueLabel}
            </Text>
          </View>
        </View>
      </View>
    </HapticButton>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "flex-start",
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.12)",
    borderLeftColor: colors.secondary,
    borderLeftWidth: 3,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    padding: 15,
  },
  cardUrgent: {
    borderLeftColor: "#c94b4b",
  },
  cardSafe: {
    borderLeftColor: "#2f7d57",
  },
  cardWarning: {
    borderLeftColor: "#c48b17",
  },
  cardPressed: {
    opacity: 0.82,
  },
  completionButton: {
    alignItems: "center",
    borderColor: "#9ba8b9",
    borderRadius: 12,
    borderWidth: 2,
    height: 24,
    justifyContent: "center",
    marginTop: 2,
    width: 24,
  },
  completionButtonPending: {
    opacity: 0.45,
  },
  completionButtonComplete: {
    backgroundColor: "#2f7d57",
    borderColor: "#2f7d57",
  },
  completionCheck: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.bold,
    lineHeight: 15,
  },
  completionDot: {
    backgroundColor: "transparent",
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  completionDotPending: {
    backgroundColor: colors.secondary,
  },
  dateBlock: {
    alignSelf: "flex-start",
    alignItems: "center",
    backgroundColor: "#f4f7fa",
    borderColor: "rgba(31, 53, 87, 0.1)",
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: "center",
    height: 62,
    width: 48,
  },
  dateMonth: {
    color: colors.secondary,
    fontFamily: fonts.body,
    fontSize: 9,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  dateDay: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 19,
    fontWeight: fontWeights.bold,
    lineHeight: 22,
  },
  dateYear: {
    color: "#7b8798",
    fontFamily: fonts.body,
    fontSize: 8,
    fontWeight: fontWeights.medium,
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 15,
    fontWeight: fontWeights.semibold,
    lineHeight: 21,
  },
  dueBadge: {
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  dueBadgeSafe: {
    backgroundColor: "rgba(47, 125, 87, 0.13)",
  },
  dueBadgeWarning: {
    backgroundColor: "rgba(196, 139, 23, 0.14)",
  },
  dueBadgeUrgent: {
    backgroundColor: "rgba(201, 75, 75, 0.12)",
  },
  dueText: {
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.bold,
  },
  dueTextSafe: {
    color: "#2f7d57",
  },
  dueTextWarning: {
    color: "#9a6a0d",
  },
  dueTextUrgent: {
    color: "#b53e3e",
  },
  notes: {
    color: "#677488",
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  dueRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  timeRow: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 6,
  },
  metaIcon: {
    height: 12,
    tintColor: "#7b8798",
    width: 12,
  },
  metaText: {
    color: "#7b8798",
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.medium,
  },
});
