import { DateTimePickerModal } from "@/components/common/DateTimePickerModal";
import { HapticButton } from "@/components/common/HapticButton";
import { borderPrimary } from "@/theme/borders";
import { buttonDisabled } from "@/theme/buttons";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type {
  MedicationLogFormSubmission,
  MedicationLogEntryType,
} from "@/types/medication-log";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

const entryTypeOptions: {
  description: string;
  label: string;
  value: MedicationLogEntryType;
}[] = [
  {
    description: "Record something you noticed or experienced.",
    label: "Symptom or observation",
    value: "observation",
  },
  {
    description: "Keep a general, timestamped medication note.",
    label: "General note",
    value: "note",
  },
  {
    description: "Save a question you want to ask at a future visit.",
    label: "Question for provider",
    value: "provider_question",
  },
];

export function MedicationLogForm({
  initialDescription = "",
  initialCareTaskId,
  initialOccurredAt,
  initialType = "observation",
  medicationId,
  mode = "create",
  onSubmit,
}: {
  initialDescription?: string;
  initialCareTaskId?: number | null;
  initialOccurredAt?: string;
  initialType?: MedicationLogEntryType;
  medicationId: number;
  mode?: "create" | "edit";
  onSubmit: (submission: MedicationLogFormSubmission) => void | Promise<void>;
}) {
  const [entryType, setEntryType] =
    useState<MedicationLogEntryType>(initialType);
  const [description, setDescription] = useState(initialDescription);
  const [occurredAt, setOccurredAt] = useState(() =>
    initialOccurredAt ? new Date(initialOccurredAt) : new Date(),
  );
  const [activePicker, setActivePicker] = useState<
    "date" | "time" | "dueDate" | null
  >(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createHealthAction, setCreateHealthAction] = useState(false);
  const [healthActionDueDate, setHealthActionDueDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    date.setHours(0, 0, 0, 0);
    return date;
  });
  const [validationTime, setValidationTime] = useState(() => Date.now());
  const isFuture = occurredAt.getTime() > validationTime + 60_000;
  const hasLinkedHealthAction = Boolean(initialCareTaskId);
  const shouldCreateHealthAction =
    entryType === "provider_question" && createHealthAction;
  const canSubmit =
    description.trim().length > 0 &&
    !isFuture &&
    (!shouldCreateHealthAction || description.trim().length >= 2) &&
    !isSubmitting;

  function selectEntryType(value: MedicationLogEntryType) {
    if (hasLinkedHealthAction) return;

    setEntryType(value);
    setActivePicker(null);

    if (value === "provider_question") {
      setOccurredAt(new Date());
    }

    if (value !== "provider_question") {
      setCreateHealthAction(false);
    }
  }

  function applyDate(value: Date) {
    const next = new Date(occurredAt);
    next.setFullYear(value.getFullYear(), value.getMonth(), value.getDate());
    setOccurredAt(next);
    setValidationTime(Date.now());
    setActivePicker(null);
  }

  function applyTime(value: Date) {
    const next = new Date(occurredAt);
    next.setHours(value.getHours(), value.getMinutes(), 0, 0);
    setOccurredAt(next);
    setValidationTime(Date.now());
    setActivePicker(null);
  }

  async function handleSubmit() {
    if (!canSubmit) return;

    setIsSubmitting(true);
    try {
      const shouldSetQuestionCreationTime =
        entryType === "provider_question" &&
        !(mode === "edit" && initialType === "provider_question");

      await onSubmit({
        createHealthAction: shouldCreateHealthAction,
        healthActionDueDate: shouldCreateHealthAction
          ? formatDateForApi(healthActionDueDate)
          : undefined,
        logEntry: {
          medicationId,
          entryType,
          description: description.trim(),
          occurredAt: shouldSetQuestionCreationTime
            ? new Date().toISOString()
            : occurredAt.toISOString(),
          ...(initialCareTaskId ? { careTaskId: initialCareTaskId } : {}),
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>What are you logging?</Text>
          <Text style={styles.sectionHelper}>
            Choose the label that will make this entry easy to find later.
          </Text>
          <View style={styles.optionList}>
            {entryTypeOptions.map((option) => {
              const selected = option.value === entryType;
              return (
                <HapticButton
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  disabled={hasLinkedHealthAction}
                  key={option.value}
                  onPress={() => selectEntryType(option.value)}
                  style={[
                    styles.option,
                    selected ? styles.optionSelected : null,
                  ]}
                >
                  <View
                    style={[
                      styles.radio,
                      selected ? styles.radioSelected : null,
                    ]}
                  >
                    {selected ? <View style={styles.radioDot} /> : null}
                  </View>
                  <View style={styles.optionCopy}>
                    <Text style={styles.optionLabel}>{option.label}</Text>
                    <Text style={styles.optionDescription}>
                      {option.description}
                    </Text>
                  </View>
                </HapticButton>
              );
            })}
          </View>
          {hasLinkedHealthAction ? (
            <Text style={styles.linkedHelper}>
              This entry already created a Health Action, so its type cannot be
              changed here.
            </Text>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>What would you like to remember? *</Text>
          <TextInput
            accessibilityLabel="Medication log details"
            maxLength={1000}
            multiline
            onChangeText={setDescription}
            placeholder="Enter what you noticed, a note, or a question in your own words."
            placeholderTextColor="#8995a6"
            style={styles.textArea}
            textAlignVertical="top"
            value={description}
          />
          <Text style={styles.characterCount}>{description.length}/1000</Text>
          {shouldCreateHealthAction && description.trim().length < 2 ? (
            <Text style={styles.errorText}>
              Enter at least 2 characters to create a Health Action.
            </Text>
          ) : null}
        </View>

        {entryType !== "provider_question" ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {entryType === "observation"
                ? "When did you notice this?"
                : "Timestamp"}
            </Text>
            <Text style={styles.sectionHelper}>
              Choose the date and time you want attached to this entry.
            </Text>
            <View style={styles.dateTimeRow}>
              <HapticButton
                onPress={() => setActivePicker("date")}
                style={styles.dateTimeButton}
              >
                <Text style={styles.dateTimeLabel}>Date</Text>
                <Text style={styles.dateTimeValue}>
                  {formatDate(occurredAt)}
                </Text>
              </HapticButton>
              <HapticButton
                onPress={() => setActivePicker("time")}
                style={styles.dateTimeButton}
              >
                <Text style={styles.dateTimeLabel}>Time</Text>
                <Text style={styles.dateTimeValue}>
                  {formatTime(occurredAt)}
                </Text>
              </HapticButton>
            </View>
            {isFuture ? (
              <Text style={styles.errorText}>
                Choose a time that has already occurred.
              </Text>
            ) : null}
          </View>
        ) : null}

        {entryType === "provider_question" ? (
          <View style={styles.section}>
            {hasLinkedHealthAction ? (
              <View style={styles.linkedActionState}>
                <Text style={styles.linkedActionTitle}>
                  Health Action created
                </Text>
                <Text style={styles.sectionHelper}>
                  The action remains in Health Actions and can be managed there.
                  Editing this log entry does not update that action.
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.toggleRow}>
                  <View style={styles.toggleCopy}>
                    <Text style={styles.sectionTitle}>
                      Create a Health Action?
                    </Text>
                    <Text style={styles.sectionHelper}>
                      Turn this question into a task so it does not get lost.
                    </Text>
                  </View>
                  <Switch
                    accessibilityLabel="Create a Health Action from this question"
                    ios_backgroundColor="#cbd3dd"
                    onValueChange={setCreateHealthAction}
                    thumbColor="#ffffff"
                    trackColor={{ false: "#cbd3dd", true: colors.secondary }}
                    value={createHealthAction}
                  />
                </View>

                {createHealthAction ? (
                  <View style={styles.dueDateArea}>
                    <Text style={styles.label}>Health Action due date *</Text>
                    <HapticButton
                      onPress={() => setActivePicker("dueDate")}
                      style={styles.fullDateButton}
                    >
                      <Text style={styles.dateTimeLabel}>Due date</Text>
                      <Text style={styles.dateTimeValue}>
                        {formatDate(healthActionDueDate)}
                      </Text>
                    </HapticButton>
                    <Text style={styles.actionHelper}>
                      The question will be copied into a separate Health Action
                      for this medication&apos;s assigned person.
                    </Text>
                  </View>
                ) : null}
              </>
            )}
          </View>
        ) : null}

        <HapticButton
          accessibilityState={{ disabled: !canSubmit }}
          disabled={!canSubmit}
          onPress={handleSubmit}
          style={[styles.submitButton, !canSubmit ? buttonDisabled : null]}
        >
          <Text style={styles.submitButtonText}>
            {isSubmitting
              ? "Saving..."
              : mode === "edit"
                ? "Save Changes"
                : "Save Log Entry"}
          </Text>
        </HapticButton>

        <View style={styles.safetyCard}>
          <Text style={styles.safetyTitle}>A private organizational note</Text>
          <Text style={styles.safetyText}>
            MyDocDay records what you enter. It does not determine whether a
            medication caused an observation, monitor this entry, or share it
            with a healthcare professional.
          </Text>
        </View>
      </ScrollView>

      <DateTimePickerModal
        maximumDate={new Date()}
        mode="date"
        onClose={() => setActivePicker(null)}
        onDone={applyDate}
        title="Log date"
        value={occurredAt}
        visible={activePicker === "date"}
      />
      <DateTimePickerModal
        mode="time"
        onClose={() => setActivePicker(null)}
        onDone={applyTime}
        title="Log time"
        value={occurredAt}
        visible={activePicker === "time"}
      />
      <DateTimePickerModal
        maximumDate={new Date(2100, 11, 31)}
        minimumDate={startOfToday()}
        mode="date"
        onClose={() => setActivePicker(null)}
        onDone={(value) => {
          value.setHours(0, 0, 0, 0);
          setHealthActionDueDate(value);
          setActivePicker(null);
        }}
        title="Health Action due date"
        value={healthActionDueDate}
        visible={activePicker === "dueDate"}
      />
    </>
  );
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(value);
}

function formatTime(value: Date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(value);
}

function formatDateForApi(value: Date) {
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0"),
  ].join("-");
}

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

const styles = StyleSheet.create({
  content: { gap: 16, paddingBottom: 120 },
  section: {
    ...borderPrimary,
    backgroundColor: "#ffffff",
    borderRadius: 10,
    gap: 9,
    padding: 17,
  },
  sectionTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 17,
    fontWeight: fontWeights.semibold,
  },
  sectionHelper: {
    color: "#647286",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  optionList: { gap: 9, marginTop: 3 },
  option: {
    alignItems: "flex-start",
    borderColor: "#d9e1ea",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 11,
    padding: 13,
  },
  optionSelected: { borderColor: colors.primary, borderWidth: 2, padding: 12 },
  radio: {
    alignItems: "center",
    borderColor: "#9aa5b4",
    borderRadius: 10,
    borderWidth: 1,
    height: 20,
    justifyContent: "center",
    marginTop: 1,
    width: 20,
  },
  radioSelected: { borderColor: colors.primary, borderWidth: 2 },
  radioDot: {
    backgroundColor: colors.primary,
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  optionCopy: { flex: 1, gap: 3 },
  optionLabel: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  optionDescription: {
    color: "#647286",
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
  },
  linkedHelper: {
    color: "#647286",
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 17,
  },
  label: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
  textArea: {
    borderColor: "#cfd8e3",
    borderRadius: 8,
    borderWidth: 1,
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    minHeight: 132,
    padding: 13,
  },
  characterCount: {
    color: "#7b8798",
    fontFamily: fonts.body,
    fontSize: 10,
    textAlign: "right",
  },
  dateTimeRow: { flexDirection: "row", gap: 10, marginTop: 3 },
  dateTimeButton: {
    borderColor: "#cfd8e3",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    gap: 4,
    minHeight: 64,
    padding: 11,
  },
  dateTimeLabel: {
    color: "#7b8798",
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
  dateTimeValue: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
  errorText: {
    color: "#c84040",
    fontFamily: fonts.body,
    fontSize: 11,
  },
  toggleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    justifyContent: "space-between",
  },
  toggleCopy: { flex: 1, gap: 4 },
  dueDateArea: {
    borderTopColor: "rgba(31, 53, 87, 0.09)",
    borderTopWidth: 1,
    gap: 8,
    paddingTop: 12,
  },
  fullDateButton: {
    borderColor: "#cfd8e3",
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    minHeight: 64,
    padding: 11,
  },
  actionHelper: {
    color: "#647286",
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 17,
  },
  linkedActionState: {
    backgroundColor: "rgba(28, 184, 178, 0.1)",
    borderRadius: 8,
    gap: 5,
    padding: 13,
  },
  linkedActionTitle: {
    color: "#39716f",
    fontFamily: fonts.heading,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  submitButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 50,
  },
  submitButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.bold,
  },
  safetyCard: {
    backgroundColor: "#e9edf2",
    borderLeftColor: colors.primary,
    borderLeftWidth: 3,
    borderRadius: 8,
    gap: 5,
    padding: 15,
  },
  safetyTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
  safetyText: {
    color: "#5d6979",
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 17,
  },
});
