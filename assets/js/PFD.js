import { MathUtils } from 'three';

export class PFD {
    constructor() {
        this.pfdScreen = document.getElementById('pfd-screen');
        this.pfdBackground = document.getElementById('pfd-background');
        this.pitchLadderContainer = document.getElementById('pitch-ladder-container');
        this.speedBox = document.getElementById('box-speed');
        this.speedTapeContent = document.getElementById('speed-tape-content');
        this.altBox = document.getElementById('box-alt');
        this.altTapeContent = document.getElementById('alt-tape-content');
        this.compassInner = document.getElementById('compass-strip-inner');

        // Smoothing buffers
        this.smoothPitch = 0;
        this.smoothRoll = 0;
        this.smoothAlpha = 0;
        this.smoothBeta = 0;

        this.initPFD();
    }

    initPFD() {
        // Modify Boresight for Airbus look
        const bs = document.getElementById('pfd-boresight');
        if(bs) {
            bs.innerHTML = `
                <div class="boresight-wing left"></div>
                <div class="boresight-dot"></div>
                <div class="boresight-wing right"></div>
            `;
        }

        // Add FPV
        this.fpvEl = document.createElement('div');
        this.fpvEl.id = 'pfd-fpv';
        this.fpvEl.innerHTML = `
            <div class="bird-tail"></div>
            <div class="bird-wing-l"></div>
            <div class="bird-body"></div>
            <div class="bird-wing-r"></div>
        `;
        this.pfdScreen.appendChild(this.fpvEl);

        // Autopilot Annunciator
        this.apEl = document.createElement('div');
        this.apEl.style.cssText = "position:absolute; top:20px; left:50%; transform:translateX(-50%); color:#0f0; font-family:'Share Tech Mono'; font-weight:bold; font-size:16px; display:none; background:rgba(0,20,0,0.5); padding:2px 8px; border:1px solid #0f0;";
        this.apEl.textContent = "AP 1";
        this.pfdScreen.appendChild(this.apEl);

        // Pitch Ladder
        this.pitchLadderContainer.innerHTML = '<div style="position:absolute; top:50%; left:50%; transform:translate(-50%, -50%); width:100%; height:2px; background:yellow; box-shadow:0 0 2px black;"></div>'; // Horizon line

        for (let i = 90; i >= -90; i -= 10) { 
            if (i === 0) continue; 
            const line = document.createElement('div');
            line.className = 'pitch-line';
            const pxPerDeg = 12;
            line.style.top = `calc(50% + ${-i * pxPerDeg}px)`;
            line.style.width = (Math.abs(i) % 30 === 0) ? '120px' : '60px';

            if (Math.abs(i) % 10 === 0) {
                const numL = document.createElement('span');
                numL.textContent = Math.abs(i);
                const numR = document.createElement('span');
                numR.textContent = Math.abs(i);
                line.appendChild(numL);
                line.appendChild(numR);
            }
            this.pitchLadderContainer.appendChild(line);
        }

        // Airbus Tapes: Speed (Left), Alt (Right)
        this.buildTape(this.speedTapeContent, 0, 1000, 10, (val) => val % 100 === 0 ? val : '');
        this.buildTape(this.altTapeContent, 0, 60000, 100, (val) => val % 1000 === 0 ? (val/1000) + '000' : '');

        // Compass Strip
        this.compassInner.innerHTML = '';
        for (let i = 0; i <= 720; i += 10) {
            const tick = document.createElement('div');
            tick.className = 'compass-tick';
            tick.style.left = (i * 4) + 'px'; 
            if (i % 30 === 0) {
                tick.style.height = '15px';
                const lbl = document.createElement('div');
                lbl.className = 'compass-label';
                lbl.style.fontFamily = 'sans-serif';
                lbl.style.fontSize = '14px';
                lbl.style.fontWeight = 'bold';
                let deg = i % 360;
                let txt = (deg/10).toString().padStart(2, '0');
                if(deg===0) txt="N"; if(deg===90) txt="E"; if(deg===180) txt="S"; if(deg===270) txt="W";
                lbl.textContent = txt;
                lbl.style.left = (i * 4) + 'px';
                this.compassInner.appendChild(lbl);
            }
            this.compassInner.appendChild(tick);
        }
    }

    buildTape(container, min, max, step, labelFn) {
        container.innerHTML = '';
        const pxPerUnit = 2.0; 
        for (let i = min; i <= max; i += step) {
            const tick = document.createElement('div');
            tick.className = 'tape-tick';
            tick.style.bottom = (i * pxPerUnit) + 'px';
            container.appendChild(tick);

            const lblText = labelFn(i);
            if (lblText) {
                const txt = document.createElement('div');
                txt.style.position = 'absolute';
                txt.style.bottom = (i * pxPerUnit - 6) + 'px';
                txt.style.color = 'white';
                txt.style.fontSize = '12px';
                txt.style.fontFamily = 'sans-serif';
                txt.textContent = lblText;

                if (container.id.includes('alt')) {
                    txt.style.left = '2px';
                } else {
                    txt.style.right = '12px';
                }
                container.appendChild(txt);
            }
        }
    }

    update(data) {
        const { speed, altitude, heading, pitch, roll, alpha, beta, autopilot } = data;

        const knots = speed * 1.94384;
        const feet = altitude * 3.28084;
        const degHead = (MathUtils.radToDeg(heading) + 360) % 360;
        const degPitch = MathUtils.radToDeg(pitch);
        const degRoll = MathUtils.radToDeg(roll);
        const degAlpha = MathUtils.radToDeg(alpha);
        const degBeta = MathUtils.radToDeg(beta);

        // Smooth PFD
        this.smoothPitch = MathUtils.lerp(this.smoothPitch, degPitch, 0.2);
        this.smoothRoll = MathUtils.lerp(this.smoothRoll, degRoll, 0.2);
        this.smoothAlpha = MathUtils.lerp(this.smoothAlpha, degAlpha, 0.1);
        this.smoothBeta = MathUtils.lerp(this.smoothBeta, degBeta, 0.1);

        // Autopilot Status
        if (autopilot && this.apEl) {
             this.apEl.style.display = 'block';
             this.apEl.style.color = '#0f0';
             this.apEl.style.borderColor = '#0f0';
             this.apEl.textContent = "AP ENGAGED";
        } else if (this.apEl) {
             // Show FD OFF or similar? Or just hide.
             this.apEl.style.display = 'none';
        }

        // Horizon
        const pxPerDeg = 12;
        if (this.pfdBackground) {
            this.pfdBackground.style.transform = `rotate(${-this.smoothRoll}deg) translateY(${this.smoothPitch * pxPerDeg}px)`;
        }

        // Tapes
        this.speedBox.textContent = Math.round(knots);
        const pxPerKnot = 2.0; 
        this.speedTapeContent.style.transform = `translateY(${knots * pxPerKnot}px)`;

        this.altBox.textContent = Math.floor(feet / 20) * 20;
        this.altTapeContent.style.transform = `translateY(${feet * 2.0}px)`;

        // Compass (4px per degree)
        this.compassInner.style.transform = `translateX(${-degHead * 4}px)`;

        // FPV (The Bird)
        if (this.fpvEl) {
            if(speed > 30) {
                this.fpvEl.style.display = 'block';
                const fpvY = -this.smoothAlpha * pxPerDeg; 
                const fpvX = this.smoothBeta * pxPerDeg * 2.0; 
                this.fpvEl.style.transform = `translate(calc(-50% + ${fpvX}px), calc(-50% + ${fpvY}px))`;
            } else {
                this.fpvEl.style.display = 'none';
            }
        }
    }
}