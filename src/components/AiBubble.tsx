import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';

export function AiBubble({ text }: { text: string }) {
  const { theme } = useTheme();
  return (
    <View style={styles.slot}>
      <Animated.View
        key={text}
        entering={FadeIn.duration(200)}
        exiting={FadeOut.duration(120)}
        style={[styles.bubble, { backgroundColor: theme.bubbleBg }]}
      >
        <Ionicons name="sparkles" size={14} color={theme.accent} style={{ marginTop: 2 }} />
        <Text style={[styles.text, { color: theme.bubbleText }]}>{text}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { minHeight: 64 },
  bubble: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
  },
  text: { flex: 1, fontSize: 14, lineHeight: 20 },
});
