import { useEffect } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  cancelAnimation,
  withRepeat,
  withSpring,
  withTiming,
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
// Short pointer that crosses the arc, starting outside the centre number
// so it never strikes through the digits.
const PTR_IN = R - 42;
const PTR_OUT = R + STROKE / 2 + 5;
const PTR_LEN = PTR_OUT - PTR_IN;
const PTR_PIVOT = (PTR_IN + PTR_OUT) / 2;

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

type Props = { value: number; color: string; critical?: boolean };

export function Gauge({ value, color, critical = false }: Props) {
  const { theme } = useTheme();
  const progress = useSharedValue(0);
  const glow = useSharedValue(0);

  useEffect(() => {
    if (critical) {
      glow.set(withRepeat(withTiming(1, { duration: 1100 }), -1, true));
    } else {
      cancelAnimation(glow);
      glow.set(withTiming(0, { duration: 200 }));
    }
  }, [critical, glow]);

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

  const glowProps = useAnimatedProps(() => ({
    strokeDashoffset: ARC * (1 - Math.min(Math.max(progress.value, 0), 1)),
    strokeOpacity: glow.value * 0.35,
  }));

  const needleStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: PTR_PIVOT },
      { rotate: `${-90 + progress.value * 180}deg` },
      { translateY: -PTR_PIVOT },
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
          strokeWidth={STROKE + 12}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${ARC} ${ARC}`}
          animatedProps={glowProps}
        />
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
          { left: CX - 3.5, top: CY - PTR_OUT, height: PTR_LEN, backgroundColor: theme.text, borderColor: theme.bg },
          needleStyle,
        ]}
      />
      <AnimatedTextInput
        editable={false}
        pointerEvents="none"
        underlineColorAndroid="transparent"
        animatedProps={textProps}
        style={[styles.value, mono, { color: theme.text, top: CY - 62 }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  needle: { position: 'absolute', width: 7, borderRadius: 3.5, borderWidth: 1.5 },
  value: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 52,
    fontWeight: '600',
    padding: 0,
  },
});
