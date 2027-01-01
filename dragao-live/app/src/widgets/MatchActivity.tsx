import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, monospacedDigit, padding } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, createWidget, type LiveActivityEnvironment, type WidgetEnvironment } from 'expo-widgets';

export interface ActivityProps { home: string; away: string; hs: number; as: number; minute: number; status: string; scorer: string }
/** Écran verrouillé et Dynamic Island. Le nom « MatchActivity » est repris par le serveur dans ses envois APNs. */
export const MatchActivity = createLiveActivity<ActivityProps>('MatchActivity', (p: ActivityProps, env: LiveActivityEnvironment) => {
  'widget';
  const min = p.status === 'finished' ? 'Final' : p.status === 'halftime' ? 'Int.' : p.minute ? `${p.minute}’` : '';
  const soft = '#C9D2E3', ink = '#FFFFFF';
  return {
    banner: (
      <VStack modifiers={[padding({ all: 16 })]}>
        <HStack><Text modifiers={[font({ size: 22, weight: 'heavy' })]}>{p.home}</Text><Spacer /><Text modifiers={[font({ size: 40, weight: 'black' }), monospacedDigit()]}>{`${p.hs}–${p.as}`}</Text><Spacer /><Text modifiers={[font({ size: 22, weight: 'heavy' })]}>{p.away}</Text></HStack>
        <HStack><Text modifiers={[font({ size: 14 })]}>{p.scorer}</Text><Spacer /><Text modifiers={[font({ size: 14, weight: 'semibold' }), monospacedDigit()]}>{env.isStale ? '…' : min}</Text></HStack>
      </VStack>
    ),
    compactLeading: <Text modifiers={[font({ size: 14, weight: 'heavy' }), foregroundStyle(ink)]}>{`${p.home} ${p.hs}`}</Text>,
    compactTrailing: <Text modifiers={[font({ size: 14, weight: 'heavy' }), foregroundStyle(ink)]}>{`${p.as} ${p.away}`}</Text>,
    minimal: <Text modifiers={[font({ size: 13, weight: 'heavy' }), foregroundStyle(ink)]}>{`${p.hs}–${p.as}`}</Text>,
    expandedLeading: <Text modifiers={[font({ size: 20, weight: 'heavy' }), foregroundStyle(ink)]}>{p.home}</Text>,
    expandedTrailing: <Text modifiers={[font({ size: 20, weight: 'heavy' }), foregroundStyle(ink)]}>{p.away}</Text>,
    expandedCenter: <Text modifiers={[font({ size: 34, weight: 'black' }), foregroundStyle(ink)]}>{`${p.hs}–${p.as}`}</Text>,
    expandedBottom: <Text modifiers={[font({ size: 14 }), foregroundStyle(soft)]}>{`${p.scorer} ${min}`}</Text>,
  };
});

export interface NextProps { comp: string; home: string; away: string; when: string; at: number; timed: boolean }
export const NextMatch = createWidget<NextProps>('NextMatch', (p: NextProps, env: WidgetEnvironment) => {
  'widget';
  const small = env.widgetFamily === 'accessoryRectangular';
  return (
    <VStack modifiers={[padding({ all: small ? 0 : 14 })]}>
      <Text modifiers={[font({ size: 12, weight: 'semibold' })]}>{p.comp}</Text>
      <Text modifiers={[font({ size: small ? 16 : 22, weight: 'black' })]}>{`${p.home} – ${p.away}`}</Text>
      {p.timed ? <Text date={new Date(p.at)} dateStyle="relative" modifiers={[font({ size: small ? 13 : 16, weight: 'bold' }), monospacedDigit()]} /> : <Text modifiers={[font({ size: 14 })]}>{p.when}</Text>}
    </VStack>
  );
});
