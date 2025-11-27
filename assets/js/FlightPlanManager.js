export class FlightPlanManager {
    constructor(mapCore) {
        this.mapCore = mapCore;
        this.containerId = 'fpl-list';
    }

    populate(departure, destination, data) {
        const list = document.getElementById(this.containerId);
        if (!list) return;
        list.innerHTML = '';
        
        // Header
        const header = document.createElement('div');
        header.className = 'fpl-header-row';
        header.innerHTML = `<span>WAYPOINT</span><span>DIST (NM)</span><span>ETE</span>`;
        list.appendChild(header);
        
        const depName = departure ? departure.name.match(/\((.*?)\)/)?.[1] || "DEP" : "DEP";
        const destName = destination ? destination.name.match(/\((.*?)\)/)?.[1] || "DEST" : "DEST";
        const destFull = destination ? destination.name.split('(')[0] : "Arrival";
        const depFull = departure ? departure.name.split('(')[0] : "Departure";
        
        // Build List
        // 1. Departure
        this._createFplRow(list, depName, depFull, 'DEP', departure);
        
        // 2. Dynamic Enroute Points
        if (data && data.nav && data.nav.distance > 50000) {
             // T/C
             this._createFplRow(list, "T/C", "TOP OF CLIMB", "NAV", null);
             // T/D
             this._createFplRow(list, "T/D", "TOP OF DESCENT", "NAV", null);
        }
        
        // 3. Arrival
        this._createFplRow(list, destName, destFull, 'ARR', destination);
        
        // Force update once
        if (data) this.updateLive(data);
    }

    updateLive(data) {
        const rows = document.querySelectorAll('.fpl-row');
        if (rows.length === 0) return;
        
        // Current Position
        const lat = data.location.lat;
        const lon = data.location.lon;
        const speedKts = data.speed * 1.94;
        
        rows.forEach(row => {
            const tLat = parseFloat(row.dataset.lat);
            const tLon = parseFloat(row.dataset.lon);
            
            if (!isNaN(tLat) && !isNaN(tLon)) {
                // Calculate Distance (NM)
                const R = 6371e3; 
                const φ1 = lat * Math.PI/180, φ2 = tLat * Math.PI/180;
                const Δφ = (tLat-lat) * Math.PI/180, Δλ = (tLon-lon) * Math.PI/180;
                const a = Math.sin(Δφ/2)**2 + Math.cos(φ1)*Math.cos(φ2)*Math.sin(Δλ/2)**2;
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
                const distNM = (R * c) / 1852;
                
                // Calculate ETE
                let eteStr = "--:--";
                if (speedKts > 30) {
                    const hrs = distNM / speedKts;
                    const mins = hrs * 60;
                    const h = Math.floor(mins / 60);
                    const m = Math.floor(mins % 60);
                    eteStr = `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}`;
                }
                
                // Update DOM
                const distEl = row.querySelector('.fpl-data:nth-child(2)');
                const eteEl = row.querySelector('.fpl-data:nth-child(3)');
                
                if (distEl) distEl.textContent = Math.round(distNM);
                if (eteEl) eteEl.textContent = eteStr;
                
                // Active leg logic
                if (distNM < 5) row.classList.add('active');
                else row.classList.remove('active');
            }
        });
    }

    _createFplRow(container, id, name, type, coordsObj) {
        const row = document.createElement('div');
        row.className = 'fpl-row';
        
        if (coordsObj) {
            row.dataset.lat = coordsObj.lat;
            row.dataset.lon = coordsObj.lon;
            row.onclick = () => {
                if (this.mapCore) this.mapCore.recenter(coordsObj.lat, coordsObj.lon);
                // Visual click feedback
                const btn = document.getElementById('map-btn-ctr');
                if (btn) btn.classList.remove('active');
            };
        }
        
        const safeName = name.length > 15 ? name.substring(0,15) + '..' : name;
        
        row.innerHTML = `
            <div class="fpl-wpt">
                <span class="wpt-id">${id}</span>
                <span class="wpt-name">${safeName}</span>
            </div>
            <div class="fpl-data">--</div>
            <div class="fpl-data ete">--:--</div>
        `;
        container.appendChild(row);
    }
}