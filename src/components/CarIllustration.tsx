import { useEffect } from 'react';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Where each component sits on the side view (car faces right).
const hotspots: Record<string, { x: number; y: number }> = {
  oil: { x: 262, y: 68 },
  battery: { x: 236, y: 62 },
  brakes: { x: 250, y: 96 },
  tyres: { x: 80, y: 96 },
};

type Props = { componentId: string; color: string; attention: boolean };

export function CarIllustration({ componentId, color, attention }: Props) {
  const { theme } = useTheme();
  const pulse = useSharedValue(0);
  const spot = hotspots[componentId] ?? hotspots.oil;

  // A few slow ripples to point at the part, then a still dot. Healthy parts don't ripple.
  useEffect(() => {
    cancelAnimation(pulse);
    pulse.set(0);
    if (attention) {
      pulse.set(withDelay(400, withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), 2, false)));
    }
  }, [componentId, attention, pulse]);

  const ringProps = useAnimatedProps(() => ({
    r: 6 + pulse.value * 16,
    opacity: pulse.value === 0 ? 0 : 1 - pulse.value,
  }));

  return (
    <Svg width="100%" height={130} viewBox="0 0 320 130">
      <Path
        d="M18 96 L18 74 Q20 63 40 61 L96 56 Q122 30 162 28 L204 28 Q230 31 252 56 L290 62 Q306 66 306 82 L306 96 Z"
        fill={theme.surfaceHigh}
        stroke={theme.textMuted}
        strokeWidth={1.5}
      />
      <Path d="M108 56 Q128 37 160 35 L170 35 L170 56 Z" fill={theme.bg} opacity={0.7} />
      <Path d="M178 35 L203 35 Q222 38 238 56 L178 56 Z" fill={theme.bg} opacity={0.7} />
      {[80, 250].map((x) => (
        <Circle key={x} cx={x} cy={96} r={22} fill={theme.bg} />
      ))}
      {[80, 250].map((x) => (
        <Circle key={`t${x}`} cx={x} cy={96} r={18} fill={theme.track} stroke={theme.textMuted} strokeWidth={1.5} />
      ))}
      {[80, 250].map((x) => (
        <Circle key={`h${x}`} cx={x} cy={96} r={7} fill={theme.surface} />
      ))}
      <AnimatedCircle cx={spot.x} cy={spot.y} fill="none" stroke={color} strokeWidth={2} animatedProps={ringProps} />
      <Circle cx={spot.x} cy={spot.y} r={6} fill={color} />
    </Svg>
  );
}
