export const getDashboardHTML = () => `
    <div id="dashboard">
        <div id="mfd-left" class="mfd-panel">
            <div class="mfd-header">
                <div style="display:flex; align-items:center; gap:6px;">
                    <span class="icon" style="color:#00ff88;">⚙</span> 
                    <span>ENG / SYS</span>
                </div>
            </div>
            <div class="mfd-screen">
                <!-- Use ECAM styling logic instead of old eng-row for consistency if ECAM.js overwrites it -->
                <!-- Placeholder structure that ECAM.js will attach to -->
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
            <div class="mfd-header" style="padding: 0 12px; height: 40px; display:flex; align-items:center; justify-content:space-between;">
                <!-- EFB BUTTON -->
                <button id="efb-header-label" class="mfd-btn" style="width:auto; min-width:60px; padding: 0 10px; overflow:hidden; cursor:pointer; pointer-events:auto; border-radius:4px;" title="Toggle Electronic Flight Bag" aria-label="Toggle Electronic Flight Bag Menu">
                    <span class="icon" style="color:#58a6ff; font-size:16px;">📟</span>
                    <span class="mfd-title-text" style="color:#58a6ff; font-weight:800; font-size:12px; white-space:nowrap; margin-left:6px;">EFB</span>
                </button>
                <div class="mfd-controls" style="display:flex; gap:10px; align-items:center;">
                    <!-- Fixed ID binding -->
                    <button id="map-btn-view" class="mfd-btn active" title="Toggle 2D/3D View" aria-label="Toggle 2D or 3D Map Perspective">3D</button>
                    <button id="map-btn-mode" class="mfd-btn" title="Map Mode" aria-label="Switch Map Layer Mode">🗺</button>
                    <button id="map-btn-ctr" class="mfd-btn active" title="Center Plane" aria-label="Re-center Map on Aircraft">🎯</button>
                    <button id="map-btn-exp" class="mfd-btn highlight" title="Expand" aria-label="Toggle Fullscreen Map">⤢</button>
                </div>
            </div>
            <div class="mfd-content-wrapper" style="position:relative; width:100%; height:100%; display:flex; background:#000; flex:1; overflow:hidden;">
                <div id="efb-sidebar" class="efb-sidebar" style="display:none;">
                    <div class="efb-tab-row" role="tablist">
                        <button class="efb-tab active" data-tab="map" role="tab" aria-selected="true" aria-label="Map Settings Tab">MAP</button>
                        <button class="efb-tab" data-tab="charts" role="tab" aria-selected="false" aria-label="Charts Tab">CHARTS</button>
                        <button class="efb-tab" data-tab="info" role="tab" aria-selected="false" aria-label="Mission Info Tab">INFO</button>
                    </div>
                    
                    <div id="tab-content-map" class="efb-tab-content active" role="tabpanel">
                        <div class="efb-section-title">MAP LAYERS</div>
                        <div class="layer-toggles">
                            <button id="map-btn-wxr" class="layer-btn" aria-label="Toggle Weather Radar Layer">WEATHER RADAR</button>
                            <button id="map-btn-tfc" class="layer-btn" aria-label="Toggle Traffic Layer">TRAFFIC (TCAS)</button>
                            <button id="map-btn-airspace" class="layer-btn" aria-label="Toggle Airspace Layer">AIRSPACES</button>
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

                    <div id="tab-content-info" class="efb-tab-content" role="tabpanel">
                        <div class="efb-section-title">MISSION STATUS</div>
                        <div id="efb-flight-info" style="font-size:12px; color:#8b949e; line-height:1.6;">
                            NO FLIGHT DATA
                        </div>
                    </div>
                </div>
                <div class="mfd-screen" id="radar-screen" style="flex:1;" aria-label="Interactive Map Display"></div>
                
                <!-- Chart Viewer Overlay -->
                <div id="chart-viewer" style="display:none; position:absolute; top:0; left:0; width:100%; height:100%; background:#0d1117; z-index:10;" aria-modal="true" role="dialog" aria-label="Chart Viewer">
                    <div class="chart-header">
                        <span id="chart-title" style="font-weight:bold; color:#58a6ff;">CHART VIEW</span>
                        <button id="chart-close" style="background:transparent; color:#f85149; border:1px solid #f85149; padding:2px 10px; font-size:12px;" aria-label="Close Chart Viewer">CLOSE</button>
                    </div>
                    <div class="chart-body" id="chart-img-container" style="height:calc(100% - 40px); overflow:auto; display:flex; justify-content:center; align-items:center;">
                        <div style="border:1px solid #30363d; background:#ffffff; width:90%; height:90%; padding:20px; color:black; font-family:sans-serif;">
                            <!-- Procedural Chart Mockup -->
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
                                    <strong>FREQUENCIES</strong><br>
                                    APP: 124.50<br>
                                    TWR: 118.10<br>
                                    GND: 121.90<br><br>
                                    <strong>NOTES</strong><br>
                                    1. DME REQUIRED.<br>
                                    2. DO NOT MISTAKE TAXIWAY FOR RUNWAY.<br>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="mfd-bezel"></div>
        </div>
    </div>
`;

