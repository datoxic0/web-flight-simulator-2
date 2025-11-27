import { MathUtils } from 'three';

export class DashboardManager {
    constructor(elementId) {
        this.dashboard = document.getElementById(elementId);
        this.elCarSpeed = null;
        this.elCarRpm = null;
        this.elBoatSpeed = null;
        this.elBoatDepth = null;
        this.elBoatHdg = null;
        this.elBoatNeedle = null;
    }

    setMode(config, uiType) {
        if (!this.dashboard) return 'PLANE';

        this.dashboard.className = ''; // Reset classes
        this.clearCache();

        if (config.category === 'GROUND') {
            this.dashboard.classList.add('dashboard-vehicle');
            this.setupCarDashboard();
            return 'CAR';
        } else if (config.category === 'WATER' || config.category === 'SUBMARINE') {
            this.dashboard.classList.add('dashboard-vehicle');
            this.dashboard.classList.add('dashboard-marine');
            this.setupMarineDashboard();
            return 'MARINE';
        } else {
            // Plane / Helo
            if (uiType === 'FIGHTER' || uiType === 'ROTARY') {
                this.dashboard.classList.add('dashboard-tactical');
            } else {
                this.dashboard.classList.add('dashboard-civilian');
            }
            this.setupPlaneDashboard();
            return 'PLANE';
        }
    }

    clearCache() {
        this.elCarSpeed = null;
        this.elCarRpm = null;
        this.elBoatSpeed = null;
        this.elBoatDepth = null;
        this.elBoatHdg = null;
        this.elBoatNeedle = null;
    }

    setupCarDashboard() {
        this.dashboard.innerHTML = `
            <div class="car-cluster">
                <div class="cluster-dial" id="dial-speed">
                    <div class="dial-val" id="car-speed-val">0</div>
                    <div class="dial-label">KM/H</div>
                    <div class="dial-ring"></div>
                </div>
                <div class="cluster-center">
                    <div class="gear-indicator">D</div>
                    <div class="odometer">001942</div>
                </div>
                <div class="cluster-dial" id="dial-rpm">
                    <div class="dial-val" id="car-rpm-val">0</div>
                    <div class="dial-label">RPM x1000</div>
                    <div class="dial-ring"></div>
                </div>
            </div>
            <div class="car-sys">
                <div class="sys-row"><span>BAT</span> <div class="bar"><div style="width:90%; background:#0f0;"></div></div></div>
                <div class="sys-row"><span>TMP</span> <div class="bar"><div style="width:40%; background:#0f0;"></div></div></div>
                <div class="sys-row" id="traction-light">TCS ON</div>
            </div>
        `;
        this.elCarSpeed = document.getElementById('car-speed-val');
        this.elCarRpm = document.getElementById('car-rpm-val');
    }

    setupMarineDashboard() {
        this.dashboard.innerHTML = `
            <div class="marine-cluster">
                <div class="marine-gauge">
                    <span class="m-val" id="boat-knots">0</span>
                    <span class="m-lbl">KNOTS</span>
                </div>
                <div class="marine-compass">
                    <div id="marine-hdg-needle"></div>
                    <span id="marine-hdg-val">000</span>
                </div>
                <div class="marine-gauge">
                    <span class="m-val" id="boat-depth">0</span>
                    <span class="m-lbl">DEPTH</span>
                </div>
            </div>
        `;
        this.elBoatSpeed = document.getElementById('boat-knots');
        this.elBoatDepth = document.getElementById('boat-depth');
        this.elBoatHdg = document.getElementById('marine-hdg-val');
        this.elBoatNeedle = document.getElementById('marine-hdg-needle');
    }

    setupPlaneDashboard() {
        // Standard PFD/MFD layout - SYNCED WITH DashboardLayout.js
        this.dashboard.innerHTML = `
            <div id="mfd-left" class="mfd-panel">
                <div class="mfd-header">
                    <div style="display:flex; align-items:center; gap:6px;">
                        <span class="icon" style="color:#00ff88;">⚙</span> 
                        <span>SYS</span>
                    </div>
                </div>
                <div class="mfd-screen">
                    <div class="ecam-placeholder" style="padding-top:10px;"></div>
                </div>
                <div class="mfd-bezel"></div>
            </div>

            <div id="mfd-center" class="glass-panel">
                <div class="mfd-screen" id="pfd-screen">
                    <div id="pfd-background">
                        <div id="pitch-ladder-container"></div>
                    </div>
                    <div id="pfd-boresight"></div>
                    <div class="tape-readout-box" id="box-speed">000</div>
                    <div class="pfd-tape-container" id="tape-left"><div class="tape-content" id="speed-tape-content"></div></div>
                    <div class="tape-readout-box" id="box-alt">0000</div>
                    <div class="pfd-tape-container" id="tape-right"><div class="tape-content" id="alt-tape-content"></div></div>
                    <div id="pfd-compass"><div id="compass-strip-inner"></div></div>
                </div>
                <div id="glass-diagnostics">
                    <div class="glass-row top-row">
                        <div class="glass-item"><span class="lbl">LOC</span> <span id="nav-loc" class="val">SCANNING...</span></div>
                        <div class="glass-item center"><span class="lbl">TIME</span> <span id="nav-time" class="val">--:--</span> <span id="nav-tz" class="val small">UTC</span></div>
                        <div class="glass-item right"><span class="lbl">GPS</span> <span id="nav-lat" class="val">--</span> <span id="nav-lon" class="val">--</span></div>
                    </div>
                    <div class="glass-track-row">
                         <div class="glass-item"><span class="lbl">DEP</span> <span id="nav-dep" class="val small">--</span></div>
                         <div class="track-line"><div id="nav-progress-bar"></div></div>
                         <div class="glass-item right"><span class="lbl">DEST</span> <span id="nav-dest" class="val small">--</span></div>
                    </div>
                    <div class="glass-row bottom-row">
                        <div class="glass-item"><span class="lbl">REM</span> <span id="nav-dist-dest" class="val highlight">--</span></div>
                        <div class="glass-item"><span class="lbl">ETE</span> <span id="nav-ete" class="val">--:--</span></div>
                        <div class="glass-item right"><span class="lbl">WX</span> <span id="wx-cond" class="val">--</span> <span id="wx-temp" class="val">--</span></div>
                    </div>
                </div>
            </div>

            <div id="mfd-right" class="mfd-panel">
                <div class="mfd-header" style="padding: 0 8px; height: 40px; display:flex; align-items:center; justify-content:space-between;">
                    <div id="efb-header-label" style="display:flex; align-items:center; gap:6px; overflow:hidden; cursor:pointer; pointer-events:auto; background:rgba(88, 166, 255, 0.1); padding: 4px 8px; border-radius:4px; transition:background 0.2s;" title="Click to Center Map">
                        <span class="icon" style="color:#58a6ff; font-size:16px;">📟</span>
                        <span class="mfd-title-text" style="color:#58a6ff; font-weight:800; font-size:12px; white-space:nowrap;">EFB</span>
                    </div>
                    <div class="mfd-controls" style="display:flex; gap:4px; align-items:center;">
                        <button id="map-btn-view" class="mfd-btn active" title="Toggle 2D/3D View">3D</button>
                        <button id="map-btn-mode" class="mfd-btn" title="Map Mode">🗺</button>
                        <button id="map-btn-ctr" class="mfd-btn active" title="Center Plane">🎯</button>
                        <button id="map-btn-exp" class="mfd-btn highlight" title="Expand">⤢</button>
                    </div>
                </div>
                <div class="mfd-content-wrapper" style="position:relative; width:100%; height:100%; display:flex; background:#000; flex:1; overflow:hidden;">
                    <div id="efb-sidebar" class="efb-sidebar" style="display:none;">
                        <div class="efb-tab-row">
                            <button class="efb-tab active" data-tab="map">MAP</button>
                            <button class="efb-tab" data-tab="charts">CHARTS</button>
                            <button class="efb-tab" data-tab="info">INFO</button>
                        </div>
                        
                        <div id="tab-content-map" class="efb-tab-content active">
                            <div class="efb-section-title">MAP LAYERS</div>
                            <div class="layer-toggles">
                                <button id="map-btn-wxr" class="layer-btn">WEATHER RADAR</button>
                                <button id="map-btn-tfc" class="layer-btn">TRAFFIC (TCAS)</button>
                                <button id="map-btn-airspace" class="layer-btn">AIRSPACES</button>
                            </div>
                            <div class="efb-section-title">ACTIVE FLIGHT PLAN</div>
                            <div id="fpl-list" class="fpl-list"></div>
                        </div>

                        <div id="tab-content-charts" class="efb-tab-content">
                            <div class="efb-section-title">AIRPORT CHARTS</div>
                            <div class="chart-list">
                                <div class="chart-item" data-chart="apt">AIRPORT DIAGRAM</div>
                                <div class="chart-item" data-chart="sid">SID (DEPARTURE)</div>
                                <div class="chart-item" data-chart="star">STAR (ARRIVAL)</div>
                                <div class="chart-item" data-chart="app">ILS APPROACH</div>
                            </div>
                            <div id="active-chart-placeholder" style="margin-top:20px; border:1px dashed #30363d; padding:20px; text-align:center; color:#484f58; font-size:12px;">
                                SELECT A CHART TO VIEW
                            </div>
                        </div>

                        <div id="tab-content-info" class="efb-tab-content">
                            <div class="efb-section-title">MISSION STATUS</div>
                            <div id="efb-flight-info" style="font-size:12px; color:#8b949e; line-height:1.6;">
                                NO FLIGHT DATA
                            </div>
                        </div>
                    </div>
                    <div class="mfd-screen" id="radar-screen" style="flex:1;"></div>
                    
                    <!-- Chart Viewer Overlay -->
                    <div id="chart-viewer" style="display:none; position:absolute; top:0; left:0; width:100%; height:100%; background:#0d1117; z-index:10;">
                        <div class="chart-header">
                            <span id="chart-title" style="font-weight:bold; color:#58a6ff;">CHART VIEW</span>
                            <button id="chart-close" style="background:transparent; color:#f85149; border:1px solid #f85149; padding:2px 10px; font-size:12px;">CLOSE</button>
                        </div>
                        <div class="chart-body" id="chart-img-container" style="height:calc(100% - 40px); overflow:auto; display:flex; justify-content:center; align-items:center;">
                            <div style="border:1px solid #30363d; background:#ffffff; width:90%; height:90%; padding:20px; color:black; font-family:sans-serif;">
                                <div style="border-bottom:2px solid black; margin-bottom:10px; display:flex; justify-content:space-between;">
                                    <h2>JEPPESEN</h2>
                                    <h3>SIMULATED CHART</h3>
                                </div>
                                <div style="display:flex; gap:20px;">
                                    <div style="flex:2; border:1px solid #ccc; height:400px; position:relative;">
                                        <svg width="100%" height="100%" viewBox="0 0 400 400">
                                            <line x1="50" y1="350" x2="350" y2="50" stroke="black" stroke-width="2" />
                                            <circle cx="200" cy="200" r="5" fill="black" />
                                            <text x="210" y="200" font-size="12">VORTAC</text>
                                            <rect x="100" y="100" width="200" height="200" fill="none" stroke="#999" stroke-dasharray="5,5" />
                                        </svg>
                                    </div>
                                    <div style="flex:1; font-size:12px;">
                                        <strong>FREQUENCIES</strong><br>APP: 124.50<br>TWR: 118.10<br>GND: 121.90<br><br>
                                        <strong>NOTES</strong><br>1. DME REQUIRED.<br>2. DO NOT MISTAKE TAXIWAY FOR RUNWAY.<br>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="mfd-bezel"></div>
            </div>
        `;
        // Also update the layout source file to keep them in sync mentally for future ref
    }

    updateVehicle(data) {
        if (this.elCarSpeed) {
            const kmh = Math.round(data.speed * 3.6);
            this.elCarSpeed.textContent = kmh;
            const rpm = (data.throttle * 6) + (Math.random() * 0.1);
            this.elCarRpm.textContent = rpm.toFixed(1);
            return true;
        }
        
        if (this.elBoatSpeed) {
            const kts = Math.round(data.speed * 1.94);
            this.elBoatSpeed.textContent = kts;
            this.elBoatDepth.textContent = Math.max(0, -Math.round(data.altitude)).toFixed(0);
            
            const hdg = (MathUtils.radToDeg(data.heading) + 360) % 360;
            this.elBoatHdg.textContent = Math.round(hdg).toString().padStart(3,'0');
            if(this.elBoatNeedle) this.elBoatNeedle.style.transform = `rotate(${-hdg}deg)`;
            return true;
        }
        return false;
    }
}

