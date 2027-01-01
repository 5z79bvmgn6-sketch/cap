import type { Match } from '@shared/types';
import type { NextProps } from '@/widgets/MatchActivity';
/** Web : ni widget ni activité en direct. Les variantes .ios et .android font le travail. */
export async function updateWidget(_: NextProps) {}
export async function syncActivity(_: Match | undefined, __?: string) {}
