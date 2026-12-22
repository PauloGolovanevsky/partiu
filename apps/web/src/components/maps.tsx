'use client';

import dynamic from 'next/dynamic';

const loading = () => <div className="h-[300px] w-full animate-pulse rounded-lg bg-superficie" />;

export const GroupsMap = dynamic(() => import('./GroupsMap'), { ssr: false, loading });
export const SinglePointMap = dynamic(() => import('./GroupsMap').then((m) => m.SinglePointMap), { ssr: false, loading });
export const PointPicker = dynamic(() => import('./GroupsMap').then((m) => m.PointPicker), { ssr: false, loading });
