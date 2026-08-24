import { fonts, fontWeights } from "@/theme/fonts";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

type AppointmentReviewAssigneeProps = {
  careMemberId: number | null;
  careMemberName: string | null;
  ownerName: string | null | undefined;
};

export type AppointmentReviewAssigneeDetails = {
  isFamilyReview: boolean;
  label: string;
  name: string;
  possessive: string;
  sentencePossessive: string;
};

export function getAppointmentReviewAssignee(
  careMemberId: number | null,
  careMemberName: string | null,
  ownerName: string | null | undefined,
): AppointmentReviewAssigneeDetails {
  const isFamilyReview = careMemberId !== null;
  const name = isFamilyReview
    ? careMemberName ?? "Family member"
    : ownerName ?? "Account owner";
  const possessive = `${name}${name.endsWith("s") ? "'" : "'s"}`;

  return {
    isFamilyReview,
    label: `For ${name}`,
    name,
    possessive,
    sentencePossessive: possessive,
  };
}

// Uses an explicit owner state so mixed-family queues never contain an
// unlabeled appointment that users have to infer belongs to themselves.
export function AppointmentReviewAssignee({
  careMemberId,
  careMemberName,
  ownerName,
}: AppointmentReviewAssigneeProps) {
  const assignee = getAppointmentReviewAssignee(
    careMemberId,
    careMemberName,
    ownerName,
  );

  return (
    <View accessibilityLabel={assignee.label} accessible style={styles.badge}>
      <Image
        contentFit="contain"
        source={
          assignee.isFamilyReview
            ? require("../../assets/people-roof-solid-full.svg")
            : require("../../assets/circle-user-solid-full.svg")
        }
        style={styles.icon}
      />
      <Text numberOfLines={1} style={styles.label}>
        {assignee.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(28, 184, 178, 0.1)",
    borderRadius: 6,
    flexDirection: "row",
    gap: 5,
    maxWidth: "100%",
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  icon: {
    height: 11,
    tintColor: "#39716f",
    width: 12,
  },
  label: {
    color: "#39716f",
    flexShrink: 1,
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.bold,
  },
});
