import maplibregl from 'maplibre-gl';

export class MapCore {
    constructor(lat, lon) {
        this.map = null;
        this.startLat = lat;
        this.startLon = lon;
        this.followPlane = true;
        this.currentMode = 'HYBRID'; 
        this.container = null;
        this.onDragStart = null;
        
        // Tile Sources
        this.sources = {
            'terrain': { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 15 },
            'sat': { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, attribution: 'Esri' },
            'google': { type: 'raster', tiles: ['https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}'], tileSize: 256, attribution: 'Google' },
            'dark': { type: 'raster', tiles: ['https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png'], tileSize: 256, attribution: 'CartoDB' },
            'light': { type: 'raster', tiles: ['https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png'], tileSize: 256, attribution: 'CartoDB' },
            'osm': { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, attribution: 'OSM' },
            'topo': { type: 'raster', tiles: ['https://tile.opentopomap.org/{z}/{x}/{y}.png'], tileSize: 256, attribution: 'OpenTopoMap' },
            // Fixed Weather Source
            'weather': { 
                type: 'raster', 
                tiles: ['https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=b1b15e88fa797225412429c1c50c122a1'], 
                tileSize: 256,
                attribution: 'OpenWeatherMap'
            },
            // Airspace Vector Source (Populated by MapMarkers)
            'airspace': {
                type: 'geojson',
                data: { type: 'FeatureCollection', features: [] }
            }
        };
    }

    setContainer(element) {
        this.container = element;
    }

    init(onReady) {
        if (!this.container) this.container = document.getElementById('radar-screen');
        if (!this.container) return;
        
        this.container.innerHTML = '';
        
        try {
            const GL = maplibregl || window.maplibregl;
            if (!GL) return;

            // Define ALL layers initially but control visibility
            const layers = [
                { id: 'bg', type: 'background', paint: { 'background-color': '#09090b' } },
                
                // Base Layers
                { id: 'base-sat', type: 'raster', source: 'sat', minzoom: 0, maxzoom: 22, layout: { visibility: 'none' } },
                { id: 'base-google', type: 'raster', source: 'google', minzoom: 0, maxzoom: 22, layout: { visibility: 'none' } },
                { id: 'base-dark', type: 'raster', source: 'dark', layout: { visibility: 'none' } },
                { id: 'base-light', type: 'raster', source: 'light', layout: { visibility: 'none' } },
                { id: 'base-osm', type: 'raster', source: 'osm', layout: { visibility: 'none' } },
                { id: 'base-topo', type: 'raster', source: 'topo', layout: { visibility: 'none' } },
                
                // Overlays - Stacked on top
                { id: 'overlay-osm', type: 'raster', source: 'osm', minzoom: 0, maxzoom: 22, paint: { 'raster-opacity': 0.7 }, layout: { visibility: 'none' } },
                // Boosted weather opacity to maximum
                { id: 'overlay-weather', type: 'raster', source: 'weather', paint: { 'raster-opacity': 1.0 }, layout: { visibility: 'none' } },
                
                // Airspace Layers
                { 
                    id: 'airspace-fill', 
                    type: 'fill', 
                    source: 'airspace', 
                    paint: { 'fill-color': '#ff0000', 'fill-opacity': 0.2 },
                    layout: { visibility: 'none' }
                },
                { 
                    id: 'airspace-line', 
                    type: 'line', 
                    source: 'airspace', 
                    paint: { 'line-color': '#ff0000', 'line-width': 2, 'line-opacity': 0.9 },
                    layout: { visibility: 'none' }
                }
            ];

            this.map = new GL.Map({
                container: this.container,
                style: {
                    version: 8,
                    sources: this.sources,
                    layers: layers,
                    glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf"
                },
                center: [this.startLon, this.startLat], 
                zoom: 13,
                pitch: 45,
                bearing: 0,
                attributionControl: false,
                antialias: true,
                interactive: true
            });

            this.map.addControl(new GL.NavigationControl({ showCompass: true, showZoom: true, visualizePitch: true }), 'bottom-right');

            const disableFollow = (e) => {
                if (e && e.originalEvent && this.followPlane) {
                    this.followPlane = false;
                    if (this.onDragStart) this.onDragStart();
                }
            };

            this.map.on('dragstart', disableFollow);
            this.map.on('pitchstart', disableFollow);
            this.map.on('wheel', disableFollow);
            this.map.on('touchstart', disableFollow);
            
            this.map.on('load', () => {
                this.map.resize();
                this.setMode(this.currentMode); // Set initial visibility without destroying layers
                if (onReady) onReady(GL, this.map);
            });
            
            setTimeout(() => { if(this.map) this.map.resize(); }, 500);

        } catch (e) {
            console.error("Map Init Failed:", e);
        }
    }

    recenter(lat, lon) {
        this.startLat = lat;
        this.startLon = lon;

        if (this.map) {
            this.followPlane = true; 
            this.map.easeTo({
                center: [lon, lat],
                zoom: 14,
                pitch: 45,
                bearing: 0,
                speed: 1.2,
                curve: 1.0,
                easing: (t) => t * (2 - t)
            });
        }
    }

    togglePerspective() {
        if (!this.map) return;
        const currentPitch = this.map.getPitch();
        const targetPitch = (currentPitch < 5) ? 45 : 0;
        this.map.setPitch(targetPitch);
        return targetPitch > 0 ? '3D' : '2D';
    }

    toggleLayer() {
        const modes = ['HYBRID', 'GOOGLE', 'SAT', 'DARK', 'LIGHT', 'VFR', 'TOPO'];
        let idx = modes.indexOf(this.currentMode);
        if (idx === -1) idx = 0;
        const nextMode = modes[(idx + 1) % modes.length];
        this.setMode(nextMode);
    }
    
    setMode(mode) {
        this.currentMode = mode;
        if (!this.map) return;

        // Helper to toggle visibility safely
        const setVis = (id, visible) => {
            if (this.map.getLayer(id)) {
                this.map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
            }
        };

        // 1. Reset all bases
        const bases = ['base-sat', 'base-google', 'base-dark', 'base-light', 'base-osm', 'base-topo'];
        bases.forEach(id => setVis(id, false));
        setVis('overlay-osm', false);

        // 2. Enable active
        if (mode === 'HYBRID') {
            setVis('base-sat', true);
            setVis('overlay-osm', true);
        } else if (mode === 'GOOGLE') {
            setVis('base-google', true);
        } else if (mode === 'SAT') {
            setVis('base-sat', true);
        } else if (mode === 'DARK') {
            setVis('base-dark', true);
        } else if (mode === 'LIGHT') {
            setVis('base-light', true);
        } else if (mode === 'VFR') {
            setVis('base-osm', true);
        } else if (mode === 'TOPO') {
            setVis('base-topo', true);
        }
    }
    
    toggleWeather(show) {
        if (!this.map) return;
        if (this.map.getLayer('overlay-weather')) {
            this.map.setLayoutProperty('overlay-weather', 'visibility', show ? 'visible' : 'none');
        }
    }

    toggleAirspaces(show) {
        if (!this.map) return;
        ['airspace-fill', 'airspace-line'].forEach(id => {
            if (this.map.getLayer(id)) {
                this.map.setLayoutProperty(id, 'visibility', show ? 'visible' : 'none');
            }
        });
    }
}


