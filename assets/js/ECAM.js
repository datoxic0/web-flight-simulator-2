export class ECAM {
    constructor(masterWarningEl) {
        this.masterWarning = masterWarningEl;
        const mfdLeft = document.getElementById('mfd-left');
        // Clear old engine UI - Target the screen properly
        const screen = mfdLeft.querySelector('.mfd-screen');
        screen.innerHTML = ''; 
        
        // Add title/padding container
        const container = document.createElement('div');
        container.style.padding = '10px 0';
        screen.appendChild(container);

        // Build ECAM UI
        this.ecamN1 = this.createEcamRow(container, 'N1', '%');
        this.ecamEGT = this.createEcamRow(container, 'EGT', 'C');
        this.ecamFF = this.createEcamRow(container, 'FF', 'KG');

        // Flaps/Gear Area
        const sysContainer = document.createElement('div');
        sysContainer.className = 'ecam-msg-area';
        container.appendChild(sysContainer);
        this.ecamSys = sysContainer;
    }

    createEcamRow(parent, label, unit) {
        const row = document.createElement('div');
        row.className = 'ecam-gauge-row';
        row.innerHTML = `
            <div class="ecam-label">${label}</div>
            <div class="ecam-gauge"><div class="ecam-bar"></div></div>
            <div class="ecam-value">0</div>
        `;
        parent.appendChild(row);
        return {
            bar: row.querySelector('.ecam-bar'),
            val: row.querySelector('.ecam-value')
        };
    }

    updateEcamRow(rowObj, value, max) {
        const pct = Math.min(100, Math.max(0, (value / max) * 100));
        rowObj.bar.style.width = `${pct}%`;
        rowObj.val.textContent = Math.round(value);

        if (pct > 95) rowObj.bar.style.background = 'red';
        else if (pct > 85) rowObj.bar.style.background = 'orange';
        else rowObj.bar.style.background = '#0f0';
    }

    update(data) {
        // Hide ECAM logic for non-planes to avoid clutter/errors
        // Or just clear it
        if (!this.ecamN1.bar.parentElement) return; // Safety check

        const { throttle, gear, flaps, brakes } = data;

        // N1 (Fan Speed) approx throttle
        this.updateEcamRow(this.ecamN1, throttle * 100, 110);

        // EGT (Exhaust Gas Temp)
        const egt = 400 + (throttle * 450);
        this.updateEcamRow(this.ecamEGT, egt, 1000);

        // Fuel Flow
        const ff = 300 + (throttle * 2700);
        this.updateEcamRow(this.ecamFF, ff, 5000);

        // ECAM Messages
        let msgHTML = '';
        if (gear) msgHTML += '<div class="msg-info">GEAR: DOWN</div>';
        else msgHTML += '<div class="msg-info">GEAR: UP</div>';

        const flapPct = Math.round(flaps * 100);
        if (flapPct > 0) msgHTML += `<div class="msg-info">FLAPS: ${flapPct}%</div}`;

        if (brakes) msgHTML += '<div class="msg-warn">BRAKES</div>';

        // Warning integration
        if (this.masterWarning && this.masterWarning.style.display === 'block') {
            msgHTML += `<div class="msg-crit">${this.masterWarning.textContent}</div>`;
        }
        this.ecamSys.innerHTML = msgHTML;
    }
}