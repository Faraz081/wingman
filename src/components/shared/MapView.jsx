// src/components/shared/MapView.jsx
// Reusable Leaflet + MapTiler map.
//
// Props:
//   center       { lat, lng }          where the map is centred (required)
//   zoom         number                 default 14
//   markers      [{ lat, lng, color?, label? }]   extra pins (non-draggable)
//   draggable    boolean                show a red pin at `center` that the user can drag
//   onPinMoved   ({ lat, lng }) => {}   called when the draggable pin is dropped
//   height       number (px)            map height — Leaflet needs a fixed height
//   dark         boolean                darker tiles to match the dark theme (default true)
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapView.css';

// Free OpenStreetMap tiles. Before launch, swap this URL for a paid provider
// (MapTiler / Stadia / LocationIQ) — nothing else needs to change.
// MapTiler tiles (free plan = development only; paid plan needed before public launch)
const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_KEY;
const TILE_URL = `https://api.maptiler.com/maps/streets-v2-dark/256/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`;
const ATTRIBUTION =
    '&copy; <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noreferrer">MapTiler</a> ' +
    '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';
// Labels are put into HTML, so escape them
function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Simple coloured dot (avoids Leaflet's default image icons, which break in Vite builds)
function pinIcon(color = '#0284C7', label = '') {
    return L.divIcon({
        className: 'wm-pin-wrap',
        html:
            `<span class="wm-pin" style="background:${color}"></span>` +
            (label ? `<span class="wm-pin-label">${escapeHtml(label)}</span>` : ''),
        iconSize: [18, 18],
        iconAnchor: [9, 9],
    });
}

export default function MapView({
    center,
    zoom = 14,
    markers = [],
    draggable = false,
    onPinMoved,
    height = 320,
    dark = false,
}) {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const markerLayerRef = useRef(null);
    const dragPinRef = useRef(null);
    const onPinMovedRef = useRef(onPinMoved);
    const initialViewRef = useRef({ center, zoom });

    // Always call the latest callback without re-creating the map
    useEffect(() => {
        onPinMovedRef.current = onPinMoved;
    });

    // 1. Create the map once
    useEffect(() => {
        const { center: c, zoom: z } = initialViewRef.current;
        const map = L.map(containerRef.current, { zoomControl: true }).setView([c.lat, c.lng], z);
        L.tileLayer(TILE_URL, {
            maxZoom: 19,
            attribution: ATTRIBUTION,
            referrerPolicy: 'strict-origin-when-cross-origin',
        }).addTo(map);

        // MapTiler's free plan requires their logo on the map
        const logo = L.control({ position: 'bottomleft' });
        logo.onAdd = () => {
            const a = L.DomUtil.create('a', 'wm-maptiler-logo');
            a.href = 'https://www.maptiler.com';
            a.target = '_blank';
            a.rel = 'noreferrer';
            a.innerHTML = '<img src="https://api.maptiler.com/resources/logo.svg" alt="MapTiler logo" height="18" />';
            return a;
        };
        logo.addTo(map);
        markerLayerRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;

        // Maps inside animated panels may measure their size too early
        const resizeTimer = setTimeout(() => map.invalidateSize(), 300);

        return () => {
            clearTimeout(resizeTimer);
            map.remove();
            mapRef.current = null;
            dragPinRef.current = null;
        };
    }, []);

    // 2. Move the view (and the draggable pin) when the centre changes
    const lat = center?.lat;
    const lng = center?.lng;
    useEffect(() => {
        const map = mapRef.current;
        if (!map || lat == null || lng == null) return;

        if (draggable) {
            if (!dragPinRef.current) {
                const pin = L.marker([lat, lng], { draggable: true, icon: pinIcon('#EF4444') }).addTo(map);
                pin.on('dragend', () => {
                    const p = pin.getLatLng();
                    onPinMovedRef.current?.({ lat: Number(p.lat.toFixed(6)), lng: Number(p.lng.toFixed(6)) });
                });
                dragPinRef.current = pin;
            } else {
                dragPinRef.current.setLatLng([lat, lng]);
            }
        }
        // Zoom in to at least `zoom` (e.g. after a search), but never zoom OUT
        // if the user has zoomed in further themselves
        map.setView([lat, lng], Math.max(map.getZoom(), zoom));
    }, [lat, lng, draggable, zoom]);

    // 3. Redraw the other pins when they change
    useEffect(() => {
        const layer = markerLayerRef.current;
        if (!layer) return;
        layer.clearLayers();
        markers.forEach((m) => {
            if (m.lat == null || m.lng == null) return;
            L.marker([m.lat, m.lng], { icon: pinIcon(m.color, m.label), interactive: false }).addTo(layer);
        });
    }, [markers]);

    return (
        <div
            ref={containerRef}
            className={`wm-map ${dark ? 'wm-map--dark' : ''}`}
            style={{ height }}
        />
    );
}