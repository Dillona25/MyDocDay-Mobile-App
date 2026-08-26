import { HapticButton } from "@/components/common/HapticButton";
import { getAppointmentReviewAssignee } from "@/components/appointments/appointment-review-assignee";
import { useAppointmentReviews } from "@/hooks/useAppointmentReviews";
import { useAuth } from "@/store/auth/AuthContext";
import { useCareScope } from "@/store/care-scope/CareScopeContext";
import { borderPrimary } from "@/theme/borders";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import { Image } from "expo-image";
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

export function AppointmentReviewBanner() {
  const { reviews: allReviews, isLoading } = useAppointmentReviews();
  const { user } = useAuth();
  const { matchesCareMember } = useCareScope();
  const reviews = allReviews.filter((review) =>
    matchesCareMember(review.careMemberId),
  );

  if (isLoading || reviews.length === 0) return null;

  const visitLabel = reviews.length === 1 ? "visit" : "visits";
  const singleReview = reviews.length === 1 ? reviews[0] : null;
  const reviewSubject = singleReview
    ? getAppointmentReviewAssignee(
        singleReview.careMemberId,
        singleReview.careMemberName,
        user?.firstName,
      ).sentencePossessive
    : null;

  return (
    <HapticButton
      accessibilityLabel={`Follow up on ${reviews.length} recent ${visitLabel}`}
      onPress={() => router.push("/appointments/reviews")}
      style={styles.card}
    >
      <View style={styles.iconFrame}>
        <Image
          contentFit="contain"
          source={require("../../assets/calendar-solid-full.svg")}
          style={styles.icon}
        />
      </View>
      <View style={styles.copy}>
        <Text style={styles.eyebrow}>Follow-up needed</Text>
        <Text style={styles.title}>
          {singleReview
            ? `${reviewSubject} recent visit may need action`
            : `${reviews.length} recent ${visitLabel} may need action`}
        </Text>
        <Text style={styles.description}>
          Add action items or confirm there is nothing left to do.
        </Text>
      </View>
      <Text aria-hidden style={styles.arrow}>→</Text>
    </HapticButton>
  );
}

const styles = StyleSheet.create({
  card: {
    ...borderPrimary,
    alignItems: "center",
    backgroundColor: "#fff8e7",
    borderColor: "#e2b84b",
    borderRadius: 8,
    elevation: 2,
    flexDirection: "row",
    gap: 12,
    padding: 15,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
  },
  iconFrame: {
    alignItems: "center",
    backgroundColor: "#f8e3aa",
    borderRadius: 8,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  icon: {
    height: 21,
    tintColor: "#94620b",
    width: 21,
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    color: "#94620b",
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  title: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 16,
    fontWeight: fontWeights.semibold,
    marginTop: 2,
  },
  description: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  arrow: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 20,
  },
});
