import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import type { Part } from '../model';
import { formatPln } from '../model';
import { mono, useTheme } from '../theme';

export function PartsCarousel({ parts, groupKey }: { parts: Part[]; groupKey: string }) {
  const { theme } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {parts.map((p, i) => (
        <Animated.View
          key={`${groupKey}-${p.name}`}
          entering={FadeInRight.delay(i * 70).springify().damping(18)}
          style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Text style={[styles.brand, { color: theme.textMuted }]}>{p.brand}</Text>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
            {p.name}
          </Text>
          <View style={styles.bottom}>
            <Text style={[styles.price, mono, { color: theme.accent }]}>{formatPln(p.price)}</Text>
            <View style={[styles.vin, { backgroundColor: theme.statusBg.ok }]}>
              <Ionicons name="checkmark" size={10} color={theme.status.ok} />
              <Text style={[styles.vinText, { color: theme.status.ok }]}>VIN</Text>
            </View>
          </View>
        </Animated.View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 10, paddingRight: 20 },
  card: { width: 132, padding: 12, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, gap: 4 },
  brand: { fontSize: 11 },
  name: { fontSize: 13, fontWeight: '500', minHeight: 34 },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { fontSize: 14, fontWeight: '600' },
  vin: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 6 },
  vinText: { fontSize: 10, fontWeight: '600' },
});
