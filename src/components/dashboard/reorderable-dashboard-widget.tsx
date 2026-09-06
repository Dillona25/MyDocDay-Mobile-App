import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import type { DashboardWidgetId } from "@/store/dashboard/dashboard-widget-order";
import * as Haptics from "expo-haptics";
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from "react-native";
import { useEffect, useMemo, useRef, type ReactNode } from "react";

const holdDelayMs = 220;

export function ReorderableDashboardWidget({
  active,
  children,
  id,
  isArranging,
  label,
  onDragEnd,
  onDragMove,
  onDragStart,
  onLayout,
  onMoveDown,
  onMoveUp,
  translateY,
}: {
  active: boolean;
  children: ReactNode;
  id: DashboardWidgetId;
  isArranging: boolean;
  label: string;
  onDragEnd: (id: DashboardWidgetId) => void;
  onDragMove: (
    id: DashboardWidgetId,
    translationY: number,
    screenY: number,
  ) => void;
  onDragStart: (id: DashboardWidgetId) => void;
  onLayout: (id: DashboardWidgetId, event: LayoutChangeEvent) => void;
  onMoveDown: (id: DashboardWidgetId) => void;
  onMoveUp: (id: DashboardWidgetId) => void;
  translateY: Animated.Value;
}) {
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragActivated = useRef(false);
  const callbacks = useRef({ onDragEnd, onDragMove, onDragStart });
  callbacks.current = { onDragEnd, onDragMove, onDragStart };
  const panResponder = useMemo(
    () => {
      function finishGesture() {
        if (holdTimer.current) {
          clearTimeout(holdTimer.current);
          holdTimer.current = null;
        }

        if (dragActivated.current) {
          dragActivated.current = false;
          callbacks.current.onDragEnd(id);
        }
      }

      return PanResponder.create({
        onStartShouldSetPanResponder: () => isArranging,
        onMoveShouldSetPanResponder: () => isArranging,
        onPanResponderGrant: () => {
          dragActivated.current = false;
          holdTimer.current = setTimeout(() => {
            dragActivated.current = true;
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            callbacks.current.onDragStart(id);
          }, holdDelayMs);
        },
        onPanResponderMove: (_, gestureState) => {
          if (!dragActivated.current) return;
          callbacks.current.onDragMove(
            id,
            gestureState.dy,
            gestureState.moveY,
          );
        },
        onPanResponderRelease: () => finishGesture(),
        onPanResponderTerminate: () => finishGesture(),
        onPanResponderTerminationRequest: () => !dragActivated.current,
      });
    },
    [id, isArranging],
  );

  useEffect(
    () => () => {
      if (holdTimer.current) clearTimeout(holdTimer.current);
    },
    [],
  );

  function handleAccessibilityAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === "increment") onMoveDown(id);
    if (event.nativeEvent.actionName === "decrement") onMoveUp(id);
  }

  return (
    <Animated.View
      onLayout={(event) => onLayout(id, event)}
      style={[
        styles.wrapper,
        active ? styles.wrapperActive : null,
        active ? { transform: [{ translateY }, { scale: 1.015 }] } : null,
      ]}
    >
      {children}

      {isArranging ? (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          <View style={styles.interactionShield}>
            <View pointerEvents="none" style={styles.arrangeOutline} />
            <View
              accessibilityActions={[
                { label: `Move ${label} up`, name: "decrement" },
                { label: `Move ${label} down`, name: "increment" },
              ]}
              accessibilityHint="Hold and drag to rearrange this widget"
              accessibilityLabel={`Rearrange ${label}`}
              accessibilityRole="adjustable"
              onAccessibilityAction={handleAccessibilityAction}
              style={styles.handle}
              {...panResponder.panHandlers}
            >
              <Text aria-hidden style={styles.handleIcon}>≡</Text>
              <Text aria-hidden style={styles.handleLabel}>Hold</Text>
            </View>
          </View>
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: "relative" },
  wrapperActive: {
    elevation: 16,
    shadowColor: colors.primary,
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    zIndex: 20,
  },
  interactionShield: {
    bottom: 0,
    backgroundColor: "rgba(244, 247, 250, 0.2)",
    borderRadius: 10,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  arrangeOutline: {
    bottom: 0,
    borderColor: "rgba(28, 184, 178, 0.68)",
    borderRadius: 10,
    borderStyle: "dashed",
    borderWidth: 1,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  handle: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderColor: "rgba(255, 255, 255, 0.28)",
    borderRadius: 8,
    borderWidth: 1,
    elevation: 4,
    flexDirection: "row",
    gap: 5,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: 10,
    position: "absolute",
    right: 10,
    shadowColor: colors.primary,
    shadowOffset: { height: 4, width: 0 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    top: 10,
  },
  handleIcon: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 21,
    fontWeight: fontWeights.bold,
    lineHeight: 22,
  },
  handleLabel: {
    color: "#ffffff",
    fontFamily: fonts.body,
    fontSize: 10,
    fontWeight: fontWeights.bold,
    textTransform: "uppercase",
  },
});
