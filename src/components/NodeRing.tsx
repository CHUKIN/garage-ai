import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  cancelAnimation,
  Easing,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { statusIcon, statusLabel, statusOf } from '../model';
import { motion, useTheme } from '../theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const SIZE = 58;
const R = 22;
const C = 2 * Math.PI * R;

type Props = { label: string; health: number; selected: boolean; onPress: () => void };

export function NodeRing({ label, health, selected, onPress }: Props) {
  const { theme } = useTheme();
  const status = statusOf(health);
  const color = theme.status[status];
  const p = useSharedValue(0);
  const s = useSharedValue(1);
  const pulse = useSharedValue(0);

  // Critical parts ripple twice, slowly, when they appear or become critical,
  // then hold still: the badge and colour carry the state, motion only points.
  useEffect(() => {
    cancelAnimation(pulse);
    pulse.set(0);
    if (status === 'critical') {
      pulse.set(withDelay(500, withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), 2, false)));
    }
  }, [status, pulse]);

  useEffect(() => {
    // Morph from the previous value, no overshoot: data shouldn't bounce.
    p.set(withTiming(health / 100, { duration: motion.slow, easing: motion.data }));
  }, [health, p]);

  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - p.value) }));
  const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulse.value === 0 ? 0 : 0.45 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 0.3 }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => s.set(withSpring(0.92, { damping: 15, stiffness: 300 }))}
      onPressOut={() => s.set(withSpring(1, { damping: 20, stiffness: 260 }))}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label}, ${health}%, ${statusLabel[status]}`}
      style={styles.wrap}
    >
      <Animated.View style={scaleStyle}>
        <Animated.View pointerEvents="none" style={[styles.pulse, { borderColor: color }, pulseStyle]} />
        <View style={styles.ring}>
          <Svg width={SIZE} height={SIZE}>
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={theme.track} strokeWidth={6} fill="none" />
            <AnimatedCircle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              stroke={color}
              strokeWidth={6}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${C} ${C}`}
              animatedProps={ringProps}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          </Svg>
          <Text style={[styles.pct, { color: theme.text }]}>{health}</Text>
        </View>
        {status !== 'ok' && (
          <View style={[styles.badge, { backgroundColor: theme.bg }]}>
            <Ionicons name={statusIcon[status]} size={16} color={color} />
          </View>
        )}
      </Animated.View>
      <Text
        style={[styles.label, { color: selected ? theme.text : theme.textMuted, fontWeight: selected ? '600' : '400' }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6, flex: 1 },
  ring: { padding: 4.5, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', right: 0, top: 0, borderRadius: 10, padding: 1 },
  pulse: {
    position: 'absolute',
    left: 4,
    top: 4,
    width: SIZE + 2,
    height: SIZE + 2,
    borderRadius: SIZE,
    borderWidth: 2,
  },
  pct: { position: 'absolute', fontSize: 13, fontWeight: '600' },
  label: { fontSize: 12 },
});
