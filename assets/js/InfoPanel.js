export class InfoPanel {
    constructor() {
        this.containerId = 'efb-flight-info';
    }

    update(data) {
        const el = document.getElementById(this.containerId);
        if (!el || !data) return;
        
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