import { MapCore } from './map/MapCore.js';
import { MapMarkers } from './map/MapMarkers.js';
import { MapModal } from './map/MapModal.js';
import { FlightPlanManager } from './map/FlightPlanManager.js';
import { InfoPanel } from './map/InfoPanel.js';

export class MapDisplay {
    constructor(lat, lon) {
        this.core = new MapCore(lat, lon);
        this.markers = new MapMarkers(this.core);
        this.modal = new MapModal();
        
        // Refactored sub-components
        this.fplManager = new FlightPlanManager(this.core);
        this.infoPanel = new InfoPanel();
        
        this.radarScreen = null; 
        this.container = null;   
        
        this.departure = null;
        this.destination = null;
        this.lastData = null;
        this.lastUpdateRender = 0;
        
        this.isExpanded = false;
        this.showTraffic = false;
        this.showWeather = false;
    }

    initMap() {
        this.radarScreen = document.getElementById('radar-screen');
        this.container = document.getElementById('mfd-right');
        
        if (this.radarScreen) {
            this.radarScreen.style.pointerEvents = 'auto';
            this.radarScreen.style.touchAction = 'none'; 
            this.core.setContainer(this.radarScreen);
        }
        
        this.core.onDragStart = () => {
            const btn = document.getElementById('map-btn-ctr');
            if (btn) {
                btn.classList.remove('active');
            }
        };
        
        try {
            this.core.init((L, map) => {
                this.markers.init(L, map);
                
                this.markers.setCallbacks({
                    onAirportClick: (apt) => this.modal.showAirportDetails(apt),
                    onPlaneClick: () => this.modal.showPlaneDetails(this.lastData)
                });
                
                if (this.departure || this.destination) {
                    this.markers.renderNetwork(L, map, this.departure, this.destination);
                }
                
                // Defer control setup to ensure DOM is ready
                setTimeout(() => this.setupControls(), 200);
            });
        } catch(e) {
            console.error("MapDisplay Init Error:", e);
        }
        
        if (!document.querySelector('.dashboard-backdrop')) {
            const bd = document.createElement('div');
            bd.className = 'dashboard-backdrop';
            document.body.appendChild(bd);
        }
    }

    setupControls() {
        // Use robust getElement queries
        const btnExp = document.getElementById('map-btn-exp');
        const btnMode = document.getElementById('map-btn-mode');
        const btnView = document.getElementById('map-btn-view'); 
        const btnWxr = document.getElementById('map-btn-wxr');
        const btnTfc = document.getElementById('map-btn-tfc');
        const btnCtr = document.getElementById('map-btn-ctr');
        const btnEfb = document.getElementById('efb-header-label'); // Header label acts as EFB button
        
        // Debug if buttons missing
        if (!btnExp) return;

        // Helper to replace and bind
        const bindBtn = (oldBtn, onClick) => {
            if (!oldBtn) return null;
            const newBtn = oldBtn.cloneNode(true);
            oldBtn.parentNode.replaceChild(newBtn, oldBtn);
            newBtn.onclick = onClick;
            return newBtn;
        };

        // Layer Toggles
        bindBtn(btnWxr, (e) => {
            this.showWeather = !this.showWeather;
            this.core.toggleWeather(this.showWeather);
            e.target.classList.toggle('active', this.showWeather);
        });

        bindBtn(btnTfc, (e) => {
            this.showTraffic = !this.showTraffic;
            e.target.classList.toggle('active', this.showTraffic);
            // Trigger update immediately to show/hide
            this.update(this.lastData || { location: { lat: 0, lon: 0 } }); 
            if (!this.showTraffic) this.markers.clearTraffic();
        });

        const btnAir = document.getElementById('map-btn-airspace');
        bindBtn(btnAir, (e) => {
            this.showAirspaces = !this.showAirspaces;
            this.core.toggleAirspaces(this.showAirspaces);
            e.target.classList.toggle('active', this.showAirspaces);
        });

        // Bind View Button (2D/3D)
        const newView = bindBtn(btnView, (e) => {
            e.stopPropagation();
            const mode = this.core.togglePerspective();
            e.target.textContent = mode;
            e.target.classList.toggle('active', mode === '3D');
        });

        // Expand / Restore
        const newExp = bindBtn(btnExp, (e) => {
            e.stopPropagation();
            this.toggleExpand();
        });
        if(newExp) newExp.textContent = this.isExpanded ? 'RESTORE' : 'EXPAND';
        
        // Map Layer Mode
        const newMode = bindBtn(btnMode, (e) => {
            e.stopPropagation();
            this.core.toggleLayer();
            e.target.textContent = `MAP: ${this.core.currentMode}`;
        });
        if(newMode) newMode.textContent = `MAP: ${this.core.currentMode}`;
        
        // Center Plane
        const newCtr = bindBtn(btnCtr, (e) => {
            e.stopPropagation();
            if (this.lastData && this.lastData.location) {
                this.core.recenter(this.lastData.location.lat, this.lastData.location.lon);
                e.target.classList.add('active');
            }
        });
        
        // Bind EFB Header Label to Expand as well
        bindBtn(btnEfb, (e) => {
            e.stopPropagation();
            this.toggleExpand();
        });

        // Removed redundant "CLOSE EFB" button from sidebar footer per user request
        // to clean up the UI below the flight plan list.

        // Tab Logic
        const tabs = document.querySelectorAll('.efb-tab');
        tabs.forEach(tab => {
            tab.onclick = () => {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                document.querySelectorAll('.efb-tab-content').forEach(c => c.classList.remove('active'));
                const content = document.getElementById(`tab-content-${tab.dataset.tab}`);
                if(content) content.classList.add('active');
            };
        });
    }

    toggleExpand() {
        if (!this.container) this.container = document.getElementById('mfd-right');
        if (!this.container) return;
        
        this.isExpanded = !this.isExpanded;
        
        const btnExp = document.getElementById('map-btn-exp');
        const sidebar = document.getElementById('efb-sidebar');
        
        if (this.isExpanded) {
            // Fullscreen logic
            this.placeholder = document.createComment("mfd-placeholder");
            this.container.parentNode.insertBefore(this.placeholder, this.container);
            document.body.appendChild(this.container);

            this.container.classList.add('mfd-expanded');
            document.body.classList.add('map-expanded');
            
            if (btnExp) {
                btnExp.textContent = 'RESTORE';
                btnExp.classList.add('active');
            }
            if (sidebar) sidebar.style.display = 'flex';
            this.populateFlightPlan();
        } else {
            // Restore logic
            this.container.classList.remove('mfd-expanded');
            document.body.classList.remove('map-expanded');
            
            if (this.placeholder && this.placeholder.parentNode) {
                this.placeholder.parentNode.insertBefore(this.container, this.placeholder);
                this.placeholder.remove();
                this.placeholder = null;
            } else {
                const dash = document.getElementById('dashboard');
                if(dash) dash.appendChild(this.container);
            }

            if (btnExp) {
                btnExp.textContent = 'EXPAND';
                btnExp.classList.remove('active');
            }
            if (sidebar) sidebar.style.display = 'none';
        }
        
        if (this.core.map) {
            this.core.map.resize();
            setTimeout(() => this.core.map.resize(), 50);
            setTimeout(() => this.core.map.resize(), 350);
        }
    }

    update(data) {
        this.lastData = data;
        if (!this.core.map || !this.markers) return;
        
        // Throttle Rendering to 20FPS to save resources and prevent map stutter
        const now = Date.now();
        if (now - this.lastUpdateRender < 50) return;
        this.lastUpdateRender = now;
        
        const loc = data.location;
        if (!loc) return;

        // Update Info Tab if visible
        const infoTab = document.getElementById('tab-content-info');
        if (infoTab && infoTab.classList.contains('active')) {
            this.infoPanel.update(data);
        }
        
        // Update Flight Plan Live Data (ETE/Dist) if visible
        const mapTab = document.getElementById('tab-content-map');
        if (mapTab && mapTab.classList.contains('active')) {
            this.updateLiveFlightPlan(data);
        }

        // Plane
        const newPos = this.markers.updatePlane(loc.lat, loc.lon, data.heading);
        
        // Tracking
        if (this.core.followPlane) {
            this.core.map.jumpTo({ 
                center: newPos,
                // Removed forced zoom to allow user zooming while tracking
                // zoom: 14 
            });
            // Only center, let pitch/zoom/bearing persist
            // this.core.map.setCenter(newPos); // Redundant with jumpTo center
        }
        
        // Lines
        this.markers.updateLines(null, this.core.map, newPos, this.departure, this.destination, data.track || data.heading);
        
        // UI Details
        if (this.modal.isActive("OWNSHIP INFO")) {
            this.modal.showPlaneDetails(data);
        }
        
        // Traffic
        if (this.showTraffic && window.game && window.game.multiplayer) {
            this.markers.updateTraffic(null, this.core.map, window.game.multiplayer.peers, window.game.world);
        }
    }

    updateLiveFlightPlan(data) {
        // Refactored: Logic moved to FlightPlanManager.js
        this.fplManager.updateLive(data);
    }

    updateInfoTab(data) {
        // Refactored: Logic moved to InfoPanel.js
        this.infoPanel.update(data);
    }
    
    populateFlightPlan() {
        // Refactored: Logic moved to FlightPlanManager.js
        this.fplManager.populate(this.departure, this.destination, this.lastData);
    }
    
    _createFplRow(container, id, name, type, coordsObj) {
        // Refactored: Logic moved to FlightPlanManager.js
        // This method is deprecated and no longer used internally.
    }

    setOrigin(lat, lon) {
        this.core.startLat = lat;
        this.core.startLon = lon;
        if (this.core.map) {
            this.core.map.jumpTo({ center: [lon, lat], zoom: 13 });
            if (this.markers) this.markers.updatePlane(lat, lon, 0);
        }
    }

    setRoute(dep, dest) {
        this.departure = dep;
        this.destination = dest;
        if (this.core.map && this.markers) { 
            this.markers.renderNetwork(null, this.core.map, dep, dest);
            if (this.lastData) {
                const loc = this.lastData.location;
                this.markers.updateLines(null, this.core.map, [loc.lat, loc.lon], dep, dest, this.lastData.heading);
            }
        }
    }

    update(data) {
        this.lastData = data;
        if (!this.core.map || !this.markers) return;
        
        // Throttle Rendering to 20FPS to save resources and prevent map stutter
        const now = Date.now();
        if (now - this.lastUpdateRender < 50) return;
        this.lastUpdateRender = now;
        
        const loc = data.location;
        if (!loc) return;

        // Update Info Tab if visible
        const infoTab = document.getElementById('tab-content-info');
        if (infoTab && infoTab.classList.contains('active')) {
            this.updateInfoTab(data);
        }
        
        // Update Flight Plan Live Data (ETE/Dist) if visible
        const mapTab = document.getElementById('tab-content-map');
        if (mapTab && mapTab.classList.contains('active')) {
            this.updateLiveFlightPlan(data);
        }

        // Plane
        const newPos = this.markers.updatePlane(loc.lat, loc.lon, data.heading);
        
        // Tracking
        if (this.core.followPlane) {
            this.core.map.jumpTo({ 
                center: newPos,
                // Removed forced zoom to allow user zooming while tracking
                // zoom: 14 
            });
            // Only center, let pitch/zoom/bearing persist
            // this.core.map.setCenter(newPos); // Redundant with jumpTo center
        }
        
        // Lines
        this.markers.updateLines(null, this.core.map, newPos, this.departure, this.destination, data.track || data.heading);
        
        // UI Details
        if (this.modal.isActive("OWNSHIP INFO")) {
            this.modal.showPlaneDetails(data);
        }
        
        // Traffic
        if (this.showTraffic && window.game && window.game.multiplayer) {
            this.markers.updateTraffic(null, this.core.map, window.game.multiplayer.peers, window.game.world);
        }
    }

    updateInfoTab(data) {
        const el = document.getElementById('efb-flight-info');
        if (!el) return;
        
        const d = data;
        // Conversions
        const alt = Math.round(d.altitude * 3.28);
        const agl = Math.round(d.agl * 3.28);
        const vs = Math.round(d.verticalSpeed);
        const gs = Math.round(d.speed * 1.94);
        const mach = (d.speed / 340).toFixed(2); // Approx at SL
        const gForce = (1 + Math.abs(d.roll * 0.02)).toFixed(1);
        
        // Simulated Systems
        const fuelFlow = Math.round(d.throttle * 4500); // kg/h approx max
        const endurance = fuelFlow > 50 ? (12000 / fuelFlow).toFixed(1) : "INF";
        
        // Simulated Environment
        // Temp lapse rate 2C per 1000ft
        const oat = (15 - (alt/1000)*2).toFixed(0);
        const windDir = 270; // Static for now
        const windSpd = Math.round(alt / 2000) + 5; 

        el.innerHTML = `
            <div class="efb-info-grid">
                <div class="info-cell">
                    <label>ALTITUDE (MSL)</label>
                    <div class="value" style="color:#00ff88;">${alt} <small>FT</small></div>
                </div>
                <div class="info-cell">
                    <label>RADAR ALT (AGL)</label>
                    <div class="value">${agl} <small>FT</small></div>
                </div>
                <div class="info-cell">
                    <label>VERTICAL SPD</label>
                    <div class="value" style="color:${vs<0?'#ffcc00':'#fff'}">${vs} <small>FPM</small></div>
                </div>
                
                <div class="info-cell">
                    <label>GROUND SPEED</label>
                    <div class="value" style="color:#00ccff;">${gs} <small>KTS</small></div>
                </div>
                <div class="info-cell">
                    <label>MACH</label>
                    <div class="value">${mach} <small>M</small></div>
                </div>
                <div class="info-cell">
                    <label>G-LOAD</label>
                    <div class="value" style="color:${gForce>3?'#ff3333':'#fff'}">${gForce} <small>G</small></div>
                </div>

                <div class="info-cell">
                    <label>FUEL FLOW</label>
                    <div class="value">${fuelFlow} <small>KG/H</small></div>
                </div>
                <div class="info-cell">
                    <label>ENDURANCE</label>
                    <div class="value">${endurance} <small>HRS</small></div>
                </div>
                <div class="info-cell">
                    <label>OAT / WIND</label>
                    <div class="value">${oat}° <small>C</small></div>
                </div>
                
                <div class="info-cell full">
                    <label>AIRCRAFT CONFIGURATION</label>
                    <div class="cfg-row">
                        <div class="cfg-tag ${d.gear ? 'on' : 'off'}">GEAR</div>
                        <div class="cfg-tag ${d.flaps > 0 ? 'on' : 'off'}">FLAPS ${Math.round(d.flaps*100)}%</div>
                        <div class="cfg-tag ${d.brakes ? 'warn' : 'off'}">BRAKES</div>
                        <div class="cfg-tag ${d.autopilot ? 'active' : 'off'}">AUTOPILOT</div>
                    </div>
                </div>
            </div>
        `;
    }
}