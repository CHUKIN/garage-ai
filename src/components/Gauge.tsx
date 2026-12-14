import { useEffect } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Line, Path } from 'react-native-svg';
import { mono, useTheme } from '../theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

const W = 300;
const R = 120;
const STROKE = 18;
const CX = W / 2;
const CY = R + STROKE;
const H = CY + 8;
const ARC = Math.PI * R;
const NEEDLE = R - 26;

const arcPath = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`;

const ticks = Array.from({ length: 11 }, (_, i) => {
  const a = Math.PI - (i / 10) * Math.PI;
  const r1 = R - STROKE / 2 - 6;
  const r2 = r1 - (i % 5 === 0 ? 10 : 5);
  return {
    x1: CX + r1 * Math.cos(a),
    y1: CY - r1 * Math.sin(a),
    x2: CX + r2 * Math.cos(a),
    y2: CY - r2 * Math.sin(a),
  };
});

const tick = () => Haptics.selectionAsync();

type Props = { value: number; color: string };

export function Gauge({ value, color }: Props) {
  const { theme } = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    // Under-damped spring: the needle overshoots slightly, like a real instrument.
    progress.set(withSpring(value / 100, { damping: 14, stiffness: 90, mass: 1 }));
  }, [value, progress]);

  // Haptic tick every 10 points the needle passes.
  useAnimatedReaction(
    () => Math.round(Math.min(Math.max(progress.value, 0), 1) * 10),
    (cur, prev) => {
      if (prev !== null && cur !== prev) scheduleOnRN(tick);
    },
  );

  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset: ARC * (1 - Math.min(Math.max(progress.value, 0), 1)),
  }));

  const needleStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: NEEDLE / 2 },
      { rotate: `${-90 + progress.value * 180}deg` },
      { translateY: -NEEDLE / 2 },
    ],
  }));

  const textProps = useAnimatedProps(() => {
    const t = `${Math.round(Math.min(Math.max(progress.value, 0), 1) * 100)}`;
    return { text: t, defaultValue: t } as any;
  });

  return (
    <View style={{ width: W, height: H, alignSelf: 'center' }}>
      <Svg width={W} height={H}>
        <Path d={arcPath} stroke={theme.track} strokeWidth={STROKE} fill="none" strokeLinecap="round" />
        <AnimatedPath
          d={arcPath}
          stroke={color}
          strokeWidth={STROKE}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${ARC} ${ARC}`}
          animatedProps={arcProps}
        />
        {ticks.map((t, i) => (
          <Line key={i} {...t} stroke={theme.textMuted} strokeWidth={i % 5 === 0 ? 2 : 1} />
        ))}
      </Svg>
      <Animated.View
        style={[
          styles.needle,
          { left: CX - 2, top: CY - NEEDLE, height: NEEDLE, backgroundColor: theme.text },
          needleStyle,
        ]}
      />
      <View style={[styles.hub, { left: CX - 8, top: CY - 8, backgroundColor: theme.text, borderColor: theme.bg }]} />
      <AnimatedTextInput
        editable={false}
        pointerEvents="none"
        underlineColorAndroid="transparent"
        animatedProps={textProps}
        style={[styles.value, mono, { color: theme.text, top: CY - 74 }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  needle: { position: 'absolute', width: 4, borderRadius: 2 },
  hub: { position: 'absolute', width: 16, height: 16, borderRadius: 8, borderWidth: 3 },
  value: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 44,
    fontWeight: '600',
    padding: 0,
  },
});
