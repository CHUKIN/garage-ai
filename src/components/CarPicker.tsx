import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Car, formatKm, mostUrgent, overallScore, statusOf } from '../model';
import { mono, useTheme } from '../theme';

type Props = {
  cars: Car[];
  current: number;
  top: number;
  onPick: (index: number) => void;
  onClose: () => void;
};

// Dropdown anchored under the car name. Each row previews the car's overall
// state, so the list doubles as a mini fleet overview.
export function CarPicker({ cars, current, top, onPick, onClose }: Props) {
  const { theme } = useTheme();
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(140)} style={StyleSheet.absoluteFill}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: theme.backdrop }]} onPress={onClose} />
      </Animated.View>
      <Animated.View
        entering={ZoomIn.springify().damping(18).stiffness(260)}
        exiting={ZoomOut.duration(140)}
        style={[
          styles.menu,
          { top, backgroundColor: theme.surface, borderColor: theme.border, transformOrigin: 'top left' },
        ]}
      >
        <Text style={[styles.title, { color: theme.textMuted }]}>Twoje auta</Text>
        {cars.map((c, i) => {
          const score = overallScore(c.components);
          // The icon reflects the worst part, not the average: one dead battery
          // matters more than a healthy mean.
          const st = statusOf(mostUrgent(c.components).health);
          const issues = c.components.filter((x) => statusOf(x.health) !== 'ok').length;
          const active = i === current;
          return (
            <Animated.View key={c.id} entering={FadeInDown.delay(60 + i * 50).springify().damping(18)}>
              <Pressable
                onPress={() => onPick(i)}
                style={({ pressed }) => [
                  styles.row,
                  { backgroundColor: active ? theme.surfaceHigh : pressed ? theme.surfaceHigh : 'transparent' },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <View style={[styles.carIcon, { backgroundColor: theme.statusBg[st] }]}>
                  <Ionicons name="car-sport" size={18} color={theme.status[st]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, { color: theme.text }]}>
                    {c.make} {c.model}
                  </Text>
                  <Text style={[styles.sub, mono, { color: theme.textMuted }]}>
                    {c.year} · {formatKm(c.mileage)}
                  </Text>
                  <Text style={[styles.sub, { color: issues ? theme.status[st] : theme.textMuted }]}>
                    {issues ? `${issues} do sprawdzenia` : 'Wszystko w normie'}
                  </Text>
                </View>
                <Text style={[styles.score, mono, { color: theme.text }]}>{score}</Text>
                <Ionicons
                  name="checkmark"
                  size={18}
                  color={active ? theme.accent : 'transparent'}
                  style={{ marginLeft: 6 }}
                />
              </Pressable>
            </Animated.View>
          );
        })}
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <View style={[styles.row, { opacity: 0.5 }]}>
          <View style={[styles.carIcon, { backgroundColor: theme.surfaceHigh }]}>
            <Ionicons name="add" size={18} color={theme.textSecondary} />
          </View>
          <Text style={[styles.name, { color: theme.textSecondary, flex: 1 }]}>Dodaj auto</Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>wkrótce</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  menu: {
    position: 'absolute',
    left: 16,
    width: 300,
    padding: 6,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
  },
  title: { fontSize: 11, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase', padding: 10, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12 },
  carIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '600' },
  sub: { fontSize: 12, marginTop: 2 },
  score: { fontSize: 15, fontWeight: '700' },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 4, marginHorizontal: 10 },
});
