import { ReactNode, useEffect, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

const SCREEN_H = Dimensions.get('window').height;
const SHEET_H = Math.min(SCREEN_H * 0.86, 720);
// The sheet extends this far below the screen, so the open spring's small
// overshoot never reveals a gap under it.
const OVERDRAW = 48;
const DISMISS_DISTANCE = 140;
const DISMISS_VELOCITY = 900;
// Past the distance, a flick back up this fast cancels the dismiss.
const CANCEL_VELOCITY = -300;

// Under-damped open (ζ ≈ 0.8, ~1.5% overshoot hidden by OVERDRAW) → a soft
// "landing". Close is clamped, no bounce.
const OPEN_SPRING = { damping: 22, stiffness: 190, mass: 1 };
const CLOSE_SPRING = { damping: 26, stiffness: 240, mass: 1, overshootClamping: true };

const hapticOpen = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
const hapticThreshold = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

// `then` runs after the sheet is gone, so state changes it triggers never
// re-render the sheet while it slides out.
export type CloseSheet = (opts?: { velocity?: number; silent?: boolean; then?: () => void }) => void;
type Props = { open: boolean; onClose: () => void; children: (close: CloseSheet) => ReactNode };

export function Drawer({ open, onClose, children }: Props) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(false);
  const y = useSharedValue(SHEET_H);
  const startY = useSharedValue(0);
  const dragging = useSharedValue(false);
  const closing = useSharedValue(false);

  // Mount as soon as `open` flips on (derived during render, not in an effect).
  if (open && !mounted) setMounted(true);

  const finish = () => {
    setMounted(false);
    onClose();
  };

  const close: CloseSheet = ({ velocity = 0, silent = false, then } = {}) => {
    if (closing.get()) return; // one close per open: no double haptics
    closing.set(true);
    // A second finger may close the sheet mid-drag: stop following the first one,
    // or its updates would cancel the close spring and leave the sheet stuck.
    dragging.set(false);
    // After a Success notification the close stays silent: one action, one haptic.
    if (!silent) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    // Finish even if the spring is interrupted, so the sheet can never get stuck.
    y.set(withSpring(SHEET_H, { ...CLOSE_SPRING, velocity }, () => {
      scheduleOnRN(finish);
      if (then) scheduleOnRN(then);
    }));
  };

  useEffect(() => {
    if (open) {
      closing.set(false);
      y.set(SHEET_H);
      y.set(withSpring(0, OPEN_SPRING));
      hapticOpen();
    } else if (mounted && !closing.get()) {
      // The parent closed the sheet: animate out instead of ignoring it.
      close({ silent: true });
    }
    // `close` and `mounted` are read, not reacted to: only `open` drives this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, y, closing]);

  const pan = usePanGesture({
    // Vertical drags only: a sideways swipe or a slightly moving tap on a bar
    // or a button is left to the content.
    activeOffsetY: [-10, 10],
    failOffsetX: [-20, 20],
    onActivate: () => {
      'worklet';
      if (closing.value) return;
      // Catch the sheet where it is, mid-animation included: no jump to the finger.
      cancelAnimation(y);
      startY.set(y.value);
      dragging.set(true);
    },
    onUpdate: (e) => {
      'worklet';
      if (!dragging.value || closing.value) return;
      const next = startY.value + e.translationY;
      // Rubber-band when pulled up past the top.
      y.set(next > 0 ? next : next * 0.15);
    },
    onDeactivate: (e) => {
      'worklet';
      if (!dragging.value) return;
      dragging.set(false);
      const pastDistance = y.value > DISMISS_DISTANCE && e.velocityY > CANCEL_VELOCITY;
      if (pastDistance || e.velocityY > DISMISS_VELOCITY) {
        scheduleOnRN(close, { velocity: e.velocityY });
      } else {
        // Hand the finger's velocity to the snap-back spring.
        y.set(withSpring(0, { ...OPEN_SPRING, velocity: e.velocityY }));
      }
    },
  });

  // A light tick when a drag crosses the "let go to close" point. Only while the
  // finger is down, so programmatic closes don't tick.
  useAnimatedReaction(
    () => y.value > DISMISS_DISTANCE,
    (past, prev) => {
      if (dragging.value && prev !== null && past !== prev) scheduleOnRN(hapticThreshold);
    },
  );

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [0, SHEET_H], [1, 0], Extrapolation.CLAMP),
  }));

  if (!mounted) return null;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.backdrop }, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => close()} accessibilityLabel="Zamknij" />
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              height: SHEET_H + OVERDRAW,
              bottom: -OVERDRAW,
              backgroundColor: theme.bg,
              borderColor: theme.border,
              paddingBottom: insets.bottom + 12 + OVERDRAW,
            },
            sheetStyle,
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.textMuted }]} />
          {children(close)}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 14, opacity: 0.6 },
});
