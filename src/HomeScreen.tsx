import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  Extrapolation,
  FadeIn,
  interpolate,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AiBubble } from './components/AiBubble';
import { CarPicker } from './components/CarPicker';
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
  pickRandom,
  serviceIntervalKm,
  statusIcon,
  statusLabel,
  statusOf,
} from './model';
import { mono, motion, ThemeMode, useTheme } from './theme';

const MODE_ICON: Record<ThemeMode, keyof typeof Ionicons.glyphMap> = {
  system: 'contrast-outline',
  dark: 'moon-outline',
  light: 'sunny-outline',
};
const BAR_H = 48;
// Scroll offset at which the large title is mostly gone.
const COMPACT_AT = 44;

const MODE_LABEL: Record<ThemeMode, string> = { system: 'systemowy', dark: 'ciemny', light: 'jasny' };

export function HomeScreen() {
  const { theme, mode, cycle } = useTheme();
  const insets = useSafeAreaInsets();

  const [carIndex, setCarIndex] = useState(0);
  // Local overrides: "marked as replaced" resets a component to 100%.
  const [serviced, setServiced] = useState<Record<string, number>>({});
  // Every car with local overrides applied, so the header, the picker and the
  // drawer all see the same numbers.
  const fleet = useMemo(
    () =>
      cars.map((car) => ({
        ...car,
        components: car.components.map((c) => {
          const h = serviced[`${car.id}:${c.id}`];
          return h === undefined ? c : { ...c, health: h, remainingKm: serviceIntervalKm[c.id] ?? 15000 };
        }),
      })),
    [serviced],
  );
  const car = fleet[carIndex];

  // Open on whatever needs attention first.
  const [selectedId, setSelectedId] = useState(() => mostUrgent(cars[0].components).id);
  const selected = car.components.find((c) => c.id === selectedId) ?? car.components[0];
  const status = statusOf(selected.health);
  const worst = statusOf(mostUrgent(car.components).health);
  const issues = car.components.filter((c) => statusOf(c.health) !== 'ok').length;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [insight, setInsight] = useState(insights[0]);

  const [pickerOpen, setPickerOpen] = useState(false);
  const chevron = useSharedValue(0);
  useEffect(() => {
    chevron.set(withTiming(pickerOpen ? 1 : 0, { duration: motion.fast, easing: motion.data }));
  }, [pickerOpen, chevron]);
  const chevronStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${chevron.value * 180}deg` }] }));
  const chevronStyleCompact = useAnimatedStyle(() => ({ transform: [{ rotate: `${chevron.value * 180}deg` }] }));

  // iOS large-title pattern: the big header scrolls away with the content and a
  // compact bar fades in, driven directly by the scroll position (no timer).
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.set(e.contentOffset.y);
  });
  const [compact, setCompact] = useState(false);
  useAnimatedReaction(
    () => scrollY.value > COMPACT_AT,
    (now, prev) => {
      if (now !== prev) scheduleOnRN(setCompact, now);
    },
  );
  const barStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [COMPACT_AT - 20, COMPACT_AT + 10], [0, 1], Extrapolation.CLAMP),
  }));

  // Haptic on open only; closing (tap outside, chevron, pick) stays quiet
  // except for the selection tick when a different car is picked.
  const togglePicker = () => {
    if (!pickerOpen) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPickerOpen((o) => !o);
  };

  const pickCar = (next: number) => {
    setPickerOpen(false);
    if (next === carIndex) return;
    Haptics.selectionAsync();
    setCarIndex(next);
    setSelectedId(mostUrgent(cars[next].components).id);
    setTipIndex(0);
  };

  // Selection plate slides under the chosen ring (rings are equal-width columns).
  const [ringsW, setRingsW] = useState(0);
  const selIndex = Math.max(0, car.components.findIndex((c) => c.id === selected.id));
  const plateX = useSharedValue(0);
  const colW = ringsW / Math.max(1, car.components.length);
  useEffect(() => {
    plateX.set(withTiming(selIndex * colW, { duration: motion.base, easing: motion.data }));
  }, [selIndex, colW, plateX]);
  const plateStyle = useAnimatedStyle(() => ({ transform: [{ translateX: plateX.value }] }));

  // Upcoming services: the two components with the least distance left.
  const upcoming = [...car.components].sort((a, b) => a.remainingKm - b.remainingKm).slice(0, 2);

  const selectComponent = (id: string) => {
    if (id === selectedId) return;
    Haptics.selectionAsync();
    setSelectedId(id);
    setTipIndex(0);
  };

  // The bubble cycles through the component's tips on tap.
  const [tipIndex, setTipIndex] = useState(0);
  const justReplaced = selected.health === 100;
  const tip = justReplaced
    ? `Świetnie! Zapisałem wymianę — przypomnę o kolejnej za ok. ${formatKm(selected.remainingKm)}.`
    : selected.tips[tipIndex % selected.tips.length];
  const nextTip = () => {
    Haptics.selectionAsync();
    setTipIndex((i) => i + 1);
  };

  const openDrawer = () => {
    setInsight((prev) => pickRandom(insights, prev));
    setDrawerOpen(true);
  };

  const markDone = () => {
    setServiced((s) => ({ ...s, [`${car.id}:${selected.id}`]: 100 }));
  };

  const themeButton = (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync();
        cycle();
      }}
      hitSlop={10}
      style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
      accessibilityLabel={`Motyw: ${MODE_LABEL[mode]}`}
    >
      <Animated.View key={mode} entering={FadeIn.duration(200)}>
        <Ionicons name={MODE_ICON[mode]} size={17} color={theme.text} />
      </Animated.View>
    </Pressable>
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 96 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header: car switcher, overall score, theme toggle */}
        <View style={styles.header}>
          <Pressable onPress={togglePicker} hitSlop={8} style={styles.carSwitch} accessibilityLabel="Wybierz auto">
            <Animated.Text key={car.id} entering={FadeIn.duration(motion.base)} style={[styles.carName, { color: theme.text }]}>
              {car.model}
            </Animated.Text>
            <Animated.View style={chevronStyle}>
              <Ionicons name="chevron-down" size={18} color={theme.textMuted} />
            </Animated.View>
          </Pressable>
          <View style={styles.headerRight}>
            <View style={[styles.scorePill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              {/* Counts parts that need attention instead of an average score:
                  "stan 53" next to a red icon read as a contradiction. */}
              <Ionicons name={statusIcon[worst]} size={14} color={theme.status[worst]} />
              <Text style={[styles.scoreText, { color: issues ? theme.status[worst] : theme.textSecondary }]}>
                {issues ? `${issues} do sprawdzenia` : 'Wszystko OK'}
              </Text>
            </View>
            {themeButton}
          </View>
        </View>
        <Text style={[styles.meta, mono, { color: theme.textMuted }]}>
          {car.make} · {car.year} · {formatKm(car.mileage)}
          {car.vinVerified ? ' · VIN ✓' : ''}
        </Text>

        {/* Hero gauge for the selected component */}
        <View style={styles.gaugeBlock}>
          <Gauge
            value={selected.health}
            colors={theme.status}
            label={`${selected.name}: ${selected.health}%, ${statusLabel[status]}, zostało ${formatKm(selected.remainingKm)}`}
          />
          <Animated.View key={`${car.id}-${selected.id}-${status}`} entering={FadeIn.duration(motion.fast)} style={styles.gaugeLabel}>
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
        <View style={styles.rings} onLayout={(e) => setRingsW(e.nativeEvent.layout.width)}>
          {ringsW > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[styles.plate, { width: colW, backgroundColor: theme.surfaceHigh }, plateStyle]}
            />
          )}
          {car.components.map((c) => (
            <NodeRing
              key={c.id}
              label={c.short}
              health={c.health}
              selected={c.id === selected.id}
              onPress={() => selectComponent(c.id)}
            />
          ))}
        </View>

        <AiBubble
          text={tip}
          onNext={justReplaced || selected.tips.length < 2 ? undefined : nextTip}
          hint="Pokaż kolejną wskazówkę"
        />

        <Text style={[styles.section, { color: theme.textMuted }]}>Pasuje do Twojego auta</Text>
        <PartsCarousel parts={selected.parts} groupKey={`${car.id}-${selected.id}`} />

        <Text style={[styles.section, { color: theme.textMuted }]}>Najbliższy serwis</Text>
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {upcoming.map((c, i) => {
            const st = statusOf(c.health);
            return (
              <Pressable
                key={`${car.id}-${c.id}`}
                onPress={() => selectComponent(c.id)}
                accessibilityRole="button"
                accessibilityLabel={`${c.name}, ${statusLabel[st]}, za ${formatKm(c.remainingKm)}`}
                style={[styles.serviceRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}
              >
                <Ionicons name={statusIcon[st]} size={18} color={theme.status[st]} />
                <Text style={[styles.serviceName, { color: theme.text }]}>{c.name}</Text>
                <Text style={[styles.serviceKm, mono, { color: theme.textSecondary }]}>za {formatKm(c.remainingKm)}</Text>
                <Ionicons name="chevron-forward" size={14} color={theme.textMuted} />
              </Pressable>
            );
          })}
        </View>
      </Animated.ScrollView>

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

      {/* Compact bar: appears once the large header has scrolled away. */}
      <Animated.View
        pointerEvents={compact ? 'auto' : 'none'}
        accessibilityElementsHidden={!compact}
        importantForAccessibility={compact ? 'auto' : 'no-hide-descendants'}
        style={[
          styles.bar,
          { paddingTop: insets.top, height: insets.top + BAR_H, backgroundColor: theme.bg, borderBottomColor: theme.border },
          barStyle,
        ]}
      >
        <Pressable onPress={togglePicker} hitSlop={8} style={styles.carSwitch} accessibilityLabel="Wybierz auto">
          <Text style={[styles.barTitle, { color: theme.text }]}>{car.model}</Text>
          <Animated.View style={chevronStyleCompact}>
            <Ionicons name="chevron-down" size={14} color={theme.textMuted} />
          </Animated.View>
        </Pressable>
        <View style={styles.headerRight}>
          <View style={styles.barStatus} accessibilityLabel={issues ? `${issues} do sprawdzenia` : 'Wszystko OK'}>
            <Ionicons name={statusIcon[worst]} size={15} color={theme.status[worst]} />
            {issues > 0 && <Text style={[styles.barCount, mono, { color: theme.status[worst] }]}>{issues}</Text>}
          </View>
          {themeButton}
        </View>
      </Animated.View>

      {pickerOpen && (
        <CarPicker
          cars={fleet}
          current={carIndex}
          top={compact ? insets.top + BAR_H : insets.top + 54}
          onPick={pickCar}
          onClose={() => setPickerOpen(false)}
        />
      )}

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
  scoreText: { fontSize: 13, fontWeight: '600' },
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14 },
  serviceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13 },
  serviceName: { flex: 1, fontSize: 15 },
  serviceKm: { fontSize: 13 },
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
  rings: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, paddingVertical: 8 },
  plate: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 18 },
  section: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: -4 },
  bar: {
    position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 20,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  barTitle: { fontSize: 17, fontWeight: '600' },
  barStatus: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4 },
  barCount: { fontSize: 14, fontWeight: '600' },
  ctaWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 8 },
  cta: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', height: 54, borderRadius: 18 },
  ctaText: { fontSize: 16, fontWeight: '600' },
});
