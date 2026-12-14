import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Component, formatKm, statusIcon, statusLabel, statusOf } from '../model';
import { mono, useTheme } from '../theme';

type Props = { carId: string; components: Component[]; onSelect: (id: string) => void };

// "Najbliższy serwis": the two parts with the least distance left. Tapping a
// row selects that part on the home screen.
export function ServiceCard({ carId, components, onSelect }: Props) {
  const { theme } = useTheme();
  const upcoming = [...components].sort((a, b) => a.remainingKm - b.remainingKm).slice(0, 2);

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      {upcoming.map((c, i) => {
        const st = statusOf(c.health);
        return (
          <Pressable
            key={`${carId}-${c.id}`}
            onPress={() => onSelect(c.id)}
            accessibilityRole="button"
            accessibilityLabel={`${c.name}, ${statusLabel[st]}, za ${formatKm(c.remainingKm)}`}
            style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}
          >
            <Ionicons name={statusIcon[st]} size={18} color={theme.status[st]} />
            <Text style={[styles.name, { color: theme.text }]}>{c.name}</Text>
            <Text style={[styles.km, mono, { color: theme.textSecondary }]}>za {formatKm(c.remainingKm)}</Text>
            <Ionicons name="chevron-forward" size={14} color={theme.textMuted} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13 },
  name: { flex: 1, fontSize: 15 },
  km: { fontSize: 13 },
});
