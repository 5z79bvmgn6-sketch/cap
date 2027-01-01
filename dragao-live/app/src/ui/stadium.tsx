import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, Pattern, Rect, Stop } from 'react-native-svg';
import { Fade, Scales } from './kit';

/** Nuit de match : ciel, projecteurs, grande toiture en vague et tribune. Dessin original. */
export function Night({ children, lit = true, fill }: { children: React.ReactNode; lit?: boolean; fill?: boolean }) {
  const v = useSharedValue(0), still = useReducedMotion();
  useEffect(() => { v.value = still ? 1 : withDelay(150, withTiming(lit ? 1 : 0.45, { duration: 1400 })); }, [lit, still, v]);
  const glow = useAnimatedStyle(() => ({ opacity: v.value }));
  return <View style={{ overflow: 'hidden', backgroundColor: '#061231', flex: fill ? 1 : undefined }}>
    <Fade colors={['#040C23', '#081C4D', '#0B3A9E']} /><Scales c="#5C8BF5" o={0.16} k={1.600} />
    <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0 }, glow]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 480" preserveAspectRatio="xMidYMax slice"><Defs><LinearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><Stop offset="0" stopColor="#CFE0FF" stopOpacity={0.34} /><Stop offset="1" stopColor="#CFE0FF" stopOpacity={0} /></LinearGradient></Defs>
        <Path d="M58 392L-70 0H70Z" fill="url(#beam)" /><Path d="M62 392L110 0H210Z" fill="url(#beam)" /><Path d="M342 392L330 0H470Z" fill="url(#beam)" /><Path d="M338 392L190 0H290Z" fill="url(#beam)" /></Svg></Animated.View>
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 128 }}><Svg width="100%" height="100%" viewBox="0 0 400 128" preserveAspectRatio="xMidYMax slice">
      <Defs><Pattern id="seats" width={9} height={7} patternUnits="userSpaceOnUse"><Rect width={9} height={7} fill="#0B47C2" /><Path d="M0 0C0 3 2 5 4.500 7C7 5 9 3 9 0" fill="none" stroke="#3E78F0" strokeWidth={0.800} /></Pattern><LinearGradient id="roof" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#F3F6FF" /><Stop offset="1" stopColor="#8FA9DE" /></LinearGradient><LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#061231" stopOpacity={0.75} /><Stop offset="0.6" stopColor="#061231" stopOpacity={0} /></LinearGradient></Defs>
      <Path d="M-20 52Q200 96 420 52V128H-20Z" fill="url(#seats)" /><Path d="M-20 52Q200 96 420 52V128H-20Z" fill="url(#shade)" />
      <G stroke="#C9D2E3" strokeWidth={1.500}><Path d="M40 30V72M104 41V84M168 47V90M232 47V90M296 41V84M360 30V72" /></G>
      <Path d="M-20 14Q200 66 420 14V30Q200 80 -20 30Z" fill="url(#roof)" /><Path d="M-20 30Q200 80 420 30V34Q200 85 -20 34Z" fill="#061231" opacity={0.55} />
      {[40, 72, 104, 136, 168, 200, 232, 264, 296, 328, 360].map((x) => <Ellipse key={x} cx={x} cy={57.500 - ((x - 200) / 220) ** 2 * 25} rx={4.500} ry={1.700} fill="#FFFFFF" />)}
    </Svg></View>
    {children}</View>;
}
