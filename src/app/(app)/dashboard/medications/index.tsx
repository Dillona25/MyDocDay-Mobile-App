import { HapticButton } from "@/components/common/HapticButton";
import { MedicationCard } from "@/components/medications/medication-card";
import { ReorderableMedicationCard } from "@/components/medications/reorderable-medication-card";
import { useMedicationOrder } from "@/hooks/useMedicationOrder";
import { useMedications } from "@/hooks/useMedications";
import { useToast } from "@/store/ToastContext";
import { useAuth } from "@/store/auth/AuthContext";
import { useCareScope } from "@/store/care-scope/CareScopeContext";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type { MedicationStatus } from "@/types/medication";
import * as Haptics from "expo-haptics";
import { router, type Href, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  LayoutAnimation,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  UIManager,
  View,
  type LayoutChangeEvent,
} from "react-native";

const autoScrollStep = 8;
const autoScrollIntervalMs = 16;
const topAutoScrollBoundary = 120;
const bottomAutoScrollBoundary = 150;

const statusFilters: { label: string; value: MedicationStatus }[] = [
  { label: "Active", value: "active" },
  { label: "Paused", value: "paused" },
  { label: "Completed", value: "completed" },
];

type MedicationLayout = { height: number; y: number };
type ActiveDrag = {
  height: number;
  id: number;
  rawTranslationY: number;
  startScrollOffset: number;
  startY: number;
};

export default function MedicationsScreen() {
  const scrollRef = useRef<ScrollView>(null);
  const { user } = useAuth();
  const { showToast } = useToast();
  const { matchesCareMember } = useCareScope();
  const { error, isLoading, medications, refreshMedications } =
    useMedications();
  const medicationIds = useMemo(
    () => medications.map((medication) => medication.id),
    [medications],
  );
  const {
    isLoading: isOrderLoading,
    order: medicationOrder,
    persistOrder,
  } = useMedicationOrder(medicationIds);
  const [activeFilter, setActiveFilter] =
    useState<MedicationStatus>("active");
  const [isReordering, setIsReordering] = useState(false);
  const [draftOrder, setDraftOrder] = useState<number[]>([]);
  const [activeMedicationId, setActiveMedicationId] = useState<number | null>(
    null,
  );
  const scrollOffset = useRef(0);
  const viewportHeight = useRef(Dimensions.get("window").height);
  const contentHeight = useRef(0);
  const layouts = useRef<Record<number, MedicationLayout>>({});
  const activeDrag = useRef<ActiveDrag | null>(null);
  const dragTranslateY = useRef(new Animated.Value(0)).current;
  const draftOrderRef = useRef(draftOrder);
  const autoScrollDirection = useRef<-1 | 0 | 1>(0);
  const autoScrollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const updateDragPositionRef = useRef<() => void>(() => undefined);
  const isSavingOrder = useRef(false);
  const medicationById = useMemo(
    () => new Map(medications.map((medication) => [medication.id, medication])),
    [medications],
  );
  const orderedMedications = medicationOrder
    .map((id) => medicationById.get(id))
    .filter((medication) => medication !== undefined);
  const filteredMedications = orderedMedications.filter(
    (medication) =>
      medication.status === activeFilter &&
      matchesCareMember(medication.careMemberId),
  );
  const visibleMedications = isReordering
    ? draftOrder
        .map((id) => medicationById.get(id))
        .filter((medication) => medication !== undefined)
    : filteredMedications;

  useEffect(() => {
    if (
      Platform.OS === "android" &&
      UIManager.setLayoutAnimationEnabledExperimental
    ) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  useEffect(
    () => () => {
      if (autoScrollTimer.current) clearInterval(autoScrollTimer.current);
    },
    [],
  );

  const updateDragPosition = useCallback(() => {
    const drag = activeDrag.current;
    if (!drag) return;

    const effectiveTranslationY =
      drag.rawTranslationY +
      scrollOffset.current -
      drag.startScrollOffset;
    const currentY = layouts.current[drag.id]?.y ?? drag.startY;
    dragTranslateY.setValue(
      effectiveTranslationY + drag.startY - currentY,
    );

    const draggedCenter = drag.startY + drag.height / 2 + effectiveTranslationY;
    const orderWithoutActive = draftOrderRef.current.filter(
      (id) => id !== drag.id,
    );
    let targetIndex = orderWithoutActive.length;

    for (let index = 0; index < orderWithoutActive.length; index += 1) {
      const layout = layouts.current[orderWithoutActive[index]];

      if (layout && draggedCenter < layout.y + layout.height / 2) {
        targetIndex = index;
        break;
      }
    }

    const nextOrder = [...orderWithoutActive];
    nextOrder.splice(targetIndex, 0, drag.id);

    if (nextOrder.some((id, index) => id !== draftOrderRef.current[index])) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      draftOrderRef.current = nextOrder;
      setDraftOrder(nextOrder);
    }
  }, [dragTranslateY]);
  updateDragPositionRef.current = updateDragPosition;

  const stopAutoScroll = useCallback(() => {
    autoScrollDirection.current = 0;

    if (autoScrollTimer.current) {
      clearInterval(autoScrollTimer.current);
      autoScrollTimer.current = null;
    }
  }, []);

  const startAutoScroll = useCallback(
    (direction: -1 | 0 | 1) => {
      if (direction === autoScrollDirection.current) return;
      stopAutoScroll();
      autoScrollDirection.current = direction;

      if (direction === 0) return;

      autoScrollTimer.current = setInterval(() => {
        const maximumOffset = Math.max(
          0,
          contentHeight.current - viewportHeight.current,
        );
        const nextOffset = Math.max(
          0,
          Math.min(
            maximumOffset,
            scrollOffset.current + direction * autoScrollStep,
          ),
        );

        if (nextOffset === scrollOffset.current) return;

        scrollOffset.current = nextOffset;
        scrollRef.current?.scrollTo({ animated: false, y: nextOffset });
        updateDragPositionRef.current();
      }, autoScrollIntervalMs);
    },
    [stopAutoScroll],
  );

  const handleMedicationLayout = useCallback(
    (medicationId: number, event: LayoutChangeEvent) => {
      const { height, y } = event.nativeEvent.layout;
      layouts.current[medicationId] = { height, y };

      if (activeDrag.current?.id === medicationId) {
        updateDragPositionRef.current();
      }
    },
    [],
  );

  const handleDragStart = useCallback(
    (medicationId: number) => {
      if (isSavingOrder.current) return;
      const layout = layouts.current[medicationId];
      if (!layout) return;

      const nextOrder = filteredMedications.map(
        (medication) => medication.id,
      );
      draftOrderRef.current = nextOrder;
      setDraftOrder(nextOrder);
      setIsReordering(true);

      dragTranslateY.stopAnimation();
      dragTranslateY.setValue(0);
      activeDrag.current = {
        height: layout.height,
        id: medicationId,
        rawTranslationY: 0,
        startScrollOffset: scrollOffset.current,
        startY: layout.y,
      };
      setActiveMedicationId(medicationId);
    },
    [dragTranslateY, filteredMedications],
  );

  const persistVisibleOrder = useCallback(
    async (nextVisibleOrder: number[]) => {
      if (isSavingOrder.current) return;

      isSavingOrder.current = true;
      const visibleIdSet = new Set(nextVisibleOrder);
      let nextVisibleIndex = 0;
      const nextMedicationOrder = medicationOrder.map((id) =>
        visibleIdSet.has(id) ? nextVisibleOrder[nextVisibleIndex++] : id,
      );

      try {
        await persistOrder(nextMedicationOrder);
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => undefined);
      } catch {
        showToast("Unable to save the medication order.", "error");
      } finally {
        isSavingOrder.current = false;
        setIsReordering(false);
      }
    },
    [medicationOrder, persistOrder, showToast],
  );

  const handleDragMove = useCallback(
    (medicationId: number, translationY: number, screenY: number) => {
      const drag = activeDrag.current;
      if (!drag || drag.id !== medicationId) return;

      drag.rawTranslationY = translationY;
      updateDragPositionRef.current();

      const screenHeight = Dimensions.get("window").height;
      startAutoScroll(
        screenY < topAutoScrollBoundary
          ? -1
          : screenY > screenHeight - bottomAutoScrollBoundary
            ? 1
            : 0,
      );
    },
    [startAutoScroll],
  );

  const handleDragEnd = useCallback(
    (medicationId: number) => {
      if (activeDrag.current?.id !== medicationId) return;

      activeDrag.current = null;
      stopAutoScroll();
      Animated.spring(dragTranslateY, {
        damping: 22,
        mass: 0.8,
        stiffness: 240,
        toValue: 0,
        useNativeDriver: true,
      }).start(() => setActiveMedicationId(null));
      void persistVisibleOrder([...draftOrderRef.current]);
    },
    [dragTranslateY, persistVisibleOrder, stopAutoScroll],
  );

  const moveMedicationBy = useCallback(
    (medicationId: number, direction: -1 | 1) => {
      const currentOrder = isReordering
        ? draftOrderRef.current
        : filteredMedications.map((medication) => medication.id);
      const currentIndex = currentOrder.indexOf(medicationId);
      const nextIndex = currentIndex + direction;

      if (
        currentIndex < 0 ||
        nextIndex < 0 ||
        nextIndex >= currentOrder.length
      ) {
        return;
      }

      const nextOrder = [...currentOrder];
      [nextOrder[currentIndex], nextOrder[nextIndex]] = [
        nextOrder[nextIndex],
        nextOrder[currentIndex],
      ];
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      draftOrderRef.current = nextOrder;
      setDraftOrder(nextOrder);
      setIsReordering(true);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      void persistVisibleOrder(nextOrder);
    },
    [filteredMedications, isReordering, persistVisibleOrder],
  );

  useFocusEffect(
    useCallback(
      () => () => {
        activeDrag.current = null;
        stopAutoScroll();
        dragTranslateY.setValue(0);
        setActiveMedicationId(null);
        setIsReordering(false);
      },
      [dragTranslateY, stopAutoScroll],
    ),
  );

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        onContentSizeChange={(_, height) => {
          contentHeight.current = height;
        }}
        onLayout={(event) => {
          viewportHeight.current = event.nativeEvent.layout.height;
        }}
        onScroll={(event) => {
          scrollOffset.current = event.nativeEvent.contentOffset.y;
        }}
        ref={scrollRef}
        scrollEnabled={!activeMedicationId}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      >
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
            disabled={isReordering}
            onPress={() => router.push("/addition/medication")}
            style={[
              styles.addButton,
              isReordering ? styles.disabledButton : null,
            ]}
          >
            <Text style={styles.addButtonText}>+</Text>
          </HapticButton>
        </View>

        <View
          accessibilityRole="radiogroup"
          style={[
            styles.filterRow,
            isReordering ? styles.disabledControls : null,
          ]}
        >
          {statusFilters.map((filter) => {
            const isActive = activeFilter === filter.value;

            return (
              <HapticButton
                accessibilityRole="radio"
                accessibilityState={{
                  disabled: isReordering,
                  selected: isActive,
                }}
                disabled={isReordering}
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

        {isLoading || isOrderLoading ? (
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

        {!isLoading &&
        !isOrderLoading &&
        !error &&
        visibleMedications.length > 0 ? (
          <View style={styles.list}>
            {visibleMedications.map((medication) => {
              const canReorder = filteredMedications.length > 1;
              const card = (
                <MedicationCard
                  hasReorderHandle={canReorder}
                  medication={medication}
                  onPress={
                    isReordering
                      ? undefined
                      : () =>
                          router.push(
                            `/medications/${medication.id}` as Href,
                          )
                  }
                  ownerName={user?.firstName || "Account owner"}
                />
              );

              return canReorder ? (
                <ReorderableMedicationCard
                  active={activeMedicationId === medication.id}
                  key={medication.id}
                  medicationId={medication.id}
                  medicationName={medication.name}
                  onDragEnd={handleDragEnd}
                  onDragMove={handleDragMove}
                  onDragStart={handleDragStart}
                  onLayout={handleMedicationLayout}
                  onMoveDown={(id) => moveMedicationBy(id, 1)}
                  onMoveUp={(id) => moveMedicationBy(id, -1)}
                  translateY={dragTranslateY}
                >
                  {card}
                </ReorderableMedicationCard>
              ) : (
                <View key={medication.id}>{card}</View>
              );
            })}
          </View>
        ) : null}

        {!isLoading &&
        !isOrderLoading &&
        !error &&
        visibleMedications.length === 0 ? (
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
  disabledButton: { opacity: 0.5 },
  disabledControls: { opacity: 0.72 },
});
