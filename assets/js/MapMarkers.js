import { AIRPORTS } from '../../data/Airports.js';
import { MathUtils } from 'three';

export class MapMarkers {
    constructor(mapCore) {
        this.mapCore = mapCore;
        this.map = null;
        this.GL = null;
        
        this.planeMarker = null;
        this.trafficMarkers = new Map();
        this.airportMarkers = [];
        this.callbacks = {};
        
        this.isInitialized = false;
    }

    setCallbacks(cbs) {
        this.callbacks = cbs;
    }

    init(GL, map) {
        this.GL = GL;
        this.map = map;
        
        // Re-add layers whenever style changes (Leaflet didn't need this, GL does)
        this.map.on('style.load', () => {
            this.setupLayers();
            // Markers persist automatically in GL DOM, but layer lines need re-add
        });
        
        this.createPlaneMarker();
        this.setupLayers();
        this.renderAirports();
        
        this.isInitialized = true;
    }

    setupLayers() {
        if (!this.map) return;

        // Route Lines Source
        if (!this.map.getSource('route-lines')) {
            this.map.addSource('route-lines', {
                type: 'geojson',
                data: {
                    type: 'FeatureCollection',
                    features: []
                }
            });
        }

        // Layers - Added "beforeId" to ensure lines are above map but below 3D markers?
        // GL markers are DOM elements on top. Lines are WebGL.
        
        if (!this.map.getLayer('route-active')) {
            this.map.addLayer({
                id: 'route-active',
                type: 'line',
                source: 'route-lines',
                filter: ['==', 'type', 'active'],
                layout: { 'line-join': 'round', 'line-cap': 'round' },
                paint: { 'line-color': '#ff00ff', 'line-width': 4, 'line-opacity': 0.9 }
            });
        }
        
        if (!this.map.getLayer('route-heading')) {
            this.map.addLayer({
                id: 'route-heading',
                type: 'line',
                source: 'route-lines',
                filter: ['==', 'type', 'heading'],
                paint: { 'line-color': '#00ff00', 'line-width': 2, 'line-dasharray': [2, 1] }
            });
        }
        
        if (!this.map.getLayer('route-direct')) {
            this.map.addLayer({
                id: 'route-direct',
                type: 'line',
                source: 'route-lines',
                filter: ['==', 'type', 'direct'],
                paint: { 'line-color': '#00ccff', 'line-width': 2, 'line-dasharray': [1, 2] }
            });
        }
    }

    createPlaneMarker() {
        const el = document.createElement('div');
        el.className = 'plane-map-icon-gl';
        
        // Replaced CSS Triangle with High-Vis SVG Icon
        el.innerHTML = `
            <svg viewBox="0 0 100 100" width="40" height="40" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));">
                <!-- Pulsing Ring -->
                <circle cx="50" cy="50" r="40" fill="rgba(0, 255, 255, 0.2)" stroke="#00ccff" stroke-width="2" stroke-dasharray="5,5">
                    <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="4s" repeatCount="indefinite"/>
                </circle>
                <!-- Jet Icon -->
                <path d="M50 10 L65 45 L90 55 L65 65 L65 85 L75 90 L50 85 L25 90 L35 85 L35 65 L10 55 L35 45 Z" fill="#00ff00" stroke="black" stroke-width="2"/>
            </svg>
        `;
        
        el.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent map drag on click
            if (this.callbacks.onPlaneClick) this.callbacks.onPlaneClick();
        });

        this.planeMarker = new this.GL.Marker({ element: el, rotationAlignment: 'map', pitchAlignment: 'map' })
            .setLngLat([this.mapCore.startLon, this.mapCore.startLat])
            .addTo(this.map);
    }

    updatePlane(lat, lon, heading) {
        if (!this.planeMarker) return;
        this.planeMarker.setLngLat([lon, lat]);
        
        // Heading is passed in Radians (0 = North, PI/2 = East)
        // Mapbox/MapLibre rotation: 0 = North, 90 = East
        // Convert Rad to Deg
        const degHead = (heading * 180 / Math.PI + 360) % 360;
        this.planeMarker.setRotation(degHead);
        
        return [lon, lat];
    }

    renderAirports() {
        if (this.airportMarkers.length > 0) return; // Already rendered

        AIRPORTS.forEach(apt => {
            const el = document.createElement('div');
            el.className = 'apt-marker';
            el.style.width = '24px';
            el.style.height = '24px';
            el.style.cursor = 'pointer';
            el.style.pointerEvents = 'auto'; 
            el.style.zIndex = '1500';
            el.title = apt.name;

            // Distinct Airport Icon (Cyan Target)
            el.innerHTML = `
                <svg viewBox="0 0 24 24" width="24" height="24" style="overflow:visible;">
                    <circle cx="12" cy="12" r="6" fill="rgba(0, 20, 40, 0.8)" stroke="#00ccff" stroke-width="2"></circle>
                    <circle cx="12" cy="12" r="2" fill="#00ccff"></circle>
                    <!-- Label on hover/always? Keep simple for now -->
                </svg>
            `;

            el.addEventListener('click', (e) => {
                e.stopPropagation();
                // Feedback animation
                el.style.transform = 'scale(1.5)';
                setTimeout(() => el.style.transform = 'scale(1)', 200);
                
                if (this.callbacks.onAirportClick) this.callbacks.onAirportClick(apt);
            });

            // Create Marker
            const marker = new this.GL.Marker({ element: el, anchor: 'center' })
                .setLngLat([apt.lon, apt.lat])
                .addTo(this.map);
            
            this.airportMarkers.push(marker);
        });
    }

    updateTraffic(GL, map, peersMap, world) {
        const activeIds = new Set();

        peersMap.forEach((mesh, id) => {
            activeIds.add(id);
            const pos = mesh.position;
            const loc = world.worldPositionToLatLon(pos.x, pos.z);
            
            if (!this.trafficMarkers.has(id)) {
                const el = document.createElement('div');
                // Fix Z-Index for traffic
                el.innerHTML = `<div style="width:12px; height:12px; background:#00ccff; transform:rotate(45deg); border:2px solid white; box-shadow:0 0 5px #00ccff; z-index:1600; position:relative;"></div>`;
                const marker = new GL.Marker({ element: el })
                    .setLngLat([loc.lon, loc.lat])
                    .addTo(map);
                this.trafficMarkers.set(id, marker);
            } else {
                this.trafficMarkers.get(id).setLngLat([loc.lon, loc.lat]);
            }
        });

        // Cleanup
        for (const [id, marker] of this.trafficMarkers) {
            if (!activeIds.has(id)) {
                marker.remove();
                this.trafficMarkers.delete(id);
            }
        }
    }

    updateLines(GL, map, planePos, departure, destination, trackHeading) {
        if (!map.getSource('route-lines')) return;

        const features = [];

        // 1. Active Route (Great Circle)
        if (departure && destination) {
            features.push({
                type: 'Feature',
                properties: { type: 'active' },
                geometry: {
                    type: 'LineString',
                    coordinates: [[departure.lon, departure.lat], [destination.lon, destination.lat]]
                }
            });
        }

        // 2. Heading Vector (Projected)
        if (planePos) {
            // Accurate projection for heading vector
            const lenKm = 50; 
            // Simple approximation for visual line
            const latRad = planePos[1] * Math.PI / 180;
            const dLat = Math.cos(trackHeading) * (lenKm / 111.32); // 1 deg lat ~ 111km
            const dLon = Math.sin(trackHeading) * (lenKm / (111.32 * Math.cos(latRad)));
            
            const p2 = [planePos[0] + dLon, planePos[1] + dLat];

            features.push({
                type: 'Feature',
                properties: { type: 'heading' },
                geometry: {
                    type: 'LineString',
                    coordinates: [planePos, p2]
                }
            });
        }
        
        // 3. Direct Line (Rubber band)
        if (destination && planePos) {
            features.push({
                type: 'Feature',
                properties: { type: 'direct' },
                geometry: {
                    type: 'LineString',
                    coordinates: [planePos, [destination.lon, destination.lat]]
                }
            });
        }

        map.getSource('route-lines').setData({
            type: 'FeatureCollection',
            features: features
        });
    }
    
    renderNetwork(GL, map, dep, dest) {
        // Optional: Draw all airport connections or hubs
    }
    
    clearTraffic() {
        this.trafficMarkers.forEach(m => m.remove());
        this.trafficMarkers.clear();
    }
}
