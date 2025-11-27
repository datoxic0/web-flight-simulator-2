export const getMenuHTML = () => `
    <div id="main-menu" class="menu-overlay" style="display:flex;">
        <div class="menu-content">
            <h1 class="glitch" data-text="FLIGHT SIMULATION 2025">WEB FLIGHT SIM 2025</h1>
            <p style="color:#00ccff; letter-spacing: 2px; margin-bottom:20px;">NEXT GEN AVIONICS & PHYSICS ENGINE</p>
            
            <div class="menu-group">
                <label style="color:#00ff00; font-size:14px; font-weight:bold; display:block; text-align:left; border-bottom: 1px solid #00ff00; margin-bottom: 5px;">MISSION PROFILE (MODE)</label>
                <div class="selector-row" id="mode-selector" role="radiogroup" aria-label="Game Mode Selection">
                    <button class="ac-select-btn selected" data-mode="ATMOSPHERE" role="radio" aria-checked="true" aria-label="Atmospheric Flight Mode">ATMOSPHERIC FLIGHT</button>
                    <button class="ac-select-btn" data-mode="SPACE" role="radio" aria-checked="false" aria-label="Orbital Operations Mode">ORBITAL OPS</button>
                    <button class="ac-select-btn" data-mode="EARTH" role="radio" aria-checked="false" aria-label="Ground Operations Mode">EARTH OPS</button>
                    <button class="ac-select-btn" data-mode="OCEAN" role="radio" aria-checked="false" aria-label="Ocean Operations Mode">OCEAN OPS</button>
                </div>
            </div>

            <div class="menu-group">
                <label style="color:#888; font-size:12px; display:block; text-align:left;">AIRCRAFT SELECTION</label>
                <div id="aircraft-selector" class="selector-row" role="listbox" aria-label="Select Aircraft"></div>
                <div id="aircraft-stats" style="font-size: 12px; color: #00ccff; text-align: left; margin-top: 5px;"></div>
            </div>

            <div class="menu-group">
                <label style="color:#888; font-size:12px; display:block; text-align:left;">AIRCRAFT LIVERY</label>
                <div class="customization-panel" id="paint-selector" role="radiogroup" aria-label="Select Livery Color">
                    <div class="paint-chip" style="background:#8899aa;" data-color="0x8899aa" role="radio" aria-label="Grey Livery"></div>
                    <div class="paint-chip" style="background:#111111;" data-color="0x111111" role="radio" aria-label="Black Livery"></div>
                    <div class="paint-chip" style="background:#eeeeee;" data-color="0xffffff" role="radio" aria-label="White Livery"></div>
                    <div class="paint-chip" style="background:#cc0000;" data-color="0xcc0000" role="radio" aria-label="Red Livery"></div>
                    <div class="paint-chip" style="background:#0044aa;" data-color="0x0044aa" role="radio" aria-label="Blue Livery"></div>
                    <div class="paint-chip" style="background:#ddaa00;" data-color="0xffaa00" role="radio" aria-label="Gold Livery"></div>
                </div>
            </div>

            <div class="menu-group">
                <label style="color:#ffcc00; font-size:12px; display:block; text-align:left;">COCKPIT RADIO</label>
                <div class="radio-compact-row">
                    <button id="radio-prev" class="radio-nav-btn" aria-label="Previous Station">&lt;</button>
                    <div class="radio-display-compact">
                        <span id="radio-station-name">OFF</span>
                    </div>
                    <button id="radio-next" class="radio-nav-btn" aria-label="Next Station">&gt;</button>
                    
                    <div class="radio-separator"></div>
                    
                    <div class="radio-mode-compact">
                        <label class="radio-mode-label"><input type="radio" name="radio-mode" value="REPEAT_ALL" checked> ALL</label>
                        <label class="radio-mode-label"><input type="radio" name="radio-mode" value="REPEAT_ONE"> ONE</label>
                    </div>
                </div>
                
                <div style="display:flex; align-items:center; margin-top:10px; gap:10px; background:rgba(255,255,255,0.05); padding:6px; border-radius:4px;">
                    <span style="font-size:10px; color:#888; font-weight:bold; min-width:60px;">RADIO VOL</span>
                    <input type="range" id="radio-vol-slider" min="0" max="1" step="0.1" value="0.5" style="flex:1; height:4px; accent-color:#ffcc00; cursor:pointer;" aria-label="Radio Volume">
                </div>

                <div style="display:flex; align-items:center; margin-top:5px; gap:10px; background:rgba(255,255,255,0.05); padding:6px; border-radius:4px;">
                    <span style="font-size:10px; color:#888; font-weight:bold; min-width:60px;">SFX VOL</span>
                    <input type="range" id="menu-vol-slider" min="0" max="1" step="0.1" value="0.5" style="flex:1; height:4px; accent-color:#00ccff; cursor:pointer;" aria-label="Master Volume">
                </div>
            </div>

            <div class="menu-group">
                <label for="airport-select" style="color:#888; font-size:12px; display:block; text-align:left;">DEPARTURE AIRPORT</label>
                <select id="airport-select" aria-label="Select Departure Airport"></select>
            </div>

            <div class="menu-group">
                <label for="destination-select" style="color:#888; font-size:12px; display:block; text-align:left;">DESTINATION AIRPORT</label>
                <select id="destination-select" aria-label="Select Destination Airport"></select>
            </div>
            
            <div class="menu-group" style="text-align:left; margin-top:15px; padding: 10px; background: rgba(0, 50, 30, 0.3); border: 1px solid #00aa00; display:flex; align-items:center; gap:15px; border-radius: 4px;">
                <input type="checkbox" id="start-with-ap" style="width:20px; height:20px; cursor:pointer; accent-color: #00ff00;" aria-label="Enable Autopilot and Air Start on Launch">
                <label for="start-with-ap" style="color:#00ff00; font-size:16px; font-weight:bold; cursor:pointer; letter-spacing:1px;">AUTO-PILOT & AIR START</label>
            </div>

            <button id="resume-flight-btn" class="btn-primary" style="display:none; background: #cc00ff; margin-bottom:10px;" aria-label="Resume Last Flight Session">RESUME LAST SORTIE</button>
            <button id="start-btn" class="btn-primary" aria-label="Start Simulation">INITIATE FLIGHT</button>
            
            <div style="display:flex; gap:10px; justify-content:center; margin-top:10px;">
                <button id="airport-intel-main-btn" class="btn-secondary" style="font-size:14px; padding: 8px 10px; flex:1; border-color:#ffaa00; color:#ffaa00;" aria-label="Open Airport Intelligence Map">AIRPORT INTEL (MAP)</button>
                <button id="encyclopedia-btn" class="btn-secondary" style="font-size:14px; padding: 8px 10px; flex:1; border-color:#0088aa;" aria-label="Open Aerospace Database Encyclopedia">AEROSPACE DATABASE</button>
            </div>
        </div>
    </div>
    
    <div id="encyclopedia-menu" class="menu-overlay" role="dialog" aria-label="Encyclopedia" aria-modal="true">
        <div class="encyclopedia-container">
            <div class="encyclopedia-header">
                <h1>AEROSPACE ARCHIVE</h1>
                <button id="close-enc-btn" class="close-btn" aria-label="Close Encyclopedia">X</button>
            </div>
            <div id="encyclopedia-content" class="encyclopedia-body"></div>
        </div>
    </div>

    <div id="pause-menu" class="menu-overlay" role="dialog" aria-label="Pause Menu" aria-modal="true">
        <div class="menu-content">
            <h1 style="color: #00ffcc;">SYSTEM PAUSED</h1>
            
            <div style="width:100%; margin-bottom:20px; text-align:left; background:rgba(0,0,0,0.3); padding:15px; border-radius:8px; border:1px solid #334455;">
                <div style="display:flex; justify-content:space-between; font-size:12px; color:#8899aa; margin-bottom:10px; font-weight:bold;">
                    <span>SFX / ENGINE VOLUME</span>
                    <span id="pause-vol-display" style="color:#00ccff;">50%</span>
                </div>
                <input type="range" id="pause-vol-slider" min="0" max="1" step="0.1" value="0.5" style="width:100%; height:6px; accent-color:#00ccff; cursor:pointer;" aria-label="Pause Menu Volume Control">
                
                <div style="display:flex; justify-content:space-between; font-size:12px; color:#8899aa; margin:15px 0 10px 0; font-weight:bold;">
                    <span>RADIO VOLUME</span>
                    <span id="pause-radio-display" style="color:#ffcc00;">50%</span>
                </div>
                <input type="range" id="pause-radio-slider" min="0" max="1" step="0.1" value="0.5" style="width:100%; height:6px; accent-color:#ffcc00; cursor:pointer;" aria-label="Pause Menu Radio Volume">
            </div>

            <button id="resume-btn" aria-label="Resume Game">RESUME MISSION</button>
            <button id="airport-intel-btn" style="border-color:#ffaa00; color:#ffaa00;" aria-label="View Airport Schematic">AIRPORT SCHEMATIC</button>
            <button id="save-data-btn" style="border-color:#00ff00; color:#00ff00;" aria-label="Save Progress to Cloud">SAVE PROGRESS</button>
            <button id="change-loc-btn" aria-label="Return to Main Menu">CHANGE LOCATION</button>
            <button id="restart-btn" aria-label="Restart Current Flight">RESTART SORTIE</button>
        </div>
    </div>

    <div id="airport-modal" class="menu-overlay" role="dialog" aria-label="Airport Details" aria-modal="true">
        <div class="menu-content" style="width:60%; max-width:800px; padding:20px; display:flex; flex-direction:column; background:rgba(0,0,0,0.9); border:2px solid #ffaa00;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; border-bottom:1px solid #ffaa00; padding-bottom:10px;">
                <h1 style="color:#ffaa00; font-size:24px; margin:0;">AIRPORT INTELLIGENCE</h1>
                <button id="close-airport-btn" style="background:#ff3333; border:none; color:white; font-weight:bold; padding:5px 15px;" aria-label="Close Airport Modal">X</button>
            </div>
            
            <div style="color:#ccc; font-family:'Share Tech Mono'; text-align:left;">
                <p>LIVE FEED ESTABLISHED.</p>
                <p>HOLOGRAPHIC PROJECTION: <strong>ACTIVE IN WORLD</strong></p>
                <p>LOCATION: <strong>RUNWAY 09R THRESHOLD</strong></p>
                <br>
                <p style="color:#ffaa00">Look for the large holographic displays near the terminal building to view detailed schematics.</p>
            </div>
        </div>
    </div>

    <div id="crash-menu" class="menu-overlay" role="alertdialog" aria-label="Crash Report" aria-modal="true">
        <div class="menu-content">
            <h1 style="font-size: 48px; color: #ff3333;">CRITICAL FAILURE</h1>
            <p id="crash-reason" style="color: #ffaaaa; font-size:20px;">HULL INTEGRITY COMPROMISED</p>
            <button id="crash-restart-btn" aria-label="Restart after crash">SYSTEM REBOOT</button>
        </div>
    </div>
    
    <!-- FLOATING TACTICAL WINDOW (Replaces old modal) -->
    <div id="tactical-modal" style="display:none; position: absolute; top: 100px; left: 100px; z-index: 5000; pointer-events: auto;" role="dialog" aria-label="Tactical Data Window">
        <div class="tactical-window">
            <div class="tactical-header" id="tactical-drag-handle">
                <div style="display:flex; align-items:center; gap:10px;">
                    <span style="color:#00ccff; font-size:14px;" aria-hidden="true">♦</span>
                    <span id="tactical-title">TARGET INFO</span>
                </div>
                <div class="tactical-win-controls">
                    <button id="tactical-close" class="win-btn" aria-label="Close Window">✕</button>
                </div>
            </div>
            <div id="tactical-body" class="tactical-body"></div>
            <div id="tactical-actions" class="tactical-actions"></div>
        </div>
    </div>
`;

