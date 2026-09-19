import { AppointmentReviewBanner } from "@/components/appointments/appointment-review-banner";
import { AppointmentWidget } from "@/components/appointments/appointment-widget";
import { HapticButton } from "@/components/common/HapticButton";
import { ReorderableDashboardWidget } from "@/components/dashboard/reorderable-dashboard-widget";
import { UserBar } from "@/components/dashboard/user-bar";
import { FamilyWidget } from "@/components/family/family-widget";
import { CareScopeNotice } from "@/components/family/care-scope-notice";
import { MedicationWidget } from "@/components/medications/medication-widget";
import { ProviderWidget } from "@/components/providers/provider-widget";
import { ReminderWidget } from "@/components/reminders/reminder-widget";
import { useDashboardWidgetOrder } from "@/hooks/useDashboardWidgetOrder";
import { useProviders } from "@/hooks/useProviders";
import { useToast } from "@/store/ToastContext";
import { useAuth } from "@/store/auth/AuthContext";
import { useCareScope } from "@/store/care-scope/CareScopeContext";
import {
  defaultDashboardWidgetOrder,
  type DashboardWidgetId,
} from "@/store/dashboard/dashboard-widget-order";
import { borderPrimary } from "@/theme/borders";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type { Provider, ProviderType } from "@/types/provider";
import { waitForToastPresentation } from "@/utils/navigation-feedback";
import * as Haptics from "expo-haptics";
import { router, type Href, useLocalSearchParams } from "expo-router";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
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

const MAX_VISIBLE_PROVIDERS = 4;
const autoScrollStep = 8;
const autoScrollIntervalMs = 16;
const topAutoScrollBoundary = 120;
const bottomAutoScrollBoundary = 150;

const widgetLabels: Record<DashboardWidgetId, string> = {
  reminders: "Health Actions",
  medications: "Medications",
  appointments: "Appointments",
  "care-team": "Care Team",
  family: "Family",
};

type WidgetLayout = { height: number; y: number };
type ActiveDrag = {
  height: number;
  id: DashboardWidgetId;
  rawTranslationY: number;
  startScrollOffset: number;
  startY: number;
};

export default function DashboardScreen() {
  const { arrange } = useLocalSearchParams<{ arrange?: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { matchesProvider, scope } = useCareScope();
  const { error, isLoading, providers } = useProviders();
  const {
    isLoading: isOrderLoading,
    order: persistedOrder,
    persistOrder,
  } = useDashboardWidgetOrder();
  const [providerFilter, setProviderFilter] =
    useState<ProviderType>("provider");
  const [isArranging, setIsArranging] = useState(false);
  const [draftOrder, setDraftOrder] = useState<DashboardWidgetId[]>([
    ...defaultDashboardWidgetOrder,
  ]);
  const [activeWidgetId, setActiveWidgetId] =
    useState<DashboardWidgetId | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const scrollOffset = useRef(0);
  const viewportHeight = useRef(Dimensions.get("window").height);
  const contentHeight = useRef(0);
  const layouts = useRef<Partial<Record<DashboardWidgetId, WidgetLayout>>>({});
  const activeDrag = useRef<ActiveDrag | null>(null);
  const dragTranslateY = useRef(new Animated.Value(0)).current;
  const draftOrderRef = useRef(draftOrder);
  const autoScrollDirection = useRef<-1 | 0 | 1>(0);
  const autoScrollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const updateDragPositionRef = useRef<() => void>(() => undefined);
  const arrangeRequestHandled = useRef(false);
  const filteredProviders = providers.filter(
    (provider) =>
      provider.type === providerFilter && matchesProvider(provider),
  );

  useEffect(() => {
    if (
      Platform.OS === "android" &&
      UIManager.setLayoutAnimationEnabledExperimental
    ) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  useEffect(() => {
    if (!isArranging) {
      setDraftOrder([...persistedOrder]);
      draftOrderRef.current = [...persistedOrder];
    }
  }, [isArranging, persistedOrder]);

  useEffect(() => {
    if (arrange !== "true") {
      arrangeRequestHandled.current = false;
      return;
    }

    if (isOrderLoading || arrangeRequestHandled.current) return;

    arrangeRequestHandled.current = true;
    const nextOrder = [...persistedOrder];
    draftOrderRef.current = nextOrder;
    setDraftOrder(nextOrder);
    setIsArranging(true);
  }, [arrange, isOrderLoading, persistedOrder]);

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

  const handleWidgetLayout = useCallback(
    (id: DashboardWidgetId, event: LayoutChangeEvent) => {
      const { height, y } = event.nativeEvent.layout;
      layouts.current[id] = { height, y };

      if (activeDrag.current?.id === id) updateDragPositionRef.current();
    },
    [],
  );

  const handleDragStart = useCallback(
    (id: DashboardWidgetId) => {
      const layout = layouts.current[id];
      if (!layout) return;

      dragTranslateY.stopAnimation();
      dragTranslateY.setValue(0);
      activeDrag.current = {
        height: layout.height,
        id,
        rawTranslationY: 0,
        startScrollOffset: scrollOffset.current,
        startY: layout.y,
      };
      setActiveWidgetId(id);
    },
    [dragTranslateY],
  );

  const handleDragMove = useCallback(
    (id: DashboardWidgetId, translationY: number, screenY: number) => {
      const drag = activeDrag.current;
      if (!drag || drag.id !== id) return;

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
    (id: DashboardWidgetId) => {
      if (activeDrag.current?.id !== id) return;

      activeDrag.current = null;
      stopAutoScroll();
      Animated.spring(dragTranslateY, {
        damping: 22,
        mass: 0.8,
        stiffness: 240,
        toValue: 0,
        useNativeDriver: true,
      }).start(() => setActiveWidgetId(null));
    },
    [dragTranslateY, stopAutoScroll],
  );

  const moveWidgetBy = useCallback(
    (id: DashboardWidgetId, direction: -1 | 1) => {
      const currentOrder = draftOrderRef.current;
      const currentIndex = currentOrder.indexOf(id);
      const nextIndex = currentIndex + direction;

      if (currentIndex < 0 || nextIndex < 0 || nextIndex >= currentOrder.length) {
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
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    },
    [],
  );

  async function finishArrangeMode() {
    if (activeWidgetId) return;

    try {
      await persistOrder(draftOrderRef.current);
      setIsArranging(false);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast("Dashboard order saved", "success");
      await waitForToastPresentation();
      router.replace("/dashboard" as Href);
    } catch {
      showToast("Unable to save the dashboard order.", "error");
    }
  }

  function resetDraftOrder() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const nextOrder = [...defaultDashboardWidgetOrder];
    draftOrderRef.current = nextOrder;
    setDraftOrder(nextOrder);
  }

  function renderWidget(id: DashboardWidgetId) {
    if (id === "reminders") return <ReminderWidget />;
    if (id === "medications") return <MedicationWidget />;
    if (id === "appointments") return <AppointmentWidget />;
    if (id === "care-team") {
      return (
        <CareTeamWidget
          error={error}
          filteredProviders={filteredProviders}
          isLoading={isLoading}
          onFilterChange={setProviderFilter}
          providerFilter={providerFilter}
        />
      );
    }
    if (scope.type === "member" && !isArranging) return null;
    return <FamilyWidget />;
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          isArranging ? styles.contentArranging : null,
        ]}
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
        scrollEnabled={!activeWidgetId}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      >
        <UserBar user={user} />

        <View style={styles.widgetContent}>
          <CareScopeNotice />
          <AppointmentReviewBanner />
          <View style={styles.widgetList}>
            {draftOrder.map((id) => {
              const widget = renderWidget(id);
              if (!widget) return null;

              return (
                <ReorderableDashboardWidget
                  active={activeWidgetId === id}
                  id={id}
                  isArranging={isArranging}
                  key={id}
                  label={widgetLabels[id]}
                  onDragEnd={handleDragEnd}
                  onDragMove={handleDragMove}
                  onDragStart={handleDragStart}
                  onLayout={handleWidgetLayout}
                  onMoveDown={(widgetId) => moveWidgetBy(widgetId, 1)}
                  onMoveUp={(widgetId) => moveWidgetBy(widgetId, -1)}
                  translateY={dragTranslateY}
                >
                  {widget}
                </ReorderableDashboardWidget>
              );
            })}
          </View>
        </View>
      </ScrollView>
      {isArranging ? (
        <View style={styles.arrangeDock}>
          <View style={styles.arrangeCopy}>
            <Text style={styles.arrangeTitle}>Arrange dashboard</Text>
            <Text style={styles.arrangeDescription}>
              Hold a handle, then drag the widget into place.
            </Text>
          </View>
          <View style={styles.arrangeActions}>
            <HapticButton
              accessibilityRole="button"
              disabled={Boolean(activeWidgetId)}
              onPress={resetDraftOrder}
              style={[
                styles.resetButton,
                activeWidgetId ? styles.disabledButton : null,
              ]}
            >
              <Text style={styles.resetButtonText}>Reset</Text>
            </HapticButton>
            <HapticButton
              accessibilityRole="button"
              disabled={Boolean(activeWidgetId)}
              onPress={() => void finishArrangeMode()}
              style={[
                styles.doneButton,
                activeWidgetId ? styles.disabledButton : null,
              ]}
            >
              <Text style={styles.doneButtonText}>Done</Text>
            </HapticButton>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function CareTeamWidget({
  error,
  filteredProviders,
  isLoading,
  onFilterChange,
  providerFilter,
}: {
  error: string;
  filteredProviders: Provider[];
  isLoading: boolean;
  onFilterChange: (filter: ProviderType) => void;
  providerFilter: ProviderType;
}) {
  const visibleProviders = filteredProviders.slice(0, MAX_VISIBLE_PROVIDERS);
  const hasMoreProviders = filteredProviders.length > MAX_VISIBLE_PROVIDERS;

  return (
    <View style={styles.dashboardCard}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>Care Team</Text>
        <View style={styles.compactFilter}>
          <DashboardFilterButton
            active={providerFilter === "provider"}
            label="Providers"
            onPress={() => onFilterChange("provider")}
          />
          <DashboardFilterButton
            active={providerFilter === "clinic"}
            label="Clinics"
            onPress={() => onFilterChange("clinic")}
          />
        </View>
      </View>

      {isLoading ? (
        <Text style={styles.helperText}>Loading providers...</Text>
      ) : error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : filteredProviders.length > 0 ? (
        <View style={styles.providerList}>
          {visibleProviders.map((provider) => (
            <View key={provider.id} style={styles.providerContainer}>
              <ProviderWidget provider={provider} returnTo="/dashboard" />
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.providerListEmpty}>
          <Text style={styles.emptyTitle}>
            No {providerFilter === "provider" ? "providers" : "clinics"} yet
          </Text>
          <Text style={styles.emptyText}>
            Use the + button to add your first {providerFilter}. It will appear
            here.
          </Text>
        </View>
      )}

      {!isLoading && !error && hasMoreProviders ? (
        <HapticButton
          onPress={() =>
            router.push(`/providers?filter=${providerFilter}` as Href)
          }
          style={styles.footerButton}
        >
          <Text style={styles.footerButtonText}>
            View all {providerFilter === "provider" ? "providers" : "clinics"}
          </Text>
        </HapticButton>
      ) : null}
    </View>
  );
}

function DashboardFilterButton({
  active,
  label,
  onPress,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <HapticButton
      onPress={onPress}
      style={[
        styles.compactFilterButton,
        active ? styles.compactFilterButtonActive : null,
      ]}
    >
      <Text
        style={[
          styles.compactFilterText,
          active ? styles.compactFilterTextActive : null,
        ]}
      >
        {label}
      </Text>
    </HapticButton>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#f4f7fa", flex: 1 },
  content: { paddingBottom: 32, paddingTop: 0 },
  contentArranging: { paddingBottom: 132 },
  widgetContent: { gap: 18, marginTop: 18, paddingHorizontal: 24 },
  widgetList: { gap: 18 },
  arrangeDock: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: "rgba(31, 53, 87, 0.14)",
    borderRadius: 10,
    borderWidth: 1,
    bottom: 14,
    elevation: 12,
    flexDirection: "row",
    gap: 12,
    left: 18,
    minHeight: 76,
    paddingHorizontal: 15,
    paddingVertical: 12,
    position: "absolute",
    right: 18,
    shadowColor: colors.primary,
    shadowOffset: { height: 5, width: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
  },
  arrangeCopy: { flex: 1, gap: 2, minWidth: 0 },
  arrangeTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
  arrangeDescription: {
    color: "#647286",
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
  },
  arrangeActions: { flexDirection: "row", gap: 7 },
  resetButton: {
    alignItems: "center",
    borderColor: "rgba(31, 53, 87, 0.22)",
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: 10,
  },
  resetButtonText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
  },
  doneButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 7,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: 11,
  },
  doneButtonText: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
  },
  disabledButton: { opacity: 0.5 },
  helperText: {
    color: "#536173",
    fontFamily: fonts.body,
    fontSize: 14,
    paddingVertical: 8,
  },
  errorText: {
    color: "#d24747",
    fontFamily: fonts.body,
    fontSize: 14,
    paddingVertical: 8,
  },
  dashboardCard: {
    ...borderPrimary,
    backgroundColor: "#ffffff",
    borderRadius: 8,
    elevation: 3,
    padding: 18,
    shadowColor: colors.primary,
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
  },
  cardHeader: {
    alignItems: "center",
    borderBottomColor: "rgba(31, 53, 87, 0.12)",
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
    paddingBottom: 16,
  },
  cardTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 20,
    fontWeight: fontWeights.semibold,
  },
  compactFilter: {
    backgroundColor: "#f4f7fa",
    borderColor: "rgba(31, 53, 87, 0.1)",
    borderRadius: 6,
    borderWidth: 1,
    flexDirection: "row",
    padding: 3,
  },
  compactFilterButton: {
    alignItems: "center",
    borderRadius: 4,
    justifyContent: "center",
    minHeight: 30,
    paddingHorizontal: 9,
  },
  compactFilterButtonActive: { backgroundColor: colors.secondary },
  compactFilterText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 11,
    fontWeight: fontWeights.semibold,
  },
  compactFilterTextActive: { color: "#ffffff" },
  providerList: { gap: 12 },
  providerListEmpty: { paddingHorizontal: 24 },
  providerContainer: { flexDirection: "column" },
  emptyTitle: {
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: 18,
    fontWeight: fontWeights.semibold,
    marginTop: 10,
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
  footerButton: {
    alignItems: "center",
    borderTopColor: "rgba(31, 53, 87, 0.12)",
    borderTopWidth: 1,
    marginTop: 16,
    paddingTop: 16,
  },
  footerButtonText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: fontWeights.semibold,
  },
});
