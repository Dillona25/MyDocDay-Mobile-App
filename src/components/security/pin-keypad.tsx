import { HapticButton } from "@/components/common/HapticButton";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { StyleSheet, Text, View } from "react-native";

const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function PinKeypad({
  error,
  onChange,
  subtitle,
  title,
  value,
}: {
  error?: string;
  onChange: (value: string) => void;
  subtitle: string;
  title: string;
  value: string;
}) {
  function addDigit(digit: string) {
    if (value.length < 5) onChange(`${value}${digit}`);
  }

  return (
    <View style={styles.container}>
      <View style={styles.heading}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

      <View accessibilityLabel={`${value.length} of 5 digits entered`} style={styles.dots}>
        {Array.from({ length: 5 }, (_, index) => (
          <View
            key={index}
            style={[styles.dot, index < value.length ? styles.dotFilled : null]}
          />
        ))}
      </View>

      <Text accessibilityLiveRegion="polite" style={styles.error}>
        {error || " "}
      </Text>

      <View style={styles.keypad}>
        {digits.map((digit) => (
          <HapticButton
            accessibilityLabel={digit}
            accessibilityRole="button"
            key={digit}
            onPress={() => addDigit(digit)}
            style={styles.key}
          >
            <Text style={styles.keyText}>{digit}</Text>
          </HapticButton>
        ))}
        <View style={styles.keySpacer} />
        <HapticButton
          accessibilityLabel="0"
          accessibilityRole="button"
          onPress={() => addDigit("0")}
          style={styles.key}
        >
          <Text style={styles.keyText}>0</Text>
        </HapticButton>
        <HapticButton
          accessibilityLabel="Delete last digit"
          accessibilityRole="button"
          disabled={value.length === 0}
          onPress={() => onChange(value.slice(0, -1))}
          style={styles.keySpacer}
        >
          <Text style={styles.deleteText}>Delete</Text>
        </HapticButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", width: "100%" },
  heading: { alignItems: "center", gap: 7, paddingHorizontal: 20 },
  title: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 24,
    fontWeight: fontWeights.bold,
    textAlign: "center",
  },
  subtitle: {
    color: "#687588",
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  dots: { flexDirection: "row", gap: 14, marginTop: 28 },
  dot: {
    borderColor: "rgba(31, 53, 87, 0.3)",
    borderRadius: 8,
    borderWidth: 1,
    height: 14,
    width: 14,
  },
  dotFilled: { backgroundColor: colors.primary, borderColor: colors.primary },
  error: {
    color: "#d24747",
    fontFamily: fonts.body,
    fontSize: 12,
    marginTop: 12,
    minHeight: 18,
  },
  keypad: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    justifyContent: "center",
    marginTop: 8,
    maxWidth: 260,
  },
  key: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.13)",
    borderRadius: 31,
    borderWidth: 1,
    height: 62,
    justifyContent: "center",
    width: 62,
  },
  keySpacer: {
    alignItems: "center",
    height: 62,
    justifyContent: "center",
    width: 62,
  },
  keyText: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 21,
    fontWeight: fontWeights.semibold,
  },
  deleteText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
  },
});
