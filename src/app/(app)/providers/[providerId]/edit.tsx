import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import AddProviderForm from "@/components/providers/add-provider-form";
import { useProviders } from "@/hooks/useProviders";
import { useUpdateProvider } from "@/hooks/useUpdateProvider";
import { getFullStateName } from "@/data/usStates";
import { useToast } from "@/store/ToastContext";
import { useAuth } from "@/store/auth/AuthContext";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type { ProviderFormData } from "@/types/provider-form";
import type { CreateProviderInput } from "@/types/provider";
import { waitForToastPresentation } from "@/utils/navigation-feedback";
import * as Haptics from "expo-haptics";
import { router, type Href, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function EditProviderScreen() {
  const { providerId } = useLocalSearchParams<{ providerId: string }>();
  const numericProviderId = Number(providerId);
  const { error, isLoading, providers } = useProviders();
  const { token } = useAuth();
  const { showToast } = useToast();
  const updateProviderMutation = useUpdateProvider();
  const provider = providers.find(
    (providerItem) => providerItem.id === numericProviderId,
  );
  const initialFormData = useMemo<ProviderFormData | null>(() => {
    if (!provider) {
      return null;
    }

    return {
      isForAccountOwner: provider.isForAccountOwner,
      careMemberIds: provider.careMembers.map((member) => member.id),
      firstName: provider.firstName ?? "",
      lastName: provider.lastName ?? "",
      clinicName: provider.clinicName ?? "",
      specialty: provider.specialty,
      phoneNumber: provider.phoneNumber ?? "",
      type: provider.type,
      imageUrl: provider.imageUrl ?? "",
      streetAddress: provider.streetAddress ?? "",
      city: provider.city ?? "",
      state: getFullStateName(provider.state ?? ""),
      zipCode: provider.zipCode ?? "",
      scheduleAnswer: provider.visitSchedule ? "annual_months" : "none",
      annualMonths: provider.visitSchedule?.annualMonths ?? [],
      nextAppointmentStatus:
        provider.visitSchedule?.configuredNextAppointmentStatus ??
        provider.visitSchedule?.nextAppointmentStatus ??
        "",
      reminderLeadDays: provider.visitSchedule?.reminderLeadDays ?? 30,
      secondReminderLeadDays:
        provider.visitSchedule?.secondReminderLeadDays ?? null,
    };
  }, [provider]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.centeredState}>
          <ActivityIndicator color={colors.secondary} />
          <Text style={styles.stateText}>Loading provider...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !provider || !initialFormData) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.centeredState}>
          <Text style={styles.stateTitle}>Provider not available</Text>
          <Text style={styles.stateText}>
            {error || "This provider could not be found in your care team."}
          </Text>
          <HapticButton
            onPress={() => router.dismissTo("/providers" as Href)}
            style={styles.returnButton}
          >
            <Text style={styles.returnButtonText}>Return to providers</Text>
          </HapticButton>
        </View>
      </SafeAreaView>
    );
  }

  const displayName =
    provider.type === "clinic"
      ? (provider.clinicName ?? "Clinic")
      : [provider.firstName, provider.lastName].filter(Boolean).join(" ");
  const providerTypeLabel = provider.type === "clinic" ? "Clinic" : "Provider";

  async function handleUpdateProvider(providerData: CreateProviderInput) {
    if (!token) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast("Your session has expired. Please sign in again.", "error");
      return;
    }

    try {
      const result = await updateProviderMutation.mutateAsync([
        {
          ...providerData,
          providerId: numericProviderId,
        },
        token,
      ]);
      const updatedDisplayName =
        result.provider.type === "clinic"
          ? (result.provider.clinicName ?? "Clinic")
          : [result.provider.firstName, result.provider.lastName]
              .filter(Boolean)
              .join(" ");

      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      );
      showToast(`${updatedDisplayName} updated successfully`, "success");
      await waitForToastPresentation();
      router.dismissTo(`/providers/${numericProviderId}` as Href);
    } catch (updateError) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast(
        updateError instanceof Error
          ? updateError.message
          : "Unable to update provider",
        "error",
      );
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.backButton}>
          <BackButton
            href={`/providers/${numericProviderId}` as Href}
          />
        </View>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Care Team</Text>
          <Text style={styles.title}>Edit {providerTypeLabel}</Text>
          <Text style={styles.description}>
            Review and update the information stored for {displayName}.
          </Text>
        </View>

        <View style={styles.formContainer}>
          <AddProviderForm
            initialData={initialFormData}
            mode="edit"
            onEditSubmit={handleUpdateProvider}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: "#f4f7fa",
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  backButton: {
    marginBottom: 12,
  },
  header: {
    gap: 8,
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
    fontSize: 14,
    lineHeight: 21,
  },
  formContainer: {
    flex: 1,
    paddingTop: 24,
  },
  centeredState: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  stateTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 22,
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
  returnButton: {
    alignItems: "center",
    backgroundColor: colors.secondary,
    borderRadius: 8,
    justifyContent: "center",
    marginTop: 20,
    minHeight: 46,
    paddingHorizontal: 18,
  },
  returnButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
});
