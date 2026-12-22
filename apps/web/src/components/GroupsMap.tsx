'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { useEffect } from 'react';
import Link from 'next/link';
import { ICONS, PALETTES, sportIcon, type GroupSearchResult, type IconName } from '@partiu/shared';

const { texto, fundo } = PALETTES.escuro;

/** O mapa é claro nos dois temas, então o pino é sempre escuro. */
function pin(icon: IconName) {
  return L.divIcon({
    className: '',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:${fundo};border:2px solid ${texto}"><svg width="22" height="22" viewBox="0 0 256 256" fill="${texto}" aria-hidden="true"><path d="${ICONS[icon]}"/></svg></div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -20],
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
    <MapContainer center={center} zoom={zoom} style={{ height, width: '100%', borderRadius: 8 }} scrollWheelZoom>
      <TileLayer {...OSM} />
      <Recenter center={center} />
      {groups
        .filter((g) => g.lat != null && g.lng != null)
        .map((g) => (
          <Marker key={g.id} position={[g.lat!, g.lng!]} icon={pin(sportIcon(g.sport_slug))}>
            <Popup>
              <Link href={`/g/${g.slug}`} style={{ color: fundo, fontWeight: 700 }}>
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
export function SinglePointMap({ lat, lng, sport, height = 220 }: { lat: number; lng: number; sport?: string | null; height?: number }) {
  return (
    <MapContainer center={[lat, lng]} zoom={15} style={{ height, width: '100%', borderRadius: 8 }} scrollWheelZoom={false}>
      <TileLayer {...OSM} />
      <Marker position={[lat, lng]} icon={pin(sportIcon(sport))} />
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
    <MapContainer center={center} zoom={value ? 15 : 12} style={{ height: 300, width: '100%', borderRadius: 8 }}>
      <TileLayer {...OSM} />
      <Recenter center={center} />
      <ClickHandler onPick={(lat, lng) => onChange({ lat: +lat.toFixed(6), lng: +lng.toFixed(6) })} />
      {value && <Marker position={[value.lat, value.lng]} icon={pin('map-pin')} />}
    </MapContainer>
  );
}
