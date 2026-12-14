import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { formatPln } from '../model';
import { mono, motion, useTheme } from '../theme';

const MAX_H = 96;

type Point = { month: string; value: number };

function Bar({ point, max, index, delay, selected, onPress }: {
  point: Point; max: number; index: number; delay: number; selected: boolean; onPress: () => void;
}) {
  const { theme } = useTheme();
  const h = useSharedValue(0);

  useEffect(() => {
    // Grow once from the baseline after the card is visible; ease-out, no bounce.
    h.set(withDelay(delay + index * 40, withTiming(Math.max(4, (point.value / max) * MAX_H), { duration: motion.slow, easing: motion.data })));
  }, [point.value, max, h, index, delay]);

  const style = useAnimatedStyle(() => ({ height: h.value }));

  return (
    <Pressable onPress={onPress} style={styles.col} accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${point.month}: ${formatPln(point.value)}`}>
      <Text style={[styles.val, mono, { color: selected ? theme.text : 'transparent' }]}>{point.value}</Text>
      <View style={[styles.track, { height: MAX_H }]}>
        <Animated.View
          style={[styles.bar, { backgroundColor: selected ? theme.accent : theme.surfaceHigh }, style]}
        />
      </View>
      <Text style={[styles.month, { color: selected ? theme.text : theme.textMuted }]}>{point.month}</Text>
    </Pressable>
  );
}

export function SpendingChart({ data, delay = 0 }: { data: Point[]; delay?: number }) {
  const { theme } = useTheme();
  const [sel, setSel] = useState(data.length - 1);
  const max = Math.max(...data.map((d) => d.value), 1);
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <View>
      <View style={styles.head}>
        <Text style={[styles.title, { color: theme.text }]}>Wydatki na auto</Text>
        <Text style={[styles.total, mono, { color: theme.textSecondary }]}>{formatPln(total)} / {data.length} mies.</Text>
      </View>
      <View style={styles.row}>
        {data.map((d, i) => (
          <Bar
            key={d.month}
            point={d}
            max={max}
            index={i}
            delay={delay}
            selected={i === sel}
            onPress={() => {
              Haptics.selectionAsync();
              setSel(i);
            }}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
  title: { fontSize: 15, fontWeight: '600' },
  total: { fontSize: 12 },
  row: { flexDirection: 'row', gap: 8 },
  col: { flex: 1, alignItems: 'center', gap: 4 },
  val: { fontSize: 11 },
  track: { width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 6 },
  month: { fontSize: 11 },
});
