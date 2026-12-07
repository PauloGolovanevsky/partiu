'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { useEffect } from 'react';
import Link from 'next/link';
import type { GroupSearchResult } from '@partiu/shared';

function pin(emoji: string, active = false) {
  return L.divIcon({
    className: '',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:50% 50% 50% 4px;transform:rotate(-45deg);background:${active ? '#f5c518' : '#0f5b45'};border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.35)"><span style="transform:rotate(45deg);font-size:18px">${emoji}</span></div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 38],
    popupAnchor: [0, -36],
  });
}

const OSM = {
  url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
};

function Recenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

export default function GroupsMap({
  groups,
  center,
  zoom = 12,
  height = 520,
}: {
  groups: GroupSearchResult[];
  center: [number, number];
  zoom?: number;
  height?: number;
}) {
  return (
    <MapContainer center={center} zoom={zoom} style={{ height, width: '100%', borderRadius: 16 }} scrollWheelZoom>
      <TileLayer {...OSM} />
      <Recenter center={center} />
      {groups
        .filter((g) => g.lat != null && g.lng != null)
        .map((g) => (
          <Marker key={g.id} position={[g.lat!, g.lng!]} icon={pin(g.sport_emoji)}>
            <Popup>
              <Link href={`/g/${g.slug}`} className="font-semibold text-quadra">
                {g.name}
              </Link>
              <br />
              {g.sport_name}
              {g.neighborhood ? ` em ${g.neighborhood}` : ''}
            </Popup>
          </Marker>
        ))}
    </MapContainer>
  );
}

/** Mapa simples com um ponto (página do grupo). */
export function SinglePointMap({ lat, lng, emoji, height = 220 }: { lat: number; lng: number; emoji: string; height?: number }) {
  return (
    <MapContainer center={[lat, lng]} zoom={15} style={{ height, width: '100%', borderRadius: 12 }} scrollWheelZoom={false}>
      <TileLayer {...OSM} />
      <Marker position={[lat, lng]} icon={pin(emoji, true)} />
    </MapContainer>
  );
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

/** Seletor de ponto de encontro: clique no mapa para marcar. */
export function PointPicker({
  value,
  onChange,
  fallback,
}: {
  value: { lat: number; lng: number } | null;
  onChange: (v: { lat: number; lng: number }) => void;
  fallback: [number, number];
}) {
  const center: [number, number] = value ? [value.lat, value.lng] : fallback;
  return (
    <MapContainer center={center} zoom={value ? 15 : 12} style={{ height: 300, width: '100%', borderRadius: 12 }}>
      <TileLayer {...OSM} />
      <Recenter center={center} />
      <ClickHandler onPick={(lat, lng) => onChange({ lat: +lat.toFixed(6), lng: +lng.toFixed(6) })} />
      {value && <Marker position={[value.lat, value.lng]} icon={pin('📍', true)} />}
    </MapContainer>
  );
}
