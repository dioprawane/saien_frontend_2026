"use client";

import type { FeatureCollection } from "geojson";
import type { LatLngBoundsExpression, LatLngExpression } from "leaflet";
import { useEffect, useState } from "react";
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  Pane,
  Polyline,
  Popup,
  Tooltip,
  ZoomControl,
} from "react-leaflet";

const WORLD_GEOJSON_URL = "/geo/world-countries.json";

export interface MemberLocation {
  country: string;
  city: string;
  members: number;
  lat: number;
  lon: number;
  featured?: boolean;
}

interface MembersWorldMapProps {
  locations: MemberLocation[];
}

const INITIAL_CENTER: LatLngExpression = [20, 5];
const WORLD_BOUNDS: LatLngBoundsExpression = [[-85, -180], [85, 180]];

export default function MembersWorldMap({ locations }: MembersWorldMapProps) {
  const primaryHub = locations.find((location) => location.featured) ?? locations[0];
  const [countries, setCountries] = useState<FeatureCollection | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(WORLD_GEOJSON_URL, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: FeatureCollection | null) => {
        if (data) setCountries(data);
      })
      .catch(() => {
        /* fond indisponible : les points restent affichés sur le fond uni */
      });
    return () => controller.abort();
  }, []);

  return (
    <MapContainer
      attributionControl={false}
      style={{ background: "#e0f2fe" }}
      center={INITIAL_CENTER}
      zoom={2}
      minZoom={2}
      maxZoom={8}
      zoomControl={false}
      scrollWheelZoom
      maxBounds={WORLD_BOUNDS}
      maxBoundsViscosity={0.8}
      worldCopyJump
      className="h-full w-full"
    >
      {/*
        Fond de carte vectoriel auto-hébergé (public/geo/world-countries.json, Natural Earth,
        domaine public). Aucune dépendance à un fournisseur de tuiles tiers : la carte ne peut
        plus disparaître si un service change ses conditions (ex. CARTO qui exige une clé API).
      */}
      {/*
        Pane dédié sous l'overlayPane (z-index 400) : le GeoJSON étant chargé après les
        marqueurs, il serait sinon dessiné par-dessus les points et les lignes.
      */}
      <Pane name="basemap" style={{ zIndex: 250 }}>
        {countries && (
          <GeoJSON
            data={countries}
            interactive={false}
            style={{
              color: "#cbd5e1",
              weight: 0.6,
              fillColor: "#f1f5f9",
              fillOpacity: 1,
            }}
          />
        )}
      </Pane>

      {primaryHub &&
        locations
          .filter(
            (location) =>
              location.country !== primaryHub.country || location.city !== primaryHub.city,
          )
          .map((location, index) => (
            <Polyline
              key={`line-${location.country}-${location.city}-${index}`}
              positions={[
                [primaryHub.lat, primaryHub.lon],
                [location.lat, location.lon],
              ]}
              pathOptions={{
                color: "var(--brand-green)",
                weight: 1.5,
                opacity: 0.45,
                dashArray: "4 4",
              }}
            />
          ))}

      {locations.map((location, index) => (
        <CircleMarker
          key={`${location.country}-${location.city}-${index}`}
          center={[location.lat, location.lon]}
          radius={location.featured ? 8 : 6}
          pathOptions={{
            color: "#ffffff",
            weight: 1.5,
            fillColor: "var(--brand-green)",
            fillOpacity: location.featured ? 0.95 : 0.8,
          }}
        >
          {location.featured && (
            <Tooltip direction="top" offset={[0, -8]} permanent>
              {location.country}
            </Tooltip>
          )}

          <Popup>
            <div className="min-w-36 text-sm">
              <p className="font-bold text-slate-900">{location.country}</p>
              <p className="text-slate-600">{location.city}</p>
              <p className="mt-1 text-brand-green-hover font-semibold">
                {location.members} membres
              </p>
            </div>
          </Popup>
        </CircleMarker>
      ))}

      <ZoomControl position="bottomright" />
    </MapContainer>
  );
}
