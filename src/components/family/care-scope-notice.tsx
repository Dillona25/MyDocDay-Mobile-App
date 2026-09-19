import { useCareScope } from "@/store/care-scope/CareScopeContext";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { StyleSheet, Text, View } from "react-native";

// Keeps the app-wide family filter visible wherever it hides overview content.
export function CareScopeNotice() {
  const { careMembers, label, scope } = useCareScope();

  if (
    scope.type === "all" ||
    (scope.type === "member" &&
      !careMembers.some((member) => member.id === scope.careMemberId))
  ) {
    return null;
  }

  return (
    <View style={styles.notice}>
      <Text style={styles.title}>Showing care for {label} only</Text>
      <Text style={styles.description}>Change your family view in Settings.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    backgroundColor: "#eaf5f6",
    borderColor: "#c9e5e6",
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  title: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.bold,
  },
  description: {
    color: "#526783",
    fontFamily: fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
});
