import { MathUtils } from 'three';

export class HUD {
    constructor() {
        this.hudCanvas = document.createElement('canvas');
        this.hudCanvas.id = 'hud-overlay';
        // IMPORTANT: Ensure pointer events pass through so buttons work
        this.hudCanvas.style.pointerEvents = 'none'; 
        document.getElementById('ui-layer').appendChild(this.hudCanvas);
        this.hudCtx = this.hudCanvas.getContext('2d');
        
        this.resizeHUD();
        window.addEventListener('resize', () => this.resizeHUD());
        
        this.showCompass = true; // State for Compass Tape Visibility
    }

    resizeHUD() {
        this.hudCanvas.width = window.innerWidth;
        this.hudCanvas.height = window.innerHeight;
    }

    setCompassVisible(visible) {
        this.showCompass = visible;
    }

    update(data, uiType) {
        this.hudCanvas.style.display = 'block';
        
        // Hide HUD completely for Cars/Boats, let Dashboard take over
        // data.category comes from where? Need to pass it or infer from uiType
        
        if (uiType === 'CAR' || uiType === 'BOAT' || uiType === 'SUB') {
            this.hudCanvas.style.display = 'none';
            return;
        }
        
        if (uiType === 'ROTARY') {
            this.drawIHADSS(data);
        } else {
            this.drawMilitaryHUD(data);
        }
    }

    drawIHADSS(data) {
        // Apache Integrated Helmet and Display Sighting System Style
        const ctx = this.hudCtx;
        const w = this.hudCanvas.width;
        const h = this.hudCanvas.height;
        const cx = w / 2;
        const cy = h / 2;

        ctx.clearRect(0, 0, w, h);

        // Color: Monocle Green/Yellow
        const color = '#ddff00'; 
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 2;
        ctx.font = '20px "Share Tech Mono"';

        // -- CENTER LINE OF SIGHT --
        // This stays always
        ctx.beginPath();
        ctx.moveTo(cx - 20, cy); ctx.lineTo(cx + 20, cy);
        ctx.moveTo(cx, cy - 20); ctx.lineTo(cx, cy + 20);
        ctx.stroke();
        
        // -- HEADING TAPE (TOP) --
        if (this.showCompass) {
            // Moved down to avoid toolbar overlap
            const tapeY = 90; 
            const hdgDeg = (MathUtils.radToDeg(data.heading) + 360) % 360;
            const pxPerDeg = 6;
            
            ctx.save();
            ctx.beginPath();
            ctx.rect(cx - 150, tapeY, 300, 40);
            ctx.clip();
            
            // Draw Ticks
            ctx.textAlign = 'center';
            const startDeg = Math.floor(hdgDeg / 10) * 10 - 30;
            const endDeg = startDeg + 60;
            
            for(let d = startDeg; d <= endDeg; d+=10) {
                const delta = d - hdgDeg;
                const x = cx + (delta * pxPerDeg);
                
                ctx.beginPath();
                ctx.moveTo(x, tapeY + 40);
                ctx.lineTo(x, tapeY + 30);
                ctx.stroke();
                
                let txt = (d < 0 ? d + 360 : d % 360).toString().padStart(3,'0');
                ctx.fillText(txt, x, tapeY + 25);
            }
            ctx.restore();
            
            // Caret for Heading
            ctx.beginPath();
            ctx.moveTo(cx, tapeY + 45); ctx.lineTo(cx - 5, tapeY + 55); ctx.lineTo(cx + 5, tapeY + 55); ctx.closePath();
            ctx.fill();
        }

        // -- FLIGHT PATH VECTOR & HORIZON --
        // "Vertical Green Moving Overlay" controlled by Compass Button as requested
        if (this.showCompass) {
            const fovScale = h / 40; 
            const alphaDeg = MathUtils.radToDeg(data.alpha);
            const betaDeg = MathUtils.radToDeg(data.beta);
            
            const fpvY = cy + (-alphaDeg * fovScale);
            const fpvX = cx + (betaDeg * fovScale);
            
            ctx.beginPath();
            ctx.arc(fpvX, fpvY, 10, 0, Math.PI*2);
            ctx.moveTo(fpvX, fpvY-10); ctx.lineTo(fpvX, fpvY-15);
            ctx.stroke();
            
            // -- HORIZON LINE (Dashed) --
            const pitchDeg = MathUtils.radToDeg(data.pitch);
            const rollRad = -data.roll;
            
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(rollRad);
            ctx.translate(0, pitchDeg * fovScale);
            
            ctx.strokeStyle = color;
            ctx.setLineDash([10, 10]);
            ctx.beginPath();
            ctx.moveTo(-200, 0); ctx.lineTo(200, 0);
            ctx.stroke();
            ctx.restore();
        }

        // -- TORQUE (Left) --
        const torque = Math.round(data.throttle * 110); // Simulated %
        ctx.textAlign = 'right';
        ctx.font = '24px "Share Tech Mono"';
        ctx.fillText(`${torque}%`, cx - 150, cy);
        ctx.font = '14px "Share Tech Mono"';
        ctx.fillText("TRQ", cx - 150, cy + 15);
        
        ctx.strokeRect(cx - 220, cy - 25, 80, 50);

        // -- ALTITUDE (Right) --
        const agl = Math.round(data.agl * 3.28);
        ctx.textAlign = 'left';
        ctx.font = '24px "Share Tech Mono"';
        ctx.fillText(`${agl}`, cx + 150, cy);
        ctx.font = '14px "Share Tech Mono"';
        ctx.fillText("RALT", cx + 150, cy + 15);
        ctx.strokeRect(cx + 140, cy - 25, 90, 50);
    }

    drawMilitaryHUD(data) {
        const ctx = this.hudCtx;
        const w = this.hudCanvas.width;
        const h = this.hudCanvas.height;
        const cx = w / 2;
        const cy = h / 2;

        ctx.clearRect(0, 0, w, h);

        const color = '#00ff44'; // Military Green
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 1.5;
        ctx.font = '18px "Share Tech Mono", monospace';
        
        // -- BORESIGHT --
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy); ctx.lineTo(cx + 10, cy);
        ctx.moveTo(cx, cy - 10); ctx.lineTo(cx, cy + 10);
        ctx.stroke();

        // -- PITCH LADDER & FPV --
        // Controlled by "Compass" button (The vertical moving overlay)
        if (this.showCompass) {
            const pxPerDeg = h / 50; // FOV scaling
            
            // -- FLIGHT PATH VECTOR --
            const alphaDeg = MathUtils.radToDeg(data.alpha);
            const betaDeg = MathUtils.radToDeg(data.beta);
            
            const fpvY = cy + (-alphaDeg * pxPerDeg);
            const fpvX = cx + (betaDeg * pxPerDeg);

            // ENERGY CARET
            ctx.save();
            ctx.translate(fpvX, fpvY);
            
            // Draw Bird
            ctx.beginPath();
            ctx.arc(0, 0, 8, 0, Math.PI*2);
            ctx.moveTo(-15, 0); ctx.lineTo(-8, 0);
            ctx.moveTo(8, 0); ctx.lineTo(15, 0);
            ctx.moveTo(0, -8); ctx.lineTo(0, -15);
            ctx.stroke();

            // Caret
            if (data.acceleration !== undefined && Math.abs(data.acceleration) > 0.1) {
                 ctx.beginPath();
                 const caretX = -25;
                 if (data.acceleration > 0) {
                     ctx.moveTo(caretX, -6); ctx.lineTo(caretX + 6, 0); ctx.lineTo(caretX, 6);
                 } else {
                     ctx.moveTo(caretX + 6, -6); ctx.lineTo(caretX, 0); ctx.lineTo(caretX + 6, 6);
                 }
                 ctx.stroke();
            }

            ctx.restore();

            // -- PITCH LADDER --
            const pitchDeg = MathUtils.radToDeg(data.pitch);
            const rollRad = -data.roll;
            
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(rollRad);
            ctx.translate(0, pitchDeg * pxPerDeg);
            
            // Horizon
            ctx.beginPath();
            ctx.moveTo(-200, 0); ctx.lineTo(200, 0);
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.lineWidth = 1.5;

            // Bars
            for (let i = -90; i <= 90; i+=5) {
                if (i === 0) continue;
                const y = -i * pxPerDeg;
                if (Math.abs(y + pitchDeg * pxPerDeg) > h * 0.6) continue;
                
                const width = (i % 10 === 0) ? 80 : 40;
                ctx.beginPath();
                
                if (i < 0) ctx.setLineDash([5, 5]);
                else ctx.setLineDash([]);

                ctx.moveTo(-width, y);
                ctx.lineTo(-width + 20, y);
                ctx.lineTo(-width + 20, y + (i > 0 ? 5 : -5));
                
                ctx.moveTo(width, y);
                ctx.lineTo(width - 20, y);
                ctx.lineTo(width - 20, y + (i > 0 ? 5 : -5));
                
                ctx.stroke();
                
                ctx.setLineDash([]);
                ctx.fillText(Math.abs(i), -width - 30, y + 5);
            }
            ctx.restore();
        }

        // -- DATA BLOCKS --
        // Add semi-transparent backing for better readability
        const speedKnots = Math.round(data.speed * 1.94384);
        
        ctx.fillStyle = 'rgba(0, 20, 0, 0.5)';
        ctx.fillRect(cx - 250, cy - 20, 60, 40);
        ctx.strokeStyle = color;
        ctx.strokeRect(cx - 250, cy - 20, 60, 40);
        
        ctx.fillStyle = color;
        ctx.font = '24px "Share Tech Mono"';
        ctx.textAlign = 'right';
        ctx.fillText(speedKnots, cx - 200, cy + 8);
        ctx.font = '12px "Share Tech Mono"';
        ctx.fillText("KTS", cx - 200, cy - 25);
        
        const altFt = Math.round(data.altitude * 3.28084);
        
        ctx.fillStyle = 'rgba(0, 20, 0, 0.5)';
        ctx.fillRect(cx + 190, cy - 20, 80, 40);
        ctx.strokeRect(cx + 190, cy - 20, 80, 40);
        
        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.font = '24px "Share Tech Mono"';
        ctx.fillText(altFt, cx + 200, cy + 8);
        ctx.font = '12px "Share Tech Mono"';
        ctx.fillText("ALT", cx + 200, cy - 25);
        
        // COMPASS TAPE LOGIC (CONDITIONAL)
        if (this.showCompass) {
            const hdg = Math.round((MathUtils.radToDeg(data.heading) + 360) % 360);
            
            // Moved Compass Tape to the bottom to attach to the dashboard glass
            const tapeY = h - 110;
            
            // Tape Box (Visual guide)
            ctx.beginPath();
            ctx.moveTo(cx - 150, tapeY); ctx.lineTo(cx + 150, tapeY);
            ctx.stroke();
            
            // Ticks
            const pxPerDegHdg = 8;
            const startDeg = Math.floor(hdg / 10) * 10 - 20;
            const endDeg = startDeg + 40;
            
            ctx.textAlign = 'center';
            
            ctx.save();
            ctx.beginPath();
            ctx.rect(cx - 150, tapeY - 30, 300, 60);
            ctx.clip();

            for(let d = startDeg; d <= endDeg; d+=5) {
                const delta = d - hdg; // Degrees diff
                const x = cx + (delta * pxPerDegHdg);
                
                ctx.beginPath();
                ctx.moveTo(x, tapeY - 30);
                ctx.lineTo(x, tapeY - 20);
                ctx.stroke();
                
                let txt = (d < 0 ? d + 360 : d % 360).toString().padStart(3,'0');
                ctx.fillText(txt, x, tapeY - 5);
            }
            ctx.restore();

            // Caret for Heading Tape
            ctx.beginPath();
            ctx.moveTo(cx, tapeY - 20); ctx.lineTo(cx - 5, tapeY - 10); ctx.lineTo(cx + 5, tapeY - 10); ctx.closePath();
            ctx.fill();
        }

        const turnG = 1.0 + Math.abs(data.roll) * 1.5;
        ctx.textAlign = 'left';
        ctx.fillText(`G ${turnG.toFixed(1)}`, cx - 250, cy + 100);
        
        const mach = (data.speed / 340).toFixed(2);
        ctx.fillText(`M ${mach}`, cx - 250, cy + 120);

        if (data.nav.hasDestination) {
            ctx.textAlign = 'left';
            const baseX = cx + 200;
            const baseY = cy + 60;
            const lineHeight = 20;
            
            ctx.font = '14px "Share Tech Mono"';
            ctx.fillStyle = '#00ccff';
            
            ctx.fillText(`WPT ${data.nav.destName.substring(0,8)}`, baseX, baseY);
            ctx.fillText(`DST ${(data.nav.distance/1852).toFixed(1)} NM`, baseX, baseY + lineHeight);
            
            const timeToDest = (data.nav.distance / data.speed);
            if (isFinite(timeToDest)) {
                const min = Math.floor(timeToDest / 60);
                const sec = Math.floor(timeToDest % 60);
                ctx.fillText(`ETE ${min}:${sec.toString().padStart(2,'0')}`, baseX, baseY + (lineHeight * 2));
            }
        }
    }
}