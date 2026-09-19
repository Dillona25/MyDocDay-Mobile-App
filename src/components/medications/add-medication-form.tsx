import { HapticButton } from "@/components/common/HapticButton";
import { DateTimePickerModal } from "@/components/common/DateTimePickerModal";
import { PickerModal } from "@/components/common/PickerModal";
import { CarePersonSelector } from "@/components/family/care-person-selector";
import { showNotificationsUi } from "@/config/launch-features";
import {
  formatMedicationSchedule,
  formatMedicationTime,
} from "@/components/medications/medication-display";
import { useCreateMedication } from "@/hooks/useCreateMedication";
import { useProviders } from "@/hooks/useProviders";
import { useAuth } from "@/store/auth/AuthContext";
import { useCareScope } from "@/store/care-scope/CareScopeContext";
import { useToast } from "@/store/ToastContext";
import { borderPrimary } from "@/theme/borders";
import { buttonDisabled } from "@/theme/buttons";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type {
  MedicationCadenceType,
  CreateMedicationInput,
  MedicationScheduleUiModel,
  MedicationUiModel,
  MedicationWeekday,
} from "@/types/medication";
import { waitForToastPresentation } from "@/utils/navigation-feedback";
import { Picker } from "@react-native-picker/picker";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const steps = ["Person", "Details", "Schedule", "Review"] as const;
const maximumMedicationDate = new Date(2100, 11, 31);
const minimumMedicationDate = new Date(1900, 0, 1);
const maximumReminderTimes = 20;

const weekdayOptions: { label: string; value: MedicationWeekday }[] = [
  { label: "S", value: 0 },
  { label: "M", value: 1 },
  { label: "T", value: 2 },
  { label: "W", value: 3 },
  { label: "T", value: 4 },
  { label: "F", value: 5 },
  { label: "S", value: 6 },
];

const cadenceOptions: {
  description: string;
  label: string;
  value: MedicationCadenceType;
}[] = [
  {
    description: "A repeating schedule for every day.",
    label: "Every day",
    value: "daily",
  },
  {
    description: "A repeating schedule on specific days of the week.",
    label: "Specific weekdays",
    value: "weekly",
  },
  {
    description: "A repeating schedule separated by a number of days.",
    label: "Every X days",
    value: "interval",
  },
  {
    description: "Keep it listed without a set schedule.",
    label: "As needed",
    value: "as_needed",
  },
  {
    description: "Record it without a set schedule.",
    label: "No set schedule",
    value: "none",
  },
];

function formatDateForValue(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function parseDateValue(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return year && month && day ? new Date(year, month - 1, day) : new Date();
}

function formatDateForDisplay(value: string) {
  return parseDateValue(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTimeForValue(date: Date) {
  return [
    String(date.getHours()).padStart(2, "0"),
    String(date.getMinutes()).padStart(2, "0"),
  ].join(":");
}

function parseTimeValue(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  const date = new Date();

  if (!Number.isNaN(hours) && !Number.isNaN(minutes)) {
    date.setHours(hours, minutes, 0, 0);
  }

  return date;
}

function getProviderName(provider: ReturnType<typeof useProviders>["providers"][number]) {
  return provider.type === "clinic"
    ? provider.clinicName || "Clinic"
    : [provider.firstName, provider.lastName].filter(Boolean).join(" ");
}

type AddMedicationFormProps = {
  initialMedication?: MedicationUiModel;
  isSubmitting?: boolean;
  mode?: "create" | "edit";
  onEditSubmit?: (data: CreateMedicationInput) => void | Promise<void>;
};

export function AddMedicationForm({
  initialMedication,
  isSubmitting = false,
  mode = "create",
  onEditSubmit,
}: AddMedicationFormProps) {
  const { token, user } = useAuth();
  const createMedicationMutation = useCreateMedication();
  const { careMembers, scope } = useCareScope();
  const { isLoading: providersLoading, providers } = useProviders();
  const { showToast } = useToast();
  const [stepIndex, setStepIndex] = useState(0);
  const [personValue, setPersonValue] = useState(() =>
    initialMedication
      ? initialMedication.careMemberId
        ? String(initialMedication.careMemberId)
        : "self"
      : scope.type === "member"
          ? String(scope.careMemberId)
          : "self",
  );
  const [personWasManuallySelected, setPersonWasManuallySelected] =
    useState(false);
  const [name, setName] = useState(initialMedication?.name ?? "");
  const [strength, setStrength] = useState(initialMedication?.strength ?? "");
  const [form, setForm] = useState(initialMedication?.form ?? "");
  const [instructions, setInstructions] = useState(
    initialMedication?.instructions ?? "",
  );
  const [providerId, setProviderId] = useState(
    initialMedication?.providerId ? String(initialMedication.providerId) : "",
  );
  const [draftProviderId, setDraftProviderId] = useState(providerId);
  const [showProviderPicker, setShowProviderPicker] = useState(false);
  const [startDate, setStartDate] = useState(initialMedication?.startDate ?? "");
  const [endDate, setEndDate] = useState(initialMedication?.endDate ?? "");
  const [activeDatePicker, setActiveDatePicker] = useState<
    "start" | "end" | null
  >(null);
  const [notes, setNotes] = useState(initialMedication?.notes ?? "");
  const [showOptionalDetails, setShowOptionalDetails] = useState(
    Boolean(
      initialMedication?.strength ||
        initialMedication?.form ||
        initialMedication?.instructions ||
        initialMedication?.providerId ||
        initialMedication?.startDate ||
        initialMedication?.endDate ||
        initialMedication?.notes,
    ),
  );
  const [cadenceType, setCadenceType] =
    useState<MedicationCadenceType | null>(
      initialMedication?.schedule.cadenceType ?? null,
    );
  const [daysOfWeek, setDaysOfWeek] = useState<MedicationWeekday[]>(
    initialMedication?.schedule.daysOfWeek ?? [],
  );
  const [intervalDays, setIntervalDays] = useState(
    String(initialMedication?.schedule.intervalDays ?? 1),
  );
  const [reminderTimes, setReminderTimes] = useState<string[]>(
    initialMedication?.schedule.reminderTimes ?? [],
  );
  const [activeReminderIndex, setActiveReminderIndex] = useState<
    number | "new" | null
  >(null);
  const [personError, setPersonError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [cadenceError, setCadenceError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const supportsReminderTimes =
    cadenceType === "daily" ||
    cadenceType === "weekly" ||
    cadenceType === "interval";
  const schedule = useMemo<MedicationScheduleUiModel | null>(
    () =>
      cadenceType
        ? {
            cadenceType,
            daysOfWeek: cadenceType === "weekly" ? daysOfWeek : [],
            intervalDays:
              cadenceType === "interval" && Number(intervalDays) > 0
                ? Number(intervalDays)
                : null,
            reminderTimes: supportsReminderTimes ? reminderTimes : [],
          }
        : null,
    [
      cadenceType,
      daysOfWeek,
      intervalDays,
      reminderTimes,
      supportsReminderTimes,
    ],
  );
  const selectedCareMember =
    personValue === "self"
      ? null
      : careMembers.find((member) => String(member.id) === personValue) ??
        (initialMedication?.careMember?.id === Number(personValue)
          ? initialMedication.careMember
          : null);
  const personName =
    selectedCareMember?.firstName || user?.firstName || "Account owner";
  const prescribingProviders = providers.filter(
    (provider) => provider.type === "provider",
  );
  const availableProviders = prescribingProviders.filter((provider) =>
    personValue === "self"
      ? provider.isForAccountOwner
      : provider.careMembers.some(
          (member) => String(member.id) === personValue,
        ),
  );
  const selectedProvider = prescribingProviders.find(
    (provider) => String(provider.id) === providerId,
  );
  const selectableProviders = selectedProvider &&
    !availableProviders.some((provider) => provider.id === selectedProvider.id)
      ? [selectedProvider, ...availableProviders]
      : availableProviders;
  const selectedProviderName = selectedProvider
    ? getProviderName(selectedProvider)
    : null;
  const hasValidDateRange =
    !startDate || !endDate || endDate >= startDate;
  const dateValidationMessage =
    dateError ||
    (!hasValidDateRange
      ? "End date cannot be before the start date."
      : null);
  const hasValidInterval =
    cadenceType !== "interval" ||
    (Number.isInteger(Number(intervalDays)) &&
      Number(intervalDays) >= 1 &&
      Number(intervalDays) <= 32767);
  const hasValidWeekdays =
    cadenceType !== "weekly" || daysOfWeek.length > 0;
  const hasValidIntervalStart =
    cadenceType !== "interval" || Boolean(startDate);
  const hasValidReminderTimes =
    !showNotificationsUi || !supportsReminderTimes || reminderTimes.length > 0;
  const hasValidSchedule =
    Boolean(cadenceType) &&
    hasValidInterval &&
    hasValidWeekdays &&
    hasValidIntervalStart &&
    hasValidReminderTimes;
  const isCurrentStepValid =
    stepIndex === 0
      ? Boolean(personValue)
      : stepIndex === 1
        ? Boolean(name.trim()) && hasValidDateRange
        : stepIndex === 2
          ? hasValidSchedule
          : Boolean(schedule && name.trim() && personValue);

  // The persisted family scope loads asynchronously on a cold app start. Keep
  // the create form aligned until the user explicitly chooses someone.
  useEffect(() => {
    if (
      mode !== "create" ||
      personWasManuallySelected ||
      scope.type !== "member"
    ) {
      return;
    }

    setPersonValue(String(scope.careMemberId));
  }, [mode, personWasManuallySelected, scope]);

  function validateCurrentStep() {
    if (stepIndex === 0 && !personValue) {
      setPersonError("Choose who this medication is for.");
      return false;
    }

    if (stepIndex === 1 && !name.trim()) {
      setNameError("Medication name is required.");
      return false;
    }

    if (stepIndex === 1 && startDate && endDate && endDate < startDate) {
      setDateError("End date cannot be before the start date.");
      return false;
    }

    if (stepIndex === 2 && !cadenceType) {
      setCadenceError("Choose how this medication is scheduled.");
      return false;
    }

    if (
      stepIndex === 2 &&
      cadenceType === "weekly" &&
      daysOfWeek.length === 0
    ) {
      setCadenceError("Choose at least one weekday.");
      return false;
    }

    if (
      stepIndex === 2 &&
      cadenceType === "interval" &&
      (!Number.isInteger(Number(intervalDays)) ||
        Number(intervalDays) < 1 ||
        Number(intervalDays) > 32767)
    ) {
      setCadenceError("Enter a whole number between 1 and 32,767 days.");
      return false;
    }

    if (stepIndex === 2 && cadenceType === "interval" && !startDate) {
      setCadenceError("Choose a start date for this repeating schedule.");
      return false;
    }

    if (
      stepIndex === 2 &&
      showNotificationsUi &&
      supportsReminderTimes &&
      reminderTimes.length === 0
    ) {
      setCadenceError("Add at least one reminder time.");
      return false;
    }

    return true;
  }

  function continueToNextStep() {
    if (!validateCurrentStep()) return;
    setStepIndex((current) => Math.min(current + 1, steps.length - 1));
  }

  function returnToPreviousStep() {
    setStepIndex((current) => Math.max(current - 1, 0));
  }

  async function saveMedication() {
    if (!schedule || !name.trim() || !personValue || isSubmitting) return;

    const data = buildMedicationPayload({
      careMemberId: selectedCareMember?.id,
      endDate,
      form,
      instructions,
      name,
      notes,
      providerId: selectedProvider?.id,
      schedule,
      startDate,
      strength,
    });

    if (mode === "edit") {
      await onEditSubmit?.(data);
      return;
    }

    if (!token) {
      showToast("Your session has expired. Please sign in again.", "error");
      return;
    }

    try {
      const result = await createMedicationMutation.mutateAsync([data, token]);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`${result.medication.name} added`, "success");
      await waitForToastPresentation();
      router.navigate("/medications");
    } catch (error) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast(
        error instanceof Error ? error.message : "Unable to add medication.",
        "error",
      );
    }
  }

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={styles.form}
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.progress}>
        {steps.map((step, index) => (
          <View key={step} style={styles.progressItem}>
            <View
              style={[
                styles.progressDot,
                index <= stepIndex ? styles.progressDotActive : null,
              ]}
            >
              <Text
                style={[
                  styles.progressNumber,
                  index <= stepIndex ? styles.progressNumberActive : null,
                ]}
              >
                {index + 1}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              style={[
                styles.progressLabel,
                index === stepIndex ? styles.progressLabelActive : null,
              ]}
            >
              {step}
            </Text>
          </View>
        ))}
      </View>

      {stepIndex === 0 ? (
        <View style={styles.stepContent}>
          <StepHeading
            description="Medication records belong to one person so their care information stays organized."
            title="Who is this medication for?"
          />
          <View style={styles.safetyNotice}>
            <Text style={styles.safetyTitle}>Information you provide</Text>
            <Text style={styles.safetyText}>
              MyDocDay records only what you enter. It does not provide medical
              advice or verify medications, doses, instructions, or schedules.
            </Text>
          </View>
          <CarePersonSelector
            careMembers={careMembers}
            errorMessage={personError ?? undefined}
            onChange={({ isForAccountOwner, careMemberIds }) => {
              setPersonWasManuallySelected(true);
              setPersonValue(
                isForAccountOwner ? "self" : String(careMemberIds[0] ?? ""),
              );
              setProviderId("");
              setDraftProviderId("");
              setPersonError(null);
            }}
            selectedCareMemberIds={
              personValue && personValue !== "self"
                ? [Number(personValue)]
                : []
            }
            selectedForAccountOwner={personValue === "self"}
          />
        </View>
      ) : null}

      {stepIndex === 1 ? (
        <View style={styles.stepContent}>
          <StepHeading
            title="Medication details"
          />
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Medication name *</Text>
            <TextInput
              autoCapitalize="words"
              maxLength={200}
              onChangeText={(value) => {
                setName(value);
                setNameError(null);
              }}
              placeholder="Enter medication name"
              placeholderTextColor="#8a96a8"
              returnKeyType="done"
              style={[styles.input, nameError ? styles.inputError : null]}
              value={name}
            />
            {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
          </View>
          <HapticButton
            accessibilityRole="button"
            onPress={() => setShowOptionalDetails((current) => !current)}
            style={styles.optionalToggle}
          >
            <View>
              <Text style={styles.optionalToggleTitle}>More details</Text>
              <Text style={styles.optionalToggleText}>
                Strength, form, instructions, provider, dates, and notes
              </Text>
            </View>
            <Text aria-hidden style={styles.optionalToggleIcon}>
              {showOptionalDetails ? "−" : "+"}
            </Text>
          </HapticButton>

          {showOptionalDetails ? (
            <View style={styles.optionalFields}>
              <View style={styles.fieldsRow}>
                <OptionalTextField
                  inRow
                  label="Strength"
                  maxLength={100}
                  onChangeText={setStrength}
                  placeholder="From the label"
                  value={strength}
                />
                <OptionalTextField
                  inRow
                  label="Form"
                  maxLength={100}
                  onChangeText={setForm}
                  placeholder="Tablet, liquid..."
                  value={form}
                />
              </View>

              <OptionalTextField
                label="Label or provider instructions"
                maxLength={4000}
                multiline
                onChangeText={setInstructions}
                placeholder="Enter instructions you were given"
                value={instructions}
              />

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Prescribing provider</Text>
                <HapticButton
                  disabled={providersLoading}
                  onPress={() => {
                    setDraftProviderId(providerId);
                    setShowProviderPicker(true);
                  }}
                  style={styles.pickerTrigger}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.pickerTriggerText,
                      selectedProvider ? null : styles.placeholderText,
                    ]}
                  >
                    {providersLoading
                      ? "Loading care team..."
                      : selectedProviderName || "No provider linked"}
                  </Text>
                </HapticButton>
              </View>

              <View style={styles.fieldsRow}>
                <DateField
                  inRow
                  label="Start date"
                  onClear={() => {
                    setStartDate("");
                    setDateError(null);
                  }}
                  onPress={() => setActiveDatePicker("start")}
                  value={startDate}
                />
                <DateField
                  inRow
                  label="End date"
                  onClear={() => {
                    setEndDate("");
                    setDateError(null);
                  }}
                  onPress={() => setActiveDatePicker("end")}
                  value={endDate}
                />
              </View>
              {dateValidationMessage ? (
                <Text style={styles.errorText}>{dateValidationMessage}</Text>
              ) : null}

              <OptionalTextField
                label="Notes"
                maxLength={4000}
                multiline
                onChangeText={setNotes}
                placeholder="Add anything you want to remember"
                value={notes}
              />

              <PickerModal
                onClose={() => setShowProviderPicker(false)}
                onDone={() => {
                  setProviderId(draftProviderId);
                  setShowProviderPicker(false);
                }}
                title="Choose a prescribing provider"
                visible={showProviderPicker}
              >
                <Picker
                  onValueChange={(value) => setDraftProviderId(String(value))}
                  selectedValue={draftProviderId}
                  style={styles.providerPicker}
                >
                  <Picker.Item label="No provider linked" value="" />
                  {selectableProviders.map((provider) => (
                    <Picker.Item
                      key={provider.id}
                      label={getProviderName(provider)}
                      value={String(provider.id)}
                    />
                  ))}
                </Picker>
              </PickerModal>

            </View>
          ) : null}
        </View>
      ) : null}

      {stepIndex === 2 ? (
        <View style={styles.stepContent}>
          <StepHeading
            description="Record the schedule you want to keep with this medication."
            title="Schedule"
          />
          <View accessibilityRole="radiogroup" style={styles.cadenceList}>
            {cadenceOptions.map((option) => {
              const isSelected = cadenceType === option.value;

              return (
                <HapticButton
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  key={option.value}
                  onPress={() => {
                    setCadenceType(option.value);
                    setCadenceError(null);
                  }}
                  style={[
                    styles.cadenceOption,
                    isSelected ? styles.cadenceOptionSelected : null,
                  ]}
                >
                  <View
                    style={[
                      styles.radio,
                      isSelected ? styles.radioSelected : null,
                    ]}
                  >
                    {isSelected ? <View style={styles.radioDot} /> : null}
                  </View>
                  <View style={styles.cadenceCopy}>
                    <Text style={styles.cadenceLabel}>{option.label}</Text>
                    <Text style={styles.cadenceDescription}>
                      {option.description}
                    </Text>
                  </View>
                </HapticButton>
              );
            })}
          </View>

          {cadenceType === "weekly" ? (
            <View style={styles.scheduleDetails}>
              <Text style={styles.fieldLabel}>Choose weekdays *</Text>
              <View style={styles.weekdayRow}>
                {weekdayOptions.map((day) => {
                  const isSelected = daysOfWeek.includes(day.value);

                  return (
                    <HapticButton
                      accessibilityLabel={
                        [
                          "Sunday",
                          "Monday",
                          "Tuesday",
                          "Wednesday",
                          "Thursday",
                          "Friday",
                          "Saturday",
                        ][day.value]
                      }
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isSelected }}
                      key={day.value}
                      onPress={() => {
                        setDaysOfWeek((current) =>
                          current.includes(day.value)
                            ? current.filter((value) => value !== day.value)
                            : [...current, day.value].sort(),
                        );
                        setCadenceError(null);
                      }}
                      style={[
                        styles.weekdayButton,
                        isSelected ? styles.weekdayButtonSelected : null,
                      ]}
                    >
                      <Text
                        style={[
                          styles.weekdayText,
                          isSelected ? styles.weekdayTextSelected : null,
                        ]}
                      >
                        {day.label}
                      </Text>
                    </HapticButton>
                  );
                })}
              </View>
            </View>
          ) : null}

          {cadenceType === "interval" ? (
            <View style={styles.scheduleDetails}>
              <Text style={styles.fieldLabel}>Repeat every</Text>
              <View style={styles.intervalRow}>
                <TextInput
                  accessibilityLabel="Number of days in medication schedule"
                  keyboardType="number-pad"
                  maxLength={5}
                  onChangeText={(value) => {
                    setIntervalDays(value.replace(/[^0-9]/g, ""));
                    setCadenceError(null);
                  }}
                  style={[styles.input, styles.intervalInput]}
                  value={intervalDays}
                />
                <Text style={styles.intervalUnit}>
                  {intervalDays === "1" ? "day" : "days"}
                </Text>
              </View>
              <DateField
                label="Schedule starts *"
                onClear={() => {
                  setStartDate("");
                  setCadenceError(null);
                }}
                onPress={() => setActiveDatePicker("start")}
                value={startDate}
              />
            </View>
          ) : null}

          {showNotificationsUi && supportsReminderTimes ? (
            <View style={styles.scheduleDetails}>
              <View style={styles.reminderHeading}>
                <View style={styles.reminderHeadingCopy}>
                  <Text style={styles.fieldLabel}>Reminder times</Text>
                  <Text style={styles.reminderDescription}>
                    Add every time you want a reminder on each scheduled day.
                  </Text>
                </View>
                <Text style={styles.requiredLabel}>Required</Text>
              </View>

              {reminderTimes.length > 0 ? (
                <View style={styles.reminderTimeList}>
                  {reminderTimes.map((time, index) => (
                    <View key={time} style={styles.reminderTimeRow}>
                      <HapticButton
                        accessibilityLabel={`Edit ${formatMedicationTime(time)} reminder`}
                        onPress={() => setActiveReminderIndex(index)}
                        style={styles.reminderTimeButton}
                      >
                        <Text style={styles.reminderTimeText}>
                          {formatMedicationTime(time)}
                        </Text>
                        <Text style={styles.editTimeText}>Edit</Text>
                      </HapticButton>
                      <HapticButton
                        accessibilityLabel={`Remove ${formatMedicationTime(time)} reminder`}
                        onPress={() => {
                          setReminderTimes((current) =>
                            current.filter((_, itemIndex) => itemIndex !== index),
                          );
                          setCadenceError(null);
                        }}
                        style={styles.removeTimeButton}
                      >
                        <Text style={styles.removeTimeText}>Remove</Text>
                      </HapticButton>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.noTimesText}>
                  No reminder times selected yet.
                </Text>
              )}

              <HapticButton
                accessibilityRole="button"
                accessibilityState={{
                  disabled: reminderTimes.length >= maximumReminderTimes,
                }}
                disabled={reminderTimes.length >= maximumReminderTimes}
                onPress={() => setActiveReminderIndex("new")}
                style={[
                  styles.addTimeButton,
                  reminderTimes.length >= maximumReminderTimes
                    ? buttonDisabled
                    : null,
                ]}
              >
                <Text style={styles.addTimeButtonText}>
                  {reminderTimes.length >= maximumReminderTimes
                    ? "Maximum 20 reminder times"
                    : reminderTimes.length > 0
                    ? "+ Add another time"
                    : "+ Add reminder time"}
                </Text>
              </HapticButton>
            </View>
          ) : null}

          {cadenceType === "as_needed" || cadenceType === "none" ? (
            <Text style={styles.helperText}>
              This medication will remain in your list without a set schedule.
            </Text>
          ) : null}

          {cadenceError ? (
            <Text style={styles.errorText}>{cadenceError}</Text>
          ) : null}
        </View>
      ) : null}

      {stepIndex === 3 && schedule ? (
        <View style={styles.stepContent}>
          <StepHeading
            description="Confirm the person, medication information, and schedule you entered."
            title="Review medication"
          />
          <View style={styles.reviewCard}>
            <ReviewRow label="For" value={personName} />
            <ReviewRow label="Medication" value={name.trim()} />
            {strength.trim() ? (
              <ReviewRow label="Strength" value={strength.trim()} />
            ) : null}
            {form.trim() ? <ReviewRow label="Form" value={form.trim()} /> : null}
            {selectedProviderName ? (
              <ReviewRow label="Provider" value={selectedProviderName} />
            ) : null}
            <ReviewRow
              label="Schedule"
              value={formatMedicationSchedule(schedule, startDate)}
            />
            {startDate ? (
              <ReviewRow
                label="Start date"
                value={formatDateForDisplay(startDate)}
              />
            ) : null}
            {endDate ? (
              <ReviewRow
                label="End date"
                value={formatDateForDisplay(endDate)}
              />
            ) : null}
            {instructions.trim() ? (
              <ReviewRow
                label="Instructions entered"
                value={instructions.trim()}
              />
            ) : null}
            {notes.trim() ? (
              <ReviewRow label="Notes" value={notes.trim()} />
            ) : null}
          </View>
          {showNotificationsUi ? (
            <View style={styles.confirmationNotice}>
              <Text style={styles.confirmationTitle}>
                {schedule.reminderTimes.length > 0
                  ? "Reminders will follow this schedule"
                  : "No scheduled reminders"}
              </Text>
              <Text style={styles.confirmationText}>
                {schedule.reminderTimes.length > 0
                  ? `MyDocDay will remind you about ${
                      selectedCareMember ? `${personName}'s ` : "your "
                    }${name.trim()} according to the schedule above.`
                  : "MyDocDay will keep this medication in your list without creating scheduled reminders."}
              </Text>
            </View>
          ) : null}
          <View style={styles.safetyNotice}>
            <Text style={styles.safetyTitle}>Your schedule, your instructions</Text>
            <Text style={styles.safetyText}>
              MyDocDay records the cadence you provide. It does not recommend a
              medication, dose, or schedule, and it does not verify medical
              instructions.
            </Text>
          </View>
        </View>
      ) : null}

      <DateTimePickerModal
        maximumDate={maximumMedicationDate}
        minimumDate={minimumMedicationDate}
        mode="date"
        onClose={() => setActiveDatePicker(null)}
        onDone={(date) => {
          const value = formatDateForValue(date);

          if (activeDatePicker === "start") setStartDate(value);
          if (activeDatePicker === "end") setEndDate(value);
          setDateError(null);
          setCadenceError(null);
          setActiveDatePicker(null);
        }}
        title={
          activeDatePicker === "end"
            ? "Choose an end date"
            : "Choose a start date"
        }
        value={parseDateValue(
          activeDatePicker === "end" ? endDate : startDate,
        )}
        visible={activeDatePicker !== null}
      />

      <DateTimePickerModal
        mode="time"
        onClose={() => setActiveReminderIndex(null)}
        onDone={(date) => {
          const value = formatTimeForValue(date);
          const editingIndex =
            typeof activeReminderIndex === "number"
              ? activeReminderIndex
              : null;
          const isDuplicate = reminderTimes.some(
            (time, index) => time === value && index !== editingIndex,
          );

          if (
            activeReminderIndex === "new" &&
            reminderTimes.length >= maximumReminderTimes
          ) {
            setCadenceError("A medication can have up to 20 reminder times.");
            setActiveReminderIndex(null);
            return;
          }

          if (isDuplicate) {
            setCadenceError("That reminder time has already been added.");
            setActiveReminderIndex(null);
            return;
          }

          setReminderTimes((current) => {
            const nextTimes = [...current];

            if (editingIndex === null) nextTimes.push(value);
            else nextTimes[editingIndex] = value;

            return nextTimes.sort();
          });
          setCadenceError(null);
          setActiveReminderIndex(null);
        }}
        title={
          activeReminderIndex === "new"
            ? "Add a reminder time"
            : "Edit reminder time"
        }
        value={
          typeof activeReminderIndex === "number"
            ? parseTimeValue(reminderTimes[activeReminderIndex])
            : new Date()
        }
        visible={showNotificationsUi && activeReminderIndex !== null}
      />

      <View style={styles.actions}>
        {stepIndex > 0 ? (
          <HapticButton
            accessibilityRole="button"
            onPress={returnToPreviousStep}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>Back</Text>
          </HapticButton>
        ) : (
          <View style={styles.actionSpacer} />
        )}
        <HapticButton
          accessibilityRole="button"
          disabled={
            !isCurrentStepValid ||
            isSubmitting ||
            createMedicationMutation.isPending
          }
          onPress={
            stepIndex === 3 ? saveMedication : continueToNextStep
          }
          style={[
            styles.primaryButton,
            !isCurrentStepValid ||
            isSubmitting ||
            createMedicationMutation.isPending
              ? buttonDisabled
              : null,
          ]}
        >
          <Text style={styles.primaryButtonText}>
            {stepIndex === 3
              ? isSubmitting || createMedicationMutation.isPending
                ? "Saving..."
                : mode === "edit"
                  ? "Save Changes"
                  : "Save Medication"
              : "Continue"}
          </Text>
        </HapticButton>
      </View>
    </ScrollView>
  );
}

function buildMedicationPayload({
  careMemberId,
  endDate,
  form,
  instructions,
  name,
  notes,
  providerId,
  schedule,
  startDate,
  strength,
}: {
  careMemberId?: number;
  endDate: string;
  form: string;
  instructions: string;
  name: string;
  notes: string;
  providerId?: number;
  schedule: MedicationScheduleUiModel;
  startDate: string;
  strength: string;
}): CreateMedicationInput {
  const commonSchedule =
    schedule.cadenceType === "none"
      ? null
      : {
          cadenceType: schedule.cadenceType,
          daysOfWeek:
            schedule.cadenceType === "weekly"
              ? schedule.daysOfWeek
              : undefined,
          intervalValue:
            schedule.cadenceType === "interval"
              ? schedule.intervalDays ?? 1
              : 1,
          isEnabled: true,
        };
  const schedules = !commonSchedule
    ? []
    : schedule.cadenceType === "as_needed"
      ? [commonSchedule]
      : (schedule.reminderTimes.length > 0
          ? schedule.reminderTimes
          : [null]
        ).map((reminderTime) => ({
          ...commonSchedule,
          ...(reminderTime ? { reminderTime } : {}),
        }));

  return {
    ...(careMemberId ? { careMemberId } : {}),
    ...(endDate ? { endDate } : {}),
    ...(form.trim() ? { form: form.trim() } : {}),
    ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
    name: name.trim(),
    ...(notes.trim() ? { notes: notes.trim() } : {}),
    ...(providerId ? { providerId } : {}),
    schedules,
    ...(startDate ? { startDate } : {}),
    ...(strength.trim() ? { strength: strength.trim() } : {}),
  };
}

function StepHeading({
  description,
  title,
}: {
  description?: string;
  title: string;
}) {
  return (
    <View style={styles.stepHeading}>
      <Text style={styles.stepTitle}>{title}</Text>
      {description ? (
        <Text style={styles.stepDescription}>{description}</Text>
      ) : null}
    </View>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.reviewLabel}>{label}</Text>
      <Text style={styles.reviewValue}>{value}</Text>
    </View>
  );
}

function OptionalTextField({
  inRow = false,
  label,
  maxLength,
  multiline = false,
  onChangeText,
  placeholder,
  value,
}: {
  inRow?: boolean;
  label: string;
  maxLength: number;
  multiline?: boolean;
  onChangeText: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  return (
    <View style={[styles.fieldGroup, inRow ? styles.flexField : null]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        maxLength={maxLength}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8a96a8"
        style={[styles.input, multiline ? styles.multilineInput : null]}
        textAlignVertical={multiline ? "top" : "center"}
        value={value}
      />
    </View>
  );
}

function DateField({
  inRow = false,
  label,
  onClear,
  onPress,
  value,
}: {
  inRow?: boolean;
  label: string;
  onClear: () => void;
  onPress: () => void;
  value: string;
}) {
  return (
    <View style={[styles.fieldGroup, inRow ? styles.flexField : null]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <HapticButton onPress={onPress} style={styles.pickerTrigger}>
        <Text
          style={[
            styles.pickerTriggerText,
            value ? null : styles.placeholderText,
          ]}
        >
          {value ? formatDateForDisplay(value) : "Not set"}
        </Text>
      </HapticButton>
      {value ? (
        <HapticButton onPress={onClear} style={styles.clearButton}>
          <Text style={styles.clearButtonText}>Clear date</Text>
        </HapticButton>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 24,
    paddingBottom: 120,
  },
  progress: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  progressItem: {
    alignItems: "center",
    flex: 1,
    gap: 5,
  },
  progressDot: {
    alignItems: "center",
    backgroundColor: "#e4eaf0",
    borderRadius: 15,
    height: 30,
    justifyContent: "center",
    width: 30,
  },
  progressDotActive: {
    backgroundColor: colors.secondary,
  },
  progressNumber: {
    color: "#758398",
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.bold,
  },
  progressNumberActive: {
    color: "#ffffff",
  },
  progressLabel: {
    color: "#8a96a8",
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.medium,
  },
  progressLabelActive: {
    color: colors.primary,
    fontWeight: fontWeights.bold,
  },
  stepContent: {
    gap: 18,
  },
  stepHeading: {
    gap: 5,
  },
  stepTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 21,
    fontWeight: fontWeights.semibold,
  },
  stepDescription: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  fieldGroup: {
    gap: 7,
  },
  flexField: {
    flex: 1,
    minWidth: 0,
  },
  fieldLabel: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  input: {
    ...borderPrimary,
    backgroundColor: "#ffffff",
    borderRadius: 8,
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  inputError: {
    borderColor: "#d24747",
  },
  multilineInput: {
    minHeight: 96,
    paddingTop: 14,
  },
  errorText: {
    color: "#d24747",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  helperText: {
    backgroundColor: "#eef3f7",
    borderRadius: 8,
    color: "#5e6e82",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    padding: 12,
  },
  optionalToggle: {
    ...borderPrimary,
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 9,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 66,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  optionalToggleTitle: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  optionalToggleText: {
    color: "#7b8798",
    fontFamily: fonts.body,
    fontSize: 11,
    marginTop: 2,
  },
  optionalToggleIcon: {
    color: colors.secondary,
    fontFamily: fonts.body,
    fontSize: 24,
    fontWeight: fontWeights.medium,
  },
  optionalFields: {
    gap: 16,
  },
  fieldsRow: {
    flexDirection: "row",
    gap: 12,
  },
  pickerTrigger: {
    ...borderPrimary,
    backgroundColor: "#ffffff",
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: 14,
  },
  pickerTriggerText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 15,
  },
  placeholderText: {
    color: "#8a96a8",
  },
  providerPicker: {
    color: colors.primary,
    minHeight: 190,
  },
  clearButton: {
    alignSelf: "flex-start",
    minHeight: 28,
    justifyContent: "center",
  },
  clearButtonText: {
    color: colors.secondary,
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
  },
  cadenceList: {
    gap: 9,
  },
  cadenceOption: {
    ...borderPrimary,
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 9,
    flexDirection: "row",
    gap: 12,
    minHeight: 68,
    padding: 13,
  },
  cadenceOptionSelected: {
    backgroundColor: "rgba(28, 184, 178, 0.08)",
    borderColor: colors.secondary,
  },
  radio: {
    alignItems: "center",
    borderColor: "#9ba8b9",
    borderRadius: 10,
    borderWidth: 2,
    height: 20,
    justifyContent: "center",
    width: 20,
  },
  radioSelected: {
    borderColor: colors.secondary,
  },
  radioDot: {
    backgroundColor: colors.secondary,
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  cadenceCopy: {
    flex: 1,
    minWidth: 0,
  },
  cadenceLabel: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  cadenceDescription: {
    color: "#647286",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  scheduleDetails: {
    ...borderPrimary,
    backgroundColor: "#ffffff",
    borderRadius: 9,
    gap: 12,
    padding: 14,
  },
  weekdayRow: {
    flexDirection: "row",
    gap: 6,
  },
  weekdayButton: {
    alignItems: "center",
    backgroundColor: "#f4f7fa",
    borderColor: "#d9e1ea",
    borderRadius: 7,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 42,
  },
  weekdayButtonSelected: {
    backgroundColor: colors.secondary,
    borderColor: colors.secondary,
  },
  weekdayText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.bold,
  },
  weekdayTextSelected: {
    color: "#ffffff",
  },
  intervalRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  intervalInput: {
    flex: 0,
    width: 92,
  },
  intervalUnit: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 15,
    fontWeight: fontWeights.semibold,
  },
  reminderHeading: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between",
  },
  reminderHeadingCopy: {
    flex: 1,
    minWidth: 0,
  },
  reminderDescription: {
    color: "#647286",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  requiredLabel: {
    backgroundColor: "rgba(28, 184, 178, 0.12)",
    borderRadius: 999,
    color: colors.secondary,
    fontFamily: fonts.body,
    fontSize: 9,
    fontWeight: fontWeights.bold,
    paddingHorizontal: 8,
    paddingVertical: 5,
    textTransform: "uppercase",
  },
  reminderTimeList: {
    gap: 8,
  },
  reminderTimeRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  reminderTimeButton: {
    alignItems: "center",
    backgroundColor: "#f4f7fa",
    borderColor: "#d9e1ea",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 48,
    paddingHorizontal: 13,
  },
  reminderTimeText: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 16,
    fontWeight: fontWeights.semibold,
  },
  editTimeText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
  },
  removeTimeButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 4,
  },
  removeTimeText: {
    color: "#b53e3e",
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
  },
  noTimesText: {
    color: "#7b8798",
    fontFamily: fonts.body,
    fontSize: 12,
    fontStyle: "italic",
  },
  addTimeButton: {
    alignItems: "center",
    borderColor: colors.primary,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 46,
    paddingHorizontal: 12,
  },
  addTimeButtonText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
  reviewCard: {
    ...borderPrimary,
    backgroundColor: "#ffffff",
    borderRadius: 10,
    paddingHorizontal: 17,
  },
  reviewRow: {
    borderBottomColor: "rgba(31, 53, 87, 0.08)",
    borderBottomWidth: 1,
    gap: 5,
    paddingVertical: 14,
  },
  reviewLabel: {
    color: "#7b8798",
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
    textTransform: "uppercase",
  },
  reviewValue: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 15,
    fontWeight: fontWeights.semibold,
    lineHeight: 21,
  },
  confirmationNotice: {
    backgroundColor: "rgba(31, 53, 87, 0.06)",
    borderLeftColor: colors.primary,
    borderLeftWidth: 3,
    borderRadius: 6,
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  confirmationTitle: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.bold,
  },
  confirmationText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  safetyNotice: {
    backgroundColor: "rgba(28, 184, 178, 0.09)",
    borderColor: "rgba(28, 184, 178, 0.2)",
    borderRadius: 9,
    borderWidth: 1,
    gap: 5,
    padding: 14,
  },
  safetyTitle: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.bold,
  },
  safetyText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  actions: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
  },
  actionSpacer: {
    flex: 1,
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    flex: 1,
    justifyContent: "center",
    minHeight: 50,
    paddingHorizontal: 18,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  secondaryButton: {
    alignItems: "center",
    borderColor: colors.primary,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 50,
    paddingHorizontal: 18,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
});
