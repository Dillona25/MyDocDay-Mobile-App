import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import { AppointmentReviewAssignee } from "@/components/appointments/appointment-review-assignee";
import { CareScopeSelector } from "@/components/family/care-scope-selector";
import { useAppointmentReviews } from "@/hooks/useAppointmentReviews";
import { useAuth } from "@/store/auth/AuthContext";
import { useCareScope } from "@/store/care-scope/CareScopeContext";
import { borderPrimary } from "@/theme/borders";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type { AppointmentReview } from "@/types/appointment-review";
import { router, type Href } from "expo-router";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

function formatReviewDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export default function AppointmentReviewQueueScreen() {
  const { reviews: allReviews, isLoading, error } = useAppointmentReviews();
  const { user } = useAuth();
  const { matchesCareMember } = useCareScope();
  const reviews = allReviews.filter((review) =>
    matchesCareMember(review.careMemberId),
  );

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <BackButton href="/dashboard" navigationMode="navigate" />
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Visit follow-up</Text>
          <Text style={styles.title}>Follow Up on Recent Visits</Text>
          <Text style={styles.description}>
            Capture next steps from your appointments, or confirm there is
            nothing left to do.
          </Text>
        </View>

        <View style={styles.scopeSelector}>
          <CareScopeSelector />
        </View>

        {isLoading ? (
          <View style={styles.state}>
            <ActivityIndicator color={colors.secondary} />
            <Text style={styles.stateText}>Loading recent visits...</Text>
          </View>
        ) : error ? (
          <View style={styles.state}>
            <Text style={styles.stateTitle}>Follow-ups are unavailable</Text>
            <Text style={styles.stateText}>{error}</Text>
          </View>
        ) : reviews.length === 0 ? (
          <View style={styles.state}>
            <Text style={styles.stateTitle}>You’re caught up</Text>
            <Text style={styles.stateText}>
              There are no recent visits waiting for follow-up.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            <Text style={styles.queueCount}>
              {reviews.length} {reviews.length === 1 ? "visit" : "visits"} may need follow-up
            </Text>
            {reviews.map((review) => (
              <ReviewCard
                key={review.id}
                ownerName={user?.firstName}
                review={review}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function ReviewCard({
  ownerName,
  review,
}: {
  ownerName: string | null | undefined;
  review: AppointmentReview;
}) {
  return (
    <HapticButton
      onPress={() =>
        router.push(
          `/appointments/reviews/${review.appointmentId}` as Href,
        )
      }
      style={styles.card}
    >
      <View style={styles.cardCopy}>
        <Text style={styles.cardDate}>{formatReviewDate(review.date)}</Text>
        <Text style={styles.cardTitle}>{review.title}</Text>
        {review.doctorName ? (
          <Text style={styles.cardMeta}>{review.doctorName}</Text>
        ) : null}
        <View style={styles.cardPerson}>
          <AppointmentReviewAssignee
            careMemberId={review.careMemberId}
            careMemberName={review.careMemberName}
            ownerName={ownerName}
          />
        </View>
      </View>
      <View style={styles.reviewAction}>
        <Text style={styles.reviewActionText}>Follow up</Text>
        <Text aria-hidden style={styles.reviewArrow}>→</Text>
      </View>
    </HapticButton>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#f4f7fa", flex: 1 },
  content: { paddingBottom: 48, paddingHorizontal: 24, paddingTop: 16 },
  header: { gap: 7, paddingTop: 14 },
  eyebrow: {
    color: colors.secondary,
    fontFamily: fonts.heading,
    fontSize: 13,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  title: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 29,
    fontWeight: fontWeights.bold,
    lineHeight: 35,
  },
  description: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
  scopeSelector: { paddingTop: 18 },
  list: { gap: 11, paddingTop: 24 },
  queueCount: {
    color: "#6b7788",
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.semibold,
    marginBottom: 2,
  },
  card: {
    ...borderPrimary,
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 8,
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    padding: 16,
  },
  cardCopy: { flex: 1, minWidth: 0 },
  cardDate: {
    color: colors.secondary,
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  cardTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 17,
    fontWeight: fontWeights.semibold,
    marginTop: 4,
  },
  cardMeta: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 13,
    marginTop: 3,
  },
  cardPerson: {
    marginTop: 7,
  },
  reviewAction: { alignItems: "center", flexDirection: "row", gap: 5 },
  reviewActionText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.semibold,
  },
  reviewArrow: { color: colors.primary, fontFamily: fonts.body, fontSize: 17 },
  state: { alignItems: "center", paddingHorizontal: 20, paddingTop: 70 },
  stateTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 20,
    fontWeight: fontWeights.semibold,
    textAlign: "center",
  },
  stateText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
    textAlign: "center",
  },
});
