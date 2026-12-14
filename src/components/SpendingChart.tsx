import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { formatPln } from '../model';
import { mono, useTheme } from '../theme';

const MAX_H = 96;

type Point = { month: string; value: number };

function Bar({ point, max, index, selected, onPress }: {
  point: Point; max: number; index: number; selected: boolean; onPress: () => void;
}) {
  const { theme } = useTheme();
  const h = useSharedValue(0);

  useEffect(() => {
    // Grow once from the baseline, ease-out, no bounce.
    h.set(withDelay(200 + index * 30, withTiming(Math.max(4, (point.value / max) * MAX_H), { duration: 400, easing: Easing.out(Easing.cubic) })));
  }, [point.value, max, h, index]);

  const style = useAnimatedStyle(() => ({ height: h.value }));

  return (
    <Pressable onPress={onPress} style={styles.col} accessibilityLabel={`${point.month}: ${formatPln(point.value)}`}>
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

export function SpendingChart({ data }: { data: Point[] }) {
  const { theme } = useTheme();
  const [sel, setSel] = useState(data.length - 1);
  const max = Math.max(...data.map((d) => d.value), 1);
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <View>
      <View style={styles.head}>
        <Text style={[styles.title, { color: theme.text }]}>Wydatki na auto</Text>
        <Text style={[styles.total, mono, { color: theme.textSecondary }]}>{formatPln(total)} / 6 mies.</Text>
      </View>
      <View style={styles.row}>
        {data.map((d, i) => (
          <Bar
            key={d.month}
            point={d}
            max={max}
            index={i}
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
