import { PickerModal } from "@/components/common/PickerModal";
import { BackButton } from "@/components/common/BackButton";
import { HapticButton } from "@/components/common/HapticButton";
import {
  AppointmentReviewAssignee,
  getAppointmentReviewAssignee,
} from "@/components/appointments/appointment-review-assignee";
import { useAppointmentReviews } from "@/hooks/useAppointmentReviews";
import { useCompleteAppointmentReview } from "@/hooks/useCompleteAppointmentReview";
import { useProviders } from "@/hooks/useProviders";
import { useToast } from "@/store/ToastContext";
import { useAuth } from "@/store/auth/AuthContext";
import { buttonDisabled } from "@/theme/buttons";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type {
  AppointmentReviewActionInput,
  AppointmentReviewOutcome,
} from "@/types/appointment-review";
import { waitForToastPresentation } from "@/utils/navigation-feedback";
import {
  formatVisitWindowMonth,
  getAdjacentVisitWindowDate,
} from "@/utils/provider-visit-window";
import DateTimePicker, {
  DateTimePickerAndroid,
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import * as Haptics from "expo-haptics";
import { router, type Href, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type ActionDraft = AppointmentReviewActionInput & { id: string };
type FollowUpChoice = "none" | "actions" | null;
type NextAppointmentChoice = "scheduled" | "not_scheduled" | "not_needed" | null;
type VisitWindowResponse = "covers" | "separate" | null;
type AppointmentPicker = "date" | "time" | null;

const outcomeOptions: {
  label: string;
  value: AppointmentReviewOutcome;
}[] = [
  { label: "It happened", value: "held" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Rescheduled", value: "rescheduled" },
];

function formatDateForApi(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function parseApiDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDisplayDate(value: string) {
  return parseApiDate(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTimeForApi(date: Date) {
  return [
    String(date.getHours()).padStart(2, "0"),
    String(date.getMinutes()).padStart(2, "0"),
  ].join(":");
}

function parseApiTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
}

function formatDisplayTime(value: Date) {
  return value.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function createInitialAppointmentDate() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date;
}

function createActionDraft(): ActionDraft {
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 7);

  return {
    id: `${Date.now()}-${Math.random()}`,
    title: "",
    notes: "",
    dueDate: formatDateForApi(dueDate),
  };
}

function isFutureDateTime(date: Date, time: Date) {
  const value = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    time.getHours(),
    time.getMinutes(),
  );

  return value.getTime() > Date.now();
}

export default function AppointmentReviewScreen() {
  const { appointmentId } = useLocalSearchParams<{ appointmentId: string }>();
  const numericAppointmentId = Number(appointmentId);
  const { reviews, isLoading, error } = useAppointmentReviews();
  const completeReviewMutation = useCompleteAppointmentReview();
  const { providers, isLoading: areProvidersLoading } = useProviders();
  const { token, user } = useAuth();
  const { showToast } = useToast();
  const [outcome, setOutcome] = useState<AppointmentReviewOutcome | null>(null);
  const [followUpChoice, setFollowUpChoice] =
    useState<FollowUpChoice>(null);
  const [nextAppointmentChoice, setNextAppointmentChoice] =
    useState<NextAppointmentChoice>(null);
  const [actions, setActions] = useState<ActionDraft[]>([]);
  const [activeDateActionId, setActiveDateActionId] = useState<string | null>(
    null,
  );
  const [scheduledDate, setScheduledDate] = useState(
    createInitialAppointmentDate,
  );
  const [scheduledTime, setScheduledTime] = useState(() => new Date());
  const [appointmentPicker, setAppointmentPicker] =
    useState<AppointmentPicker>(null);
  const [visitWindowResponse, setVisitWindowResponse] =
    useState<VisitWindowResponse>(null);
  const review = reviews.find(
    (reviewItem) => reviewItem.appointmentId === numericAppointmentId,
  );
  const assignee = getAppointmentReviewAssignee(
    review?.careMemberId ?? null,
    review?.careMemberName ?? null,
    user?.firstName,
  );
  const selectedProvider = providers.find(
    (provider) => provider.id === review?.providerId,
  );
  const willCreateAppointment =
    outcome === "rescheduled" ||
    (outcome === "held" && nextAppointmentChoice === "scheduled");
  const adjacentVisitWindowDate =
    review && willCreateAppointment
      ? getAdjacentVisitWindowDate(
          selectedProvider,
          formatDateForApi(scheduledDate),
          null,
          review.careMemberId === null ? "self" : String(review.careMemberId),
        )
      : null;
  const canChooseActions =
    outcome !== null && (outcome !== "held" || nextAppointmentChoice !== null);
  const activeDateAction = actions.find(
    (action) => action.id === activeDateActionId,
  );
  const canSubmit = useMemo(() => {
    if (!outcome) return false;
    if (outcome === "held" && !nextAppointmentChoice) return false;
    if (
      willCreateAppointment &&
      !isFutureDateTime(scheduledDate, scheduledTime)
    ) {
      return false;
    }
    if (adjacentVisitWindowDate && !visitWindowResponse) return false;
    if (!followUpChoice) return false;
    if (followUpChoice === "none") return true;
    return (
      actions.length > 0 &&
      actions.every(
        (action) => action.title.trim().length >= 2 && action.dueDate,
      )
    );
  }, [
    actions,
    adjacentVisitWindowDate,
    followUpChoice,
    nextAppointmentChoice,
    outcome,
    scheduledDate,
    scheduledTime,
    visitWindowResponse,
    willCreateAppointment,
  ]);

  function chooseOutcome(nextOutcome: AppointmentReviewOutcome) {
    setOutcome(nextOutcome);
    setVisitWindowResponse(null);

    if (nextOutcome === "rescheduled" && review?.startTime) {
      setScheduledTime(parseApiTime(review.startTime));
    }

    if (nextOutcome !== "held") setNextAppointmentChoice(null);
  }

  function chooseNextAppointment(nextChoice: Exclude<NextAppointmentChoice, null>) {
    setNextAppointmentChoice(nextChoice);
    if (nextChoice === "scheduled" && review?.startTime) {
      setScheduledTime(parseApiTime(review.startTime));
    }
  }

  function updateScheduledDate(date: Date) {
    setScheduledDate(date);
    setVisitWindowResponse(null);
  }

  function chooseFollowUp(nextChoice: Exclude<FollowUpChoice, null>) {
    setFollowUpChoice(nextChoice);
    if (nextChoice === "none") {
      setActions([]);
    } else if (actions.length === 0) {
      setActions([createActionDraft()]);
    }
  }

  function updateAction(
    actionId: string,
    field: "title" | "notes" | "dueDate",
    value: string,
  ) {
    setActions((current) =>
      current.map((action) =>
        action.id === actionId ? { ...action, [field]: value } : action,
      ),
    );
  }

  function openDatePicker(action: ActionDraft) {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: parseApiDate(action.dueDate),
        mode: "date",
        minimumDate: new Date(),
        onChange: (event, date) => {
          if (event.type === "set" && date) {
            updateAction(action.id, "dueDate", formatDateForApi(date));
          }
        },
      });
      return;
    }

    setActiveDateActionId(action.id);
  }

  function openAppointmentPicker(mode: Exclude<AppointmentPicker, null>) {
    const value = mode === "date" ? scheduledDate : scheduledTime;

    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value,
        mode,
        ...(mode === "date" ? { minimumDate: new Date() } : {}),
        onChange: (event, date) => {
          if (event.type !== "set" || !date) return;

          if (mode === "date") {
            updateScheduledDate(date);
          } else {
            setScheduledTime(date);
          }
        },
      });
      return;
    }

    setAppointmentPicker(mode);
  }

  async function submitReview() {
    if (!token || !outcome || !canSubmit) return;

    try {
      const scheduledAppointment = willCreateAppointment
        ? {
            date: formatDateForApi(scheduledDate),
            startTime: formatTimeForApi(scheduledTime),
            timezone:
              Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
            providerVisitWindowDate:
              visitWindowResponse === "covers"
                ? adjacentVisitWindowDate
                : null,
          }
        : undefined;
      const result = await completeReviewMutation.mutateAsync([
        {
          appointmentId: numericAppointmentId,
          outcome,
          actions:
            followUpChoice === "actions"
              ? actions.map(({ title, notes, dueDate }) => ({
                  title: title.trim(),
                  notes: notes?.trim() || undefined,
                  dueDate,
                }))
              : [],
          replacementAppointment:
            outcome === "rescheduled"
              ? scheduledAppointment
              : undefined,
          nextAppointment:
            outcome === "held" && nextAppointmentChoice === "scheduled"
              ? scheduledAppointment
              : undefined,
        },
        token,
      ]);
      const createdCount = result.review.createdTaskIds.length;
      const createdAppointmentId =
        result.review.followUpAppointmentId ??
        result.review.replacementAppointmentId;

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(
        createdAppointmentId && createdCount > 0
          ? `Appointment and ${createdCount} ${
              createdCount === 1 ? "action" : "actions"
            } created`
          : createdAppointmentId
            ? result.review.followUpAppointmentId
              ? "Next appointment added"
              : "New appointment created"
            : createdCount > 0
          ? `${createdCount} Health ${createdCount === 1 ? "Action" : "Actions"} added`
          : "Visit follow-up completed",
        "success",
      );
      await waitForToastPresentation();
      if (createdAppointmentId) {
        router.replace(
          `/appointments/${createdAppointmentId}` as Href,
        );
      } else {
        router.dismissTo("/appointments/reviews" as Href);
      }
    } catch (submitError) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast(
        submitError instanceof Error
          ? submitError.message
          : "Unable to complete this follow-up",
        "error",
      );
    }
  }

  if (isLoading || areProvidersLoading) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.centeredState}>
          <ActivityIndicator color={colors.secondary} />
          <Text style={styles.stateText}>Loading visit follow-up...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !review) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.centeredState}>
          <Text style={styles.stateTitle}>Follow-up not available</Text>
          <Text style={styles.stateText}>
            {error || "This visit may have already been completed."}
          </Text>
          <HapticButton
            onPress={() => router.dismissTo("/appointments/reviews" as Href)}
            style={styles.returnButton}
          >
            <Text style={styles.returnButtonText}>Return to recent visits</Text>
          </HapticButton>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
      >
        <BackButton href="/appointments/reviews" navigationMode="dismiss" />

        <View style={styles.header}>
          <Text style={styles.eyebrow}>Visit follow-up</Text>
          <AppointmentReviewAssignee
            careMemberId={review.careMemberId}
            careMemberName={review.careMemberName}
            ownerName={user?.firstName}
          />
          <Text style={styles.title}>{review.title}</Text>
          <Text style={styles.visitMeta}>
            {formatDisplayDate(review.date)}
            {review.doctorName ? ` · ${review.doctorName}` : ""}
          </Text>
          <Text style={styles.headerCopy}>
            This helps MyDocDay close the visit and organize any next steps.
          </Text>
        </View>

        <View style={styles.questionSection}>
          <Text style={styles.questionTitle}>
            {`Did ${assignee.possessive} appointment happen?`}
          </Text>
          <View style={styles.optionRow}>
            {outcomeOptions.map((option) => (
              <HapticButton
                key={option.value}
                onPress={() => chooseOutcome(option.value)}
                style={[
                  styles.optionButton,
                  outcome === option.value ? styles.optionButtonActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    outcome === option.value ? styles.optionTextActive : null,
                  ]}
                >
                  {option.label}
                </Text>
              </HapticButton>
            ))}
          </View>
        </View>

        {outcome === "held" ? (
          <View style={styles.questionSection}>
            <Text style={styles.questionTitle}>
              Was the next appointment scheduled?
            </Text>
            <Text style={styles.questionCopy}>
              Add it while the visit details are fresh, or leave it for later.
            </Text>
            <View style={styles.followUpOptions}>
              {[
                { label: "Yes, add it", value: "scheduled" },
                { label: "Not yet", value: "not_scheduled" },
                { label: "No follow-up needed", value: "not_needed" },
              ].map((option) => {
                const isActive = nextAppointmentChoice === option.value;

                return (
                  <HapticButton
                    key={option.value}
                    onPress={() =>
                      chooseNextAppointment(
                        option.value as Exclude<NextAppointmentChoice, null>,
                      )
                    }
                    style={[
                      styles.followUpButton,
                      isActive ? styles.followUpButtonActive : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.followUpText,
                        isActive ? styles.followUpTextActive : null,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </HapticButton>
                );
              })}
            </View>
          </View>
        ) : null}

        {willCreateAppointment ? (
          <View style={styles.questionSection}>
            <Text style={styles.questionTitle}>
              {outcome === "rescheduled"
                ? "When is the new appointment?"
                : "When is the next appointment?"}
            </Text>
            <View style={styles.replacementFields}>
              <View style={styles.replacementField}>
                <Text style={styles.label}>
                  {outcome === "rescheduled" ? "New date *" : "Next date *"}
                </Text>
                <HapticButton
                  onPress={() => openAppointmentPicker("date")}
                  style={styles.dateButton}
                >
                  <Text style={styles.dateButtonText}>
                    {formatDisplayDate(formatDateForApi(scheduledDate))}
                  </Text>
                </HapticButton>
              </View>
              <View style={styles.replacementField}>
                <Text style={styles.label}>
                  {outcome === "rescheduled" ? "New time *" : "Next time *"}
                </Text>
                <HapticButton
                  onPress={() => openAppointmentPicker("time")}
                  style={styles.dateButton}
                >
                  <Text style={styles.dateButtonText}>
                    {formatDisplayTime(scheduledTime)}
                  </Text>
                </HapticButton>
              </View>
            </View>
            {!isFutureDateTime(scheduledDate, scheduledTime) ? (
              <Text style={styles.validationText}>
                Choose a date and time in the future.
              </Text>
            ) : null}

            {adjacentVisitWindowDate ? (
              <View style={styles.visitWindowQuestion}>
                <Text style={styles.label}>
                  Does this count as {assignee.possessive}{" "}
                  {formatVisitWindowMonth(adjacentVisitWindowDate)} routine
                  visit? *
                </Text>
                <View style={styles.optionRow}>
                  {[
                    { label: "Yes, it does", value: "covers" },
                    { label: "No, it is separate", value: "separate" },
                  ].map((option) => {
                    const isActive = visitWindowResponse === option.value;

                    return (
                      <HapticButton
                        key={option.value}
                        onPress={() =>
                          setVisitWindowResponse(
                            option.value as Exclude<VisitWindowResponse, null>,
                          )
                        }
                        style={[
                          styles.optionButton,
                          isActive ? styles.optionButtonActive : null,
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionText,
                            isActive ? styles.optionTextActive : null,
                          ]}
                        >
                          {option.label}
                        </Text>
                      </HapticButton>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        {canChooseActions ? (
          <View style={styles.questionSection}>
            <Text style={styles.questionTitle}>
              {outcome === "held"
                ? "Did you leave with any next steps?"
                : outcome === "rescheduled"
                  ? "Anything to do before the new appointment?"
                  : "Do you need to take any next steps?"}
            </Text>
            <View style={styles.followUpOptions}>
              <HapticButton
                onPress={() => chooseFollowUp("none")}
                style={[
                  styles.followUpButton,
                  followUpChoice === "none" ? styles.followUpButtonActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.followUpText,
                    followUpChoice === "none" ? styles.followUpTextActive : null,
                  ]}
                >
                  No action items
                </Text>
              </HapticButton>
              <HapticButton
                onPress={() => chooseFollowUp("actions")}
                style={[
                  styles.followUpButton,
                  followUpChoice === "actions"
                    ? styles.followUpButtonActive
                    : null,
                ]}
              >
                <Text
                  style={[
                    styles.followUpText,
                    followUpChoice === "actions"
                      ? styles.followUpTextActive
                      : null,
                  ]}
                >
                  Add action items
                </Text>
              </HapticButton>
            </View>
          </View>
        ) : null}

        {canChooseActions && followUpChoice === "actions" ? (
          <View style={styles.actionsSection}>
            {actions.map((action, index) => (
              <View key={action.id} style={styles.actionCard}>
                <View style={styles.actionHeader}>
                  <Text style={styles.actionHeading}>Health Action {index + 1}</Text>
                  {actions.length > 1 ? (
                    <HapticButton
                      onPress={() =>
                        setActions((current) =>
                          current.filter((item) => item.id !== action.id),
                        )
                      }
                      style={styles.removeButton}
                    >
                      <Text style={styles.removeButtonText}>Remove</Text>
                    </HapticButton>
                  ) : null}
                </View>
                <View style={styles.fieldStack}>
                  <Text style={styles.label}>What needs to happen? *</Text>
                  <TextInput
                    maxLength={150}
                    onChangeText={(value) =>
                      updateAction(action.id, "title", value)
                    }
                    placeholder="Schedule MRI, call provider, complete labs..."
                    placeholderTextColor="#8a96a6"
                    style={styles.input}
                    value={action.title}
                  />
                </View>

                <View style={styles.fieldStack}>
                  <Text style={styles.label}>Details</Text>
                  <TextInput
                    maxLength={2000}
                    multiline
                    onChangeText={(value) =>
                      updateAction(action.id, "notes", value)
                    }
                    placeholder="Add anything you want to remember"
                    placeholderTextColor="#8a96a6"
                    style={[styles.input, styles.notesInput]}
                    textAlignVertical="top"
                    value={action.notes}
                  />
                </View>

                <View style={styles.fieldStack}>
                  <Text style={styles.label}>Due date *</Text>
                  <HapticButton
                    onPress={() => openDatePicker(action)}
                    style={styles.dateButton}
                  >
                    <Text style={styles.dateButtonText}>
                      {formatDisplayDate(action.dueDate)}
                    </Text>
                  </HapticButton>
                </View>
              </View>
            ))}

            {actions.length < 8 ? (
              <HapticButton
                onPress={() => setActions((current) => [...current, createActionDraft()])}
                style={styles.addAnotherButton}
              >
                <Text style={styles.addAnotherText}>+ Add another action</Text>
              </HapticButton>
            ) : null}
          </View>
        ) : null}

        <HapticButton
          disabled={!canSubmit || completeReviewMutation.isPending}
          onPress={submitReview}
          style={[
            styles.submitButton,
            !canSubmit || completeReviewMutation.isPending
              ? buttonDisabled
              : null,
          ]}
        >
          <Text style={styles.submitButtonText}>
            {completeReviewMutation.isPending
              ? "Saving Follow-Up..."
              : willCreateAppointment
                ? "Create Appointment & Finish"
                : `Complete ${assignee.possessive} Follow-Up`}
          </Text>
        </HapticButton>
      </ScrollView>

      <PickerModal
        onClose={() => setActiveDateActionId(null)}
        onDone={() => setActiveDateActionId(null)}
        title="Choose due date"
        visible={Boolean(activeDateAction)}
      >
        {activeDateAction ? (
          <DateTimePicker
            display="spinner"
            minimumDate={new Date()}
            mode="date"
            onChange={(_event: DateTimePickerEvent, date?: Date) => {
              if (date) {
                updateAction(
                  activeDateAction.id,
                  "dueDate",
                  formatDateForApi(date),
                );
              }
            }}
            value={parseApiDate(activeDateAction.dueDate)}
          />
        ) : null}
      </PickerModal>

      <PickerModal
        onClose={() => setAppointmentPicker(null)}
        onDone={() => setAppointmentPicker(null)}
        title={
          appointmentPicker === "time"
            ? "Choose appointment time"
            : "Choose appointment date"
        }
        visible={Boolean(appointmentPicker)}
      >
        {appointmentPicker ? (
          <DateTimePicker
            display="spinner"
            {...(appointmentPicker === "date"
              ? { minimumDate: new Date() }
              : {})}
            mode={appointmentPicker}
            onChange={(_event: DateTimePickerEvent, date?: Date) => {
              if (!date) return;

              if (appointmentPicker === "date") {
                updateScheduledDate(date);
              } else {
                setScheduledTime(date);
              }
            }}
            value={
              appointmentPicker === "date" ? scheduledDate : scheduledTime
            }
          />
        ) : null}
      </PickerModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#f4f7fa", flex: 1 },
  content: { gap: 22, paddingBottom: 120, paddingHorizontal: 24, paddingTop: 16 },
  header: { gap: 5 },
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
    fontSize: 28,
    fontWeight: fontWeights.bold,
    lineHeight: 34,
  },
  visitMeta: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  headerCopy: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 3,
  },
  questionSection: {
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.11)",
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  questionTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 18,
    fontWeight: fontWeights.semibold,
    lineHeight: 24,
  },
  questionCopy: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  optionRow: { flexDirection: "row", gap: 7 },
  optionButton: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: "#d9e1ea",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 5,
  },
  optionButtonActive: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  optionText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.semibold,
    textAlign: "center",
  },
  optionTextActive: { color: "#ffffff" },
  followUpOptions: { gap: 8 },
  followUpButton: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: "#d9e1ea",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 46,
  },
  followUpButtonActive: { borderColor: colors.secondary, borderWidth: 2 },
  followUpText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  followUpTextActive: { color: colors.secondary },
  replacementFields: { flexDirection: "row", gap: 10 },
  replacementField: { flex: 1, gap: 6, minWidth: 0 },
  visitWindowQuestion: {
    borderTopColor: "rgba(31, 53, 87, 0.1)",
    borderTopWidth: 1,
    gap: 9,
    marginTop: 4,
    paddingTop: 14,
  },
  validationText: {
    color: "#d24747",
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  actionsSection: { gap: 12 },
  actionCard: {
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.11)",
    borderRadius: 8,
    borderWidth: 1,
    gap: 14,
    padding: 16,
  },
  actionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  actionHeading: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 16,
    fontWeight: fontWeights.semibold,
  },
  removeButton: { minHeight: 30, paddingHorizontal: 5, justifyContent: "center" },
  removeButtonText: {
    color: "#d24747",
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.semibold,
  },
  fieldStack: { gap: 6 },
  label: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },
  input: {
    backgroundColor: "#ffffff",
    borderColor: "#d9e1ea",
    borderRadius: 8,
    borderWidth: 1,
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 15,
    minHeight: 50,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  notesInput: { minHeight: 90 },
  dateButton: {
    backgroundColor: "#ffffff",
    borderColor: "#d9e1ea",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 50,
    paddingHorizontal: 13,
  },
  dateButtonText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 15,
    fontWeight: fontWeights.semibold,
  },
  addAnotherButton: {
    alignItems: "center",
    borderColor: "rgba(31, 53, 87, 0.14)",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 45,
  },
  addAnotherText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 13,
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
    fontSize: 15,
    fontWeight: fontWeights.semibold,
  },
  centeredState: { alignItems: "center", flex: 1, justifyContent: "center", padding: 24 },
  stateTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 21,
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
    backgroundColor: colors.primary,
    borderRadius: 8,
    justifyContent: "center",
    marginTop: 18,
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
