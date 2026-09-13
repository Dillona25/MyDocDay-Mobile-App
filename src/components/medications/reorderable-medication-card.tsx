import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import * as Haptics from "expo-haptics";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from "react-native";

const holdDelayMs = 220;

export function ReorderableMedicationCard({
  active,
  children,
  medicationId,
  medicationName,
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
  medicationId: number;
  medicationName: string;
  onDragEnd: (medicationId: number) => void;
  onDragMove: (
    medicationId: number,
    translationY: number,
    screenY: number,
  ) => void;
  onDragStart: (medicationId: number) => void;
  onLayout: (medicationId: number, event: LayoutChangeEvent) => void;
  onMoveDown: (medicationId: number) => void;
  onMoveUp: (medicationId: number) => void;
  translateY: Animated.Value;
}) {
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragActivated = useRef(false);
  const callbacks = useRef({ onDragEnd, onDragMove, onDragStart });
  callbacks.current = { onDragEnd, onDragMove, onDragStart };
  const panResponder = useMemo(() => {
    function finishGesture() {
      if (holdTimer.current) {
        clearTimeout(holdTimer.current);
        holdTimer.current = null;
      }

      if (dragActivated.current) {
        dragActivated.current = false;
        callbacks.current.onDragEnd(medicationId);
      }
    }

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        dragActivated.current = false;
        holdTimer.current = setTimeout(() => {
          dragActivated.current = true;
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          callbacks.current.onDragStart(medicationId);
        }, holdDelayMs);
      },
      onPanResponderMove: (_, gestureState) => {
        if (!dragActivated.current) return;
        callbacks.current.onDragMove(
          medicationId,
          gestureState.dy,
          gestureState.moveY,
        );
      },
      onPanResponderRelease: finishGesture,
      onPanResponderTerminate: finishGesture,
      onPanResponderTerminationRequest: () => !dragActivated.current,
    });
  }, [medicationId]);

  useEffect(
    () => () => {
      if (holdTimer.current) clearTimeout(holdTimer.current);
    },
    [],
  );

  function handleAccessibilityAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === "increment") {
      onMoveDown(medicationId);
    }
    if (event.nativeEvent.actionName === "decrement") {
      onMoveUp(medicationId);
    }
  }

  return (
    <Animated.View
      onLayout={(event) => onLayout(medicationId, event)}
      style={[
        styles.wrapper,
        active ? styles.wrapperActive : null,
        active ? { transform: [{ translateY }, { scale: 1.015 }] } : null,
      ]}
    >
      {children}
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        {active ? (
          <View pointerEvents="none" style={styles.arrangeOutline} />
        ) : null}
        <View
          accessibilityActions={[
            { label: `Move ${medicationName} up`, name: "decrement" },
            { label: `Move ${medicationName} down`, name: "increment" },
          ]}
          accessibilityHint="Hold and drag to rearrange this medication"
          accessibilityLabel={`Rearrange ${medicationName}`}
          accessibilityRole="adjustable"
          onAccessibilityAction={handleAccessibilityAction}
          style={styles.handle}
          {...panResponder.panHandlers}
        >
          <Text aria-hidden style={styles.handleIcon}>≡</Text>
        </View>
      </View>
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
  arrangeOutline: {
    borderColor: "rgba(28, 184, 178, 0.68)",
    borderRadius: 10,
    borderStyle: "dashed",
    borderWidth: 1,
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  handle: {
    alignItems: "center",
    height: 32,
    justifyContent: "center",
    position: "absolute",
    right: 12,
    top: 12,
    width: 32,
  },
  handleIcon: {
    color: "#9aa5b3",
    fontFamily: fonts.body,
    fontSize: 17,
    fontWeight: fontWeights.semibold,
    lineHeight: 18,
  },
});
