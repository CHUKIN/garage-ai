import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import type { Car, Component } from '../model';
import { formatKm, statusIcon, statusLabel, statusOf } from '../model';
import { motion, useTheme } from '../theme';
import { CarIllustration } from './CarIllustration';
import type { CloseSheet } from './Drawer';
import { SpendingChart } from './SpendingChart';

// Short stagger in the sheet's own direction (up), emphasized-decelerate:
// the last item lands ~0.6 s after open, while the sheet itself is settling.
const STAGGER = 50;
const BASE_DELAY = 80;
const enter = (i: number) => FadeInUp.duration(300).delay(BASE_DELAY + i * STAGGER).easing(motion.enter);
// Bars start growing once the chart card (index 3) is on screen.
const CHART_DELAY = BASE_DELAY + 3 * STAGGER + 200;

type Props = { car: Car; component: Component; insight: string; onDone: () => void; close: CloseSheet };

export function InsightSheet({ car, component, insight, onDone, close }: Props) {
  const { theme } = useTheme();
  const status = statusOf(component.health);
  const color = theme.status[status];
  const replaced = component.health === 100;
  // One Success per sheet, even if the button is tapped again while it closes.
  const [sent, setSent] = useState(false);

  return (
    <View style={styles.wrap}>
      <Animated.View entering={enter(0)} style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: theme.bubbleBg }]}>
          <Ionicons name="sparkles" size={18} color={theme.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.h1, { color: theme.text }]}>Mechanik AI</Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>
            {car.make} {car.model} · {car.engine}
          </Text>
        </View>
        <Pressable onPress={() => close()} hitSlop={12} accessibilityLabel="Zamknij">
          <Ionicons name="close" size={22} color={theme.textMuted} />
        </Pressable>
      </Animated.View>

      <Animated.View entering={enter(1)} style={[styles.card, { backgroundColor: theme.bubbleBg }]}>
        <Text style={[styles.kicker, { color: theme.accent }]}>Wskazówka dnia</Text>
        <Text style={[styles.insight, { color: theme.bubbleText }]}>{insight}</Text>
      </Animated.View>

      <Animated.View entering={enter(2)} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: StyleSheet.hairlineWidth }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.h2, { color: theme.text }]}>{component.name}</Text>
          <View style={[styles.chip, { backgroundColor: theme.statusBg[status] }]}>
            <Ionicons name={statusIcon[status]} size={12} color={color} />
            <Text style={[styles.chipText, { color }]}>{statusLabel[status]}</Text>
          </View>
        </View>
        <CarIllustration componentId={component.id} color={color} attention={status !== 'ok'} />
        <Text style={[styles.sub, { color: theme.textSecondary }]}>
          {component.health}% · zostało ok. {formatKm(component.remainingKm)}
        </Text>
      </Animated.View>

      <Animated.View entering={enter(3)} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: StyleSheet.hairlineWidth }]}>
        <SpendingChart data={car.spending} delay={CHART_DELAY} />
      </Animated.View>

      <Animated.View entering={enter(4)} style={{ marginTop: 'auto' }}>
        <Pressable
          disabled={replaced || sent}
          onPress={() => {
            setSent(true);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            // Apply the change once the sheet is gone: it slides out unchanged,
            // and the gauge then counts up on the home screen in plain view.
            close({ silent: true, then: onDone });
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: replaced }}
          style={({ pressed }) => [
            styles.cta,
            { backgroundColor: theme.surfaceHigh, opacity: replaced ? 0.55 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
          ]}
        >
          <Ionicons name="checkmark-done" size={18} color={theme.status.ok} />
          <Text style={[styles.ctaText, { color: theme.text }]}>
            {replaced ? 'Wymienione' : 'Oznacz jako wymienione'}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  h1: { fontSize: 18, fontWeight: '600' },
  h2: { fontSize: 15, fontWeight: '600' },
  sub: { fontSize: 13 },
  card: { borderRadius: 18, padding: 14, gap: 6 },
  kicker: { fontSize: 11, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  insight: { fontSize: 15, lineHeight: 22 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  chipText: { fontSize: 12, fontWeight: '600' },
  cta: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', padding: 15, borderRadius: 16 },
  ctaText: { fontSize: 15, fontWeight: '600' },
});
