import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { FlexWidget, requestWidgetUpdate, TextWidget, type WidgetTaskHandlerProps } from 'react-native-android-widget';
import type { NextProps } from './MatchActivity';

const KEY = 'dragao.widget';
function NextWidget({ p }: { p?: NextProps }) {
  return <FlexWidget clickAction="OPEN_APP" style={{ height: 'match_parent', width: 'match_parent', padding: 16, borderRadius: 20, justifyContent: 'center', backgroundGradient: { from: '#081C4D', to: '#0B47C2', orientation: 'TOP_BOTTOM' } }}>
    <TextWidget text={p?.comp ?? 'Dragão Live'} style={{ fontSize: 13, color: '#C9D2E3' }} /><TextWidget text={p ? `${p.home} – ${p.away}` : 'FC Porto'} style={{ fontSize: 26, fontWeight: 'bold', color: '#FFFFFF' }} /><TextWidget text={p?.when ?? ''} style={{ fontSize: 15, color: '#FFFFFF' }} /></FlexWidget>;
}
const read = async () => { const v = await AsyncStorage.getItem(KEY); return v ? (JSON.parse(v) as NextProps) : undefined; };
export async function widgetTask(x: WidgetTaskHandlerProps) { if (x.widgetAction !== 'WIDGET_DELETED') x.renderWidget(<NextWidget p={await read()} />); }
export async function updateAndroidWidget(p: NextProps) { await AsyncStorage.setItem(KEY, JSON.stringify(p)); await requestWidgetUpdate({ widgetName: 'NextMatch', renderWidget: () => <NextWidget p={p} /> }); }
