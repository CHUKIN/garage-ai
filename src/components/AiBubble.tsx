import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { motion, useTheme } from '../theme';

type Props = { text: string; onNext?: () => void; hint?: string };

// New text fades in over the slot; no exiting animation, so the old and new
// bubble never stack for a frame and push the content below.
export function AiBubble({ text, onNext, hint }: Props) {
  const { theme } = useTheme();
  return (
    <Pressable onPress={onNext} disabled={!onNext} accessibilityRole={onNext ? 'button' : 'text'} accessibilityHint={hint} style={styles.slot}>
      <Animated.View
        key={text}
        entering={FadeIn.duration(motion.base)}
        style={[styles.bubble, { backgroundColor: theme.bubbleBg }]}
      >
        <Ionicons name="sparkles" size={14} color={theme.accent} style={{ marginTop: 2 }} />
        <Text style={[styles.text, { color: theme.bubbleText }]}>{text}</Text>
        {onNext && <Ionicons name="refresh" size={13} color={theme.textMuted} style={{ marginTop: 3 }} />}
      </Animated.View>
    </Pressable>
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
