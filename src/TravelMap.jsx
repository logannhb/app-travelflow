// ╔════════════════════════════════════════════════════════════════════╗
// ║  TravelFlow — TravelMap.jsx                                       ║
// ║  Carte 2D infographique style "poster de voyage".                 ║
// ║  Tuiles CartoDB Positron (light, gratuit, sans clé API).          ║
// ║  Arcs pointillés courbés entre escales, marqueurs rouge plein.    ║
// ╚════════════════════════════════════════════════════════════════════╝

import { useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Polyline,
  Tooltip,
  useMap,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

// ── Styles : surcharges Leaflet pour matcher l'UI sombre ───────────
const MAP_STYLE = `
.leaflet-container         { background:#ececec !important; outline:none !important;
                             font-family: inherit !important; }
.leaflet-control-attribution{ background:rgba(255,255,255,.65) !important;
                             font-size:9px !important; padding:1px 4px !important; }
.leaflet-control-zoom a    { background:rgba(7,13,26,.88) !important; color:#fff !important;
                             border:0.5px solid rgba(255,255,255,.15) !important;
                             font-weight:700 !important; }
.leaflet-control-zoom a:hover { background:rgba(0,122,255,.55) !important; }
.tf-stop-label             { background:rgba(7,13,26,.92) !important; color:#fff !important;
                             border:0.5px solid rgba(255,255,255,.18) !important;
                             border-radius:6px !important; padding:3px 9px !important;
                             font-size:11px !important; font-weight:600 !important;
                             font-family: inherit !important;
                             box-shadow:0 2px 8px rgba(0,0,0,.35) !important;
                             white-space:nowrap !important; }
.tf-stop-label::before     { border-top-color:rgba(7,13,26,.92) !important; }
`;

// ── Recadrage automatique sur changement d'escales ─────────────────
function FitBounds({ stops, userPos }) {
  const map = useMap();
  useEffect(() => {
    if (!stops.length && !userPos) return;
    if (stops.length === 0 && userPos) {
      map.setView([userPos.lat, userPos.lon], 8, {
        animate: true,
        duration: 1.2,
      });
      return;
    }
    if (stops.length === 1) {
      map.setView([stops[0].lat, stops[0].lon], 9, {
        animate: true,
        duration: 1.2,
      });
      return;
    }
    const latLngs = stops.map((s) => [s.lat, s.lon]);
    map.fitBounds(latLngs, {
      padding: [50, 50],
      maxZoom: 10,
      animate: true,
      duration: 1.2,
    });
  }, [stops, userPos, map]);
  return null;
}

// ── Courbe de Bézier quadratique entre deux points ─────────────────
//    Le point de contrôle est perpendiculaire au segment, ce qui
//    courbe le trait toujours du même côté pour un rendu cohérent.
function bezierCurve(start, end, curvature = 0.18, steps = 50) {
  const [a1, b1] = start;
  const [a2, b2] = end;
  const mx = (a1 + a2) / 2;
  const my = (b1 + b2) / 2;
  const dx = a2 - a1;
  const dy = b2 - b1;
  const cx = mx - dy * curvature;
  const cy = my + dx * curvature;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lat = (1 - t) * (1 - t) * a1 + 2 * (1 - t) * t * cx + t * t * a2;
    const lng = (1 - t) * (1 - t) * b1 + 2 * (1 - t) * t * cy + t * t * b2;
    pts.push([lat, lng]);
  }
  return pts;
}

// ── Composant principal ────────────────────────────────────────────
export default function TravelMap({ stops, userPos, height = 360 }) {
  // On filtre les escales sans coordonnées valides (sécurité)
  const validStops = (stops || []).filter(
    (s) => typeof s.lat === 'number' && typeof s.lon === 'number'
  );
  const center = validStops.length
    ? [validStops[0].lat, validStops[0].lon]
    : userPos
    ? [userPos.lat, userPos.lon]
    : [48.856, 2.352];

  return (
    <>
      <style>{MAP_STYLE}</style>
      <div
        style={{
          width: '100%',
          height,
          borderRadius: 12,
          overflow: 'hidden',
          border: '0.5px solid rgba(255,255,255,.1)',
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.04)',
        }}
      >
        <MapContainer
          center={center}
          zoom={5}
          scrollWheelZoom
          style={{ width: '100%', height: '100%' }}
          zoomControl
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            subdomains="abcd"
            maxZoom={19}
            attribution="&copy; OpenStreetMap &copy; Carto"
          />

          {/* Arcs pointillés rouges entre escales consécutives */}
          {validStops.slice(0, -1).map((s, i) => {
            const next = validStops[i + 1];
            const curve = bezierCurve([s.lat, s.lon], [next.lat, next.lon]);
            return (
              <Polyline
                key={`arc-${s.id || i}`}
                positions={curve}
                pathOptions={{
                  color: '#ff453a',
                  weight: 2.5,
                  opacity: 0.85,
                  dashArray: '6 8',
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
            );
          })}

          {/* Marqueurs des escales : cercle rouge cerclé blanc + label permanent */}
          {validStops.map((s, i) => (
            <CircleMarker
              key={s.id || `stop-${i}`}
              center={[s.lat, s.lon]}
              radius={7}
              pathOptions={{
                color: '#ffffff',
                weight: 2,
                fillColor: '#ff453a',
                fillOpacity: 1,
              }}
            >
              <Tooltip
                permanent
                direction="top"
                offset={[0, -10]}
                className="tf-stop-label"
              >
                {s.city || `Étape ${i + 1}`}
              </Tooltip>
            </CircleMarker>
          ))}

          {/* Position utilisateur (bleu) */}
          {userPos && (
            <CircleMarker
              center={[userPos.lat, userPos.lon]}
              radius={6}
              pathOptions={{
                color: '#ffffff',
                weight: 2,
                fillColor: '#007aff',
                fillOpacity: 1,
              }}
            />
          )}

          <FitBounds stops={validStops} userPos={userPos} />
        </MapContainer>
      </div>
    </>
  );
}
