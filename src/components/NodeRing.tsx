import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { statusOf } from '../model';
import { useTheme } from '../theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const SIZE = 58;
const R = 22;
const C = 2 * Math.PI * R;

type Props = { label: string; health: number; selected: boolean; onPress: () => void };

export function NodeRing({ label, health, selected, onPress }: Props) {
  const { theme } = useTheme();
  const color = theme.status[statusOf(health)];
  const p = useSharedValue(0);
  const s = useSharedValue(1);

  useEffect(() => {
    p.set(withTiming(health / 100, { duration: 700 }));
  }, [health, p]);

  useEffect(() => {
    s.set(withSpring(selected ? 1.08 : 1, { damping: 12, stiffness: 220 }));
  }, [selected, s]);

  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - p.value) }));
  const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => s.set(withSpring(0.92, { damping: 15, stiffness: 300 }))}
      onPressOut={() => s.set(withSpring(selected ? 1.08 : 1, { damping: 12, stiffness: 220 }))}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${health}%`}
      style={styles.wrap}
    >
      <Animated.View style={scaleStyle}>
        <View
          style={[
            styles.halo,
            { borderColor: selected ? theme.accent : 'transparent' },
          ]}
        >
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
  halo: {
    borderWidth: 1.5,
    borderRadius: SIZE,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pct: { position: 'absolute', fontSize: 13, fontWeight: '600' },
  label: { fontSize: 12 },
});
