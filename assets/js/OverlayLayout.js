export const getOverlayHTML = () => `
    <!-- Controls Overlay -->
    <div id="controls-overlay">
        <div class="ctrl-header">
            <h2>FLIGHT CONTROLS</h2>
        </div>
        <div id="ctrl-list">
            <div class="ctrl-row"><span class="key">W / S</span> <span>PITCH / DRIVE</span></div>
            <div class="ctrl-row"><span class="key">A / D</span> <span>BANK / STEER</span></div>
            <div class="ctrl-row"><span class="key">Q / E</span> <span>RUDDER YAW</span></div>
            <div class="ctrl-row"><span class="key">SPACE</span> <span>THROTTLE UP</span></div>
            <div class="ctrl-row"><span class="key">SHIFT</span> <span>THROTTLE DOWN</span></div>
            <div class="ctrl-row"><span class="key">F</span> <span>FLAPS</span></div>
            <div class="ctrl-row"><span class="key">G</span> <span>GEAR</span></div>
            <div class="ctrl-row"><span class="key">B</span> <span>BRAKES</span></div>
            <div class="ctrl-row"><span class="key">Z</span> <span>AUTOPILOT</span></div>
            <div class="ctrl-row"><span class="key">C</span> <span>CAMERA / REAR</span></div>
            <div class="ctrl-row"><span class="key">T</span> <span>SPEED LOCK</span></div>
        </div>
    </div>

    <!-- Unified HUD Top Bar -->
    <div id="top-hud-bar">
        <div class="hud-group left">
            <button id="ai-comm-btn" class="hud-btn text-btn" data-role="ai-comm" title="Request AI Status Report">
                <span class="icon">💬</span> <span class="btn-lbl">AI COMM</span>
            </button>
        </div>
        <div class="hud-group center desktop-only">
            <button id="ap-toggle-btn" class="hud-btn text-btn" data-role="ap-toggle">
                <span class="icon">✈</span> <span class="btn-lbl">AP: OFF</span>
            </button>
            <button id="speed-lock-btn" class="hud-btn text-btn" data-role="speed-lock">
                <span class="icon">⚓</span> <span class="btn-lbl">SPD: OFF</span>
            </button>
            <button id="compass-toggle-btn" class="hud-btn text-btn" data-role="compass">
                <span class="icon">🧭</span> <span class="btn-lbl">COMPASS</span>
            </button>
            <button id="radio-toggle-btn" class="hud-btn text-btn" data-role="radio-toggle">
                <span class="icon">♪</span> <span class="btn-lbl">RADIO</span>
            </button>
            <button id="map-toggle-key" class="hud-btn text-btn" data-role="map-toggle">
                <span class="icon">🗺</span> <span class="btn-lbl">MAP</span>
            </button>
            <button id="learning-btn" class="hud-btn text-btn" data-role="learning">
                <span class="icon">🧠</span> <span class="btn-lbl">AI: OFF</span>
            </button>
        </div>
        <div class="hud-group right">
            <button id="pause-btn" class="hud-btn icon-btn" data-role="pause" title="Pause"><span class="icon">⏸</span></button>
            <button id="cam-btn" class="hud-btn icon-btn" data-role="camera" title="Cycle Camera"><span class="icon">👁</span></button>
            <button id="hud-menu-btn" class="hud-btn icon-btn mobile-only"><span class="icon">☰</span></button>
        </div>
    </div>

    <!-- Mobile Drawer -->
    <div id="hud-mobile-drawer">
        <div class="drawer-content">
            <div class="drawer-grid">
                <button class="hud-btn drawer-btn" data-role="ap-toggle"><span>✈</span> AUTOPILOT</button>
                <button class="hud-btn drawer-btn" data-role="speed-lock"><span>⚓</span> SPEED LOCK</button>
                <button class="hud-btn drawer-btn" data-role="compass"><span>🧭</span> COMPASS</button>
                <button class="hud-btn drawer-btn" data-role="radio-toggle"><span>♪</span> RADIO</button>
                <button class="hud-btn drawer-btn" data-role="map-toggle"><span>🗺</span> MAP</button>
            </div>
            <button id="drawer-close-btn" class="hud-btn full-width" style="margin-top:10px; background:#442222;">CLOSE</button>
        </div>
    </div>

    <!-- ELEVATION CONTROL SLIDER (RIGHT SIDE) -->
    <div id="elevation-control-container">
        <div class="el-label">PITCH</div>
        <div class="el-track">
            <div id="el-thumb"></div>
            <div class="el-center-mark"></div>
        </div>
        <div class="el-label">TRIM</div>
    </div>

    <div id="master-warning">TERRAIN</div>
    <div id="radio-container"></div>

    <div id="mobile-controls">
        <div id="throttle-slider-container"><div id="throttle-slider-track"></div><div id="throttle-slider-thumb"></div></div>
        <button id="camera-btn">C</button>
    </div>
`;