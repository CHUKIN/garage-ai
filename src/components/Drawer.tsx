import { ReactNode, useEffect, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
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
const DISMISS_DISTANCE = 140;
const DISMISS_VELOCITY = 900;

// Slightly under-damped open → a soft, physical "landing". Close is clamped, no bounce.
const OPEN_SPRING = { damping: 20, stiffness: 190, mass: 1 };
const CLOSE_SPRING = { damping: 26, stiffness: 240, mass: 1, overshootClamping: true };

const hapticOpen = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
const hapticThreshold = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

type Props = { open: boolean; onClose: () => void; children: (close: () => void) => ReactNode };

export function Drawer({ open, onClose, children }: Props) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(false);
  const y = useSharedValue(SHEET_H);

  // Mount as soon as `open` flips on (derived during render, not in an effect).
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (!open) return;
    y.set(SHEET_H);
    y.set(withSpring(0, OPEN_SPRING));
    hapticOpen();
  }, [open, y]);

  const finish = () => {
    setMounted(false);
    onClose();
  };

  const close = (velocity = 0) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    y.set(withSpring(SHEET_H, { ...CLOSE_SPRING, velocity }, (done) => {
      if (done) scheduleOnRN(finish);
    }));
  };

  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      // Rubber-band when pulled up past the top.
      y.set(e.translationY > 0 ? e.translationY : e.translationY * 0.15);
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > DISMISS_DISTANCE || e.velocityY > DISMISS_VELOCITY) {
        scheduleOnRN(close, e.velocityY);
      } else {
        y.set(withSpring(0, OPEN_SPRING));
      }
    },
  });

  // A light tick when the drag crosses the "let go to close" point.
  useAnimatedReaction(
    () => y.value > DISMISS_DISTANCE,
    (past, prev) => {
      if (prev !== null && past !== prev && past) scheduleOnRN(hapticThreshold);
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
          style={[
            styles.sheet,
            { height: SHEET_H, backgroundColor: theme.bg, borderColor: theme.border, paddingBottom: insets.bottom + 12 },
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
    bottom: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 14, opacity: 0.6 },
});
