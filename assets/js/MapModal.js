import { MathUtils } from 'three';

export class MapModal {
    constructor() {
        this.modal = document.getElementById('tactical-modal');
        // Ensure modal is at body level to avoid clipping and z-index context issues
        if (this.modal && this.modal.parentNode !== document.body) {
            document.body.appendChild(this.modal);
        }
        
        // Force high Z-index
        if (this.modal) {
            this.modal.style.zIndex = '20000'; 
        }

        this.modalTitle = document.getElementById('tactical-title');
        this.modalBody = document.getElementById('tactical-body');
        this.modalActions = document.getElementById('tactical-actions');
        this.modalClose = document.getElementById('tactical-close');
        this.dragHandle = document.getElementById('tactical-drag-handle');
        
        this.hasPositioned = false;

        if(this.modalClose) {
            this.modalClose.onclick = (e) => {
                e.stopPropagation(); 
                this.close();
            };
        }

        if (this.dragHandle) {
            this.initDrag();
        }
    }

    initDrag() {
        let isDragging = false;
        let startX, startY, initialLeft, initialTop;

        const onMouseDown = (e) => {
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            
            const rect = this.modal.getBoundingClientRect();
            initialLeft = rect.left;
            initialTop = rect.top;
            
            this.dragHandle.style.cursor = 'grabbing';
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        };

        const onMouseMove = (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            
            this.modal.style.left = `${initialLeft + dx}px`;
            this.modal.style.top = `${initialTop + dy}px`;
            this.modal.style.bottom = 'auto';
            this.modal.style.right = 'auto';
            this.modal.style.transform = 'none'; 
        };

        const onMouseUp = () => {
            isDragging = false;
            this.dragHandle.style.cursor = 'grab';
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };

        this.dragHandle.addEventListener('mousemove', onMouseDown);
    }

    isActive(titleCheck) {
        return this.modal && this.modal.style.display !== 'none' && (!titleCheck || this.modalTitle.textContent === titleCheck);
    }

    open(title, bodyHTML, actions) {
        if (!this.modal) return;
        
        this.modalTitle.textContent = title;
        this.modalBody.innerHTML = bodyHTML;
        this.modalActions.innerHTML = '';
        
        if (actions) {
            actions.forEach(act => {
                const btn = document.createElement('button');
                btn.className = 'tactical-btn';
                if (act.warn) btn.classList.add('warn');
                btn.textContent = act.label;
                
                // Touch and Click handling
                const handleAction = (e) => {
                    e.stopPropagation();
                    e.preventDefault(); // Prevent double firing on touch devices
                    act.callback();
                    if (act.close !== false) this.close();
                };
                
                btn.onclick = handleAction;
                btn.ontouchstart = handleAction;
                
                this.modalActions.appendChild(btn);
            });
        }
        
        // Force visible
        this.modal.style.display = 'block';
        this.modal.style.zIndex = '20000'; // Force top
        
        // Center Logic - Recalculate if off screen
        const rect = this.modal.getBoundingClientRect();
        const needsCenter = !this.hasPositioned || 
                           (rect.bottom > window.innerHeight || rect.right > window.innerWidth);
        
        if (needsCenter) {
            const width = this.modal.offsetWidth || 320;
            const height = this.modal.offsetHeight || 300;
            
            this.modal.style.left = `calc(50% - ${width/2}px)`;
            this.modal.style.top = `calc(50% - ${height/2}px)`;
            this.hasPositioned = true;
        }
    }

    close() {
        if (this.modal) this.modal.style.display = 'none';
    }

    showAirportDetails(apt) {
        const body = `
            <div class="tactical-row"><span class="t-lbl">ICAO IDENT</span> <span class="t-val" style="color:#00ccff; font-weight:bold;">${apt.name.match(/\((.*?)\)/)?.[1] || apt.name.substring(0,4)}</span></div>
            <div class="tactical-row"><span class="t-lbl">NAME</span> <span class="t-val">${apt.name.split('(')[0]}</span></div>
            <div class="tactical-row"><span class="t-lbl">ELEVATION</span> <span class="t-val">${apt.elevation} FT MSL</span></div>
            <div class="tactical-row"><span class="t-lbl">COORDINATES</span> <span class="t-val">${apt.lat.toFixed(4)}, ${apt.lon.toFixed(4)}</span></div>
            <div class="tactical-row"><span class="t-lbl">RUNWAY HDG</span> <span class="t-val">${apt.heading.toString().padStart(3,'0')}° M</span></div>
            <div class="tactical-row"><span class="t-lbl">REGION</span> <span class="t-val">${apt.continent || 'GLOBAL'}</span></div>
        `;

        // Three buttons as requested: Target, Teleport, Close
        const actions = [
            { 
                label: "◎ SET TARGET", 
                callback: () => window.dispatchEvent(new CustomEvent('set-destination-req', { detail: { icao: apt.name } }))
            },
            { 
                label: "⚡ JUMP TO", 
                warn: true,
                callback: () => window.dispatchEvent(new CustomEvent('teleport-req', { detail: { lat: apt.lat, lon: apt.lon, ele: apt.elevation } }))
            },
            {
                label: "✕ CLOSE",
                callback: () => {}, // Close handled by default wrapper
                close: true
            }
        ];

        this.open("AIRPORT INTELLIGENCE", body, actions);
    }

    showPlaneDetails(data) {
        if (!data) return;
        const d = data;
        const hdg = (MathUtils.radToDeg(d.heading) + 360) % 360;
        
        const xte = d.crossTrackError ? Math.round(d.crossTrackError) : 0;
        const xteStr = xte === 0 ? "ON TRACK" : (xte > 0 ? `R ${xte}m` : `L ${Math.abs(xte)}m`);
        const gs = Math.round(d.speed * 1.94); 
        
        const body = `
            <div class="tactical-row"><span class="t-lbl">CALLSIGN</span> <span class="t-val" style="color:#00ff00;">OWNSHIP</span></div>
            <div class="tactical-row"><span class="t-lbl">GROUND SPEED</span> <span class="t-val">${gs} KTS</span></div>
            <div class="tactical-row"><span class="t-lbl">ALTITUDE</span> <span class="t-val">${Math.round(d.altitude * 3.28)} FT</span></div>
            <div class="tactical-row"><span class="t-lbl">HEADING</span> <span class="t-val">${Math.round(hdg).toString().padStart(3,'0')}°</span></div>
            <div class="tactical-row"><span class="t-lbl">X-TRACK ERROR</span> <span class="t-val" style="color:${Math.abs(xte)>500?'#ffcc00':'#00ff00'}">${xteStr}</span></div>
            <div class="tactical-row"><span class="t-lbl">THROTTLE</span> <span class="t-val">${Math.round(d.throttle * 100)}%</span></div>
            <div class="tactical-row"><span class="t-lbl">CONFIG</span> <span class="t-val">${d.gear ? 'GEAR DOWN' : 'CLEAN'}</span></div>
        `;
        
        const actions = [{ label: "✕ CLOSE", warn: true, callback: () => {} }];
        
        if (this.isActive("OWNSHIP INFO")) {
            this.modalBody.innerHTML = body;
        } else {
            this.open("OWNSHIP INFO", body, actions);
        }
    }
}

