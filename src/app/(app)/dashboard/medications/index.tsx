import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import { CareScopeSelector } from "@/components/family/care-scope-selector";
import { MedicationCard } from "@/components/medications/medication-card";
import { useMedications } from "@/hooks/useMedications";
import { useAuth } from "@/store/auth/AuthContext";
import { useCareScope } from "@/store/care-scope/CareScopeContext";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type { MedicationStatus } from "@/types/medication";
import { router, type Href } from "expo-router";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const statusFilters: { label: string; value: MedicationStatus }[] = [
  { label: "Active", value: "active" },
  { label: "Paused", value: "paused" },
  { label: "Completed", value: "completed" },
];

export default function MedicationsScreen() {
  const scrollRef = useRef<ScrollView>(null);
  const { user } = useAuth();
  const { matchesCareMember } = useCareScope();
  const { error, isLoading, medications, refreshMedications } =
    useMedications();
  const [activeFilter, setActiveFilter] =
    useState<MedicationStatus>("active");
  const visibleMedications = medications.filter(
    (medication) =>
      medication.status === activeFilter &&
      matchesCareMember(medication.careMemberId),
  );

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
      >
        <BackButton href={"/dashboard" as Href} />

        <View style={styles.headerRow}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>Medications</Text>
            <Text style={styles.title}>Your Medications</Text>
            <Text style={styles.description}>
              <Text
                accessibilityRole="link"
                onPress={() =>
                  scrollRef.current?.scrollToEnd({ animated: true })
                }
                style={styles.descriptionLink}
              >
                Medical information:
              </Text>{" "}
              Keep the medication details and schedules you entered in one
              organized place.
            </Text>
          </View>
          <HapticButton
            accessibilityLabel="Add medication"
            accessibilityRole="button"
            onPress={() => router.push("/addition/medication")}
            style={styles.addButton}
          >
            <Text style={styles.addButtonText}>+</Text>
          </HapticButton>
        </View>

        <CareScopeSelector />

        <View accessibilityRole="radiogroup" style={styles.filterRow}>
          {statusFilters.map((filter) => {
            const isActive = activeFilter === filter.value;

            return (
              <HapticButton
                accessibilityRole="radio"
                accessibilityState={{ selected: isActive }}
                key={filter.value}
                onPress={() => setActiveFilter(filter.value)}
                style={[
                  styles.filterButton,
                  isActive ? styles.filterButtonActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    isActive ? styles.filterTextActive : null,
                  ]}
                >
                  {filter.label}
                </Text>
              </HapticButton>
            );
          })}
        </View>

        {isLoading ? (
          <View style={styles.statusContainer}>
            <ActivityIndicator color={colors.secondary} />
            <Text style={styles.statusText}>Loading medications...</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorState}>
            <Text style={styles.errorText}>{error}</Text>
            <HapticButton
              accessibilityRole="button"
              onPress={() => void refreshMedications()}
              style={styles.retryButton}
            >
              <Text style={styles.retryButtonText}>Try Again</Text>
            </HapticButton>
          </View>
        ) : null}

        {!isLoading && !error && visibleMedications.length > 0 ? (
          <View style={styles.list}>
            {visibleMedications.map((medication) => (
              <MedicationCard
                key={medication.id}
                medication={medication}
                onPress={() =>
                  router.push(
                    `/dashboard/medications/${medication.id}` as Href,
                  )
                }
                ownerName={user?.firstName || "Account owner"}
              />
            ))}
          </View>
        ) : null}

        {!isLoading && !error && visibleMedications.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>
              No {activeFilter} medications
            </Text>
            <Text style={styles.emptyText}>
              {activeFilter === "active"
                ? "Use the + button to add a medication and the reminder cadence you choose."
                : `Medications marked ${activeFilter} will appear here.`}
            </Text>
          </View>
        ) : null}

        <View
          nativeID="medication-information"
          style={styles.informationSection}
        >
          <Text style={styles.informationEyebrow}>Important information</Text>
          <Text style={styles.informationTitle}>
            Your entries, not medical advice
          </Text>
          <Text style={styles.informationText}>
            MyDocDay organizes the medication details and reminder schedules
            you enter. It does not recommend medications or doses, provide
            medical advice, or verify that entered information is correct.
            Always follow instructions from your healthcare provider or
            medication label.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: "#f4f7fa",
    flex: 1,
  },
  content: {
    gap: 20,
    padding: 24,
    paddingBottom: 120,
  },
  headerRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 14,
  },
  headerCopy: {
    flex: 1,
    gap: 7,
    minWidth: 0,
  },
  eyebrow: {
    color: colors.secondary,
    fontFamily: fonts.heading,
    fontSize: 14,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  title: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 30,
    fontWeight: fontWeights.bold,
    lineHeight: 36,
  },
  description: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
  descriptionLink: {
    color: colors.primary,
    fontWeight: fontWeights.bold,
  },
  addButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 22,
    height: 44,
    justifyContent: "center",
    marginTop: 24,
    width: 44,
  },
  addButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 27,
    fontWeight: fontWeights.medium,
    lineHeight: 29,
  },
  filterRow: {
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.1)",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    padding: 5,
  },
  filterButton: {
    alignItems: "center",
    borderRadius: 6,
    flex: 1,
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  filterButtonActive: {
    backgroundColor: colors.secondary,
  },
  filterText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.semibold,
  },
  filterTextActive: {
    color: "#ffffff",
  },
  statusContainer: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 40,
  },
  statusText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 14,
  },
  errorText: {
    color: "#d24747",
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  errorState: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: "rgba(210, 71, 71, 0.18)",
    borderRadius: 8,
    borderWidth: 1,
    gap: 12,
    padding: 20,
  },
  retryButton: {
    alignItems: "center",
    borderColor: colors.primary,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 42,
    paddingHorizontal: 18,
  },
  retryButtonText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
  list: {
    gap: 12,
  },
  emptyState: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.1)",
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  emptyTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 18,
    fontWeight: fontWeights.semibold,
    textAlign: "center",
  },
  emptyText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    textAlign: "center",
  },
  informationSection: {
    borderTopColor: "rgba(31, 53, 87, 0.18)",
    borderTopWidth: 1,
    gap: 5,
    marginTop: 8,
    paddingHorizontal: 2,
    paddingTop: 18,
  },
  informationEyebrow: {
    color: "#7b8798",
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  informationTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 16,
    fontWeight: fontWeights.semibold,
  },
  informationText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
});
