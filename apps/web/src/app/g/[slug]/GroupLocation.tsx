'use client';

import { SinglePointMap } from '@/components/maps';

export function GroupLocation(props: { lat: number; lng: number; sport?: string | null }) {
  return <SinglePointMap {...props} />;
}
