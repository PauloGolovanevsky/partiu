'use client';

import { SinglePointMap } from '@/components/maps';

export function GroupLocation(props: { lat: number; lng: number; emoji: string }) {
  return <SinglePointMap {...props} />;
}
