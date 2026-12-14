import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AiBubble } from './components/AiBubble';
import { Drawer } from './components/Drawer';
import { Gauge } from './components/Gauge';
import { InsightSheet } from './components/InsightSheet';
import { NodeRing } from './components/NodeRing';
import { PartsCarousel } from './components/PartsCarousel';
import {
  cars,
  formatKm,
  insights,
  mostUrgent,
  overallScore,
  pickRandom,
  statusIcon,
  statusLabel,
  statusOf,
} from './model';
import { mono, useTheme } from './theme';

export function HomeScreen() {
  const { theme, toggle } = useTheme();
  const insets = useSafeAreaInsets();

  const [carIndex, setCarIndex] = useState(0);
  // Local overrides: "marked as replaced" resets a component to 100%.
  const [serviced, setServiced] = useState<Record<string, number>>({});
  const baseCar = cars[carIndex];
  const car = useMemo(
    () => ({
      ...baseCar,
      components: baseCar.components.map((c) => {
        const h = serviced[`${baseCar.id}:${c.id}`];
        return h === undefined ? c : { ...c, health: h, remainingKm: 15000 };
      }),
    }),
    [baseCar, serviced],
  );

  // Open on whatever needs attention first.
  const [selectedId, setSelectedId] = useState(() => mostUrgent(cars[0].components).id);
  const selected = car.components.find((c) => c.id === selectedId) ?? car.components[0];
  const status = statusOf(selected.health);
  const score = overallScore(car.components);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [insight, setInsight] = useState(insights[0]);

  const switchCar = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = (carIndex + 1) % cars.length;
    setCarIndex(next);
    setSelectedId(mostUrgent(cars[next].components).id);
  };

  const selectComponent = (id: string) => {
    if (id === selectedId) return;
    Haptics.selectionAsync();
    setSelectedId(id);
  };

  const openDrawer = () => {
    setInsight((prev) => pickRandom(insights, prev));
    setDrawerOpen(true);
  };

  const markDone = () => {
    setServiced((s) => ({ ...s, [`${car.id}:${selected.id}`]: 100 }));
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 96 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header: car switcher, overall score, theme toggle */}
        <View style={styles.header}>
          <Pressable onPress={switchCar} style={styles.carSwitch} accessibilityLabel="Zmień auto">
            <Animated.Text key={car.id} entering={FadeIn.duration(250)} style={[styles.carName, { color: theme.text }]}>
              {car.model}
            </Animated.Text>
            <Ionicons name="chevron-down" size={18} color={theme.textMuted} />
          </Pressable>
          <View style={styles.headerRight}>
            <View style={[styles.scorePill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="pulse" size={13} color={theme.status[statusOf(score)]} />
              <Text style={[styles.scoreText, mono, { color: theme.text }]}>{score}</Text>
            </View>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
                toggle();
              }}
              hitSlop={10}
              style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              accessibilityLabel="Zmień motyw"
            >
              <Ionicons name={theme.dark ? 'sunny-outline' : 'moon-outline'} size={17} color={theme.text} />
            </Pressable>
          </View>
        </View>
        <Text style={[styles.meta, mono, { color: theme.textMuted }]}>
          {car.make} · {car.year} · {formatKm(car.mileage)}
          {car.vinVerified ? '  · VIN ✓' : ''}
        </Text>

        {/* Hero gauge for the selected component */}
        <View style={styles.gaugeBlock}>
          <Gauge value={selected.health} color={theme.status[status]} />
          <Animated.View key={`${car.id}-${selected.id}-${status}`} entering={FadeInUp.duration(300)} style={styles.gaugeLabel}>
            <Text style={[styles.compName, { color: theme.text }]}>{selected.name}</Text>
            <View style={[styles.chip, { backgroundColor: theme.statusBg[status] }]}>
              <Ionicons name={statusIcon[status]} size={13} color={theme.status[status]} />
              <Text style={[styles.chipText, { color: theme.status[status] }]}>
                {statusLabel[status]} · {formatKm(selected.remainingKm)}
              </Text>
            </View>
          </Animated.View>
        </View>

        {/* Component rings: tapping one drives the whole screen */}
        <View style={styles.rings}>
          {car.components.map((c) => (
            <NodeRing
              key={`${car.id}-${c.id}`}
              label={c.short}
              health={c.health}
              selected={c.id === selected.id}
              onPress={() => selectComponent(c.id)}
            />
          ))}
        </View>

        <AiBubble text={selected.health === 100 ? 'Świetnie! Zapisałem wymianę — przypomnę o kolejnej za ok. 15 000 km.' : selected.tips[0]} />

        <Text style={[styles.section, { color: theme.textMuted }]}>Pasuje do Twojego auta</Text>
        <PartsCarousel parts={selected.parts} groupKey={`${car.id}-${selected.id}`} />
      </ScrollView>

      {/* Primary action */}
      <View style={[styles.ctaWrap, { paddingBottom: insets.bottom + 8, backgroundColor: theme.bg }]}>
        <Pressable
          onPress={openDrawer}
          style={({ pressed }) => [
            styles.cta,
            { backgroundColor: theme.accent, transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <Ionicons name="sparkles" size={17} color={theme.onAccent} />
          <Text style={[styles.ctaText, { color: theme.onAccent }]}>Zapytaj mechanika AI</Text>
        </Pressable>
      </View>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        {(close) => <InsightSheet car={car} component={selected} insight={insight} onDone={markDone} close={close} />}
      </Drawer>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  carSwitch: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  carName: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  scorePill: {
    flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 34,
    borderRadius: 17, borderWidth: StyleSheet.hairlineWidth,
  },
  scoreText: { fontSize: 14, fontWeight: '600' },
  iconBtn: {
    width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  meta: { fontSize: 12, marginTop: -8 },
  gaugeBlock: { alignItems: 'center', marginTop: 8 },
  gaugeLabel: { alignItems: 'center', gap: 6, marginTop: 4 },
  compName: { fontSize: 17, fontWeight: '600' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  chipText: { fontSize: 12, fontWeight: '600' },
  rings: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  section: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: -4 },
  ctaWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 8 },
  cta: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', height: 54, borderRadius: 18 },
  ctaText: { fontSize: 16, fontWeight: '600' },
});
