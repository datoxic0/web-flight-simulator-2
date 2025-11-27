export class NavDiagnostics {
    constructor() {
        // Cache DOM elements - SAFE LOOKUP
        const get = (id) => document.getElementById(id);
        
        this.elLat = get('nav-lat');
        this.elLon = get('nav-lon');
        this.elLoc = get('nav-loc');
        
        this.elTime = get('nav-time');
        this.elTz = get('nav-tz');

        this.elDep = get('nav-dep');
        this.elDest = get('nav-dest');
        this.elDistDep = get('nav-dist-dep');
        this.elDistDest = get('nav-dist-dest');
        this.elProgressBar = get('nav-progress-bar');
        this.elETE = get('nav-ete');
        
        this.elWxCond = get('wx-cond');
        this.elWxTemp = get('wx-temp');
        this.elWxWind = get('wx-wind');

        this.lastWeatherCheck = 0;
        this.weatherInterval = 60000 * 5; // 5 minutes
        
        this.departure = null;
        this.destination = null;
    }

    setRoute(departure, destination) {
        this.departure = departure;
        this.destination = destination;
        
        if (this.elDep) this.elDep.textContent = departure ? departure.name.substring(0, 15) : '---';
        if (this.elDest) this.elDest.textContent = destination ? destination.name.substring(0, 15) : '---';
    }

    update(data) {
        if (!data || !data.location) return;

        // 1. Update Position
        const lat = data.location.lat;
        const lon = data.location.lon;
        
        if(this.elLat) this.elLat.textContent = lat.toFixed(4); // Higher precision
        if(this.elLon) this.elLon.textContent = lon.toFixed(4);
        
        this.updateLocationName(lat, lon);
        this.updateTime(lat, lon);

        // RNP / ANP Simulation (Strict Accuracy metrics)
        // RNP 0.3 is common for approaches. ANP (Actual) should be low.
        // We simulate ANP based on signal quality (always good in sim)
        if (!this.elRnp) {
             // Inject RNP display if missing
             const container = document.getElementById('glass-diagnostics');
             if (container) {
                 const row = document.createElement('div');
                 row.className = 'glass-row';
                 row.innerHTML = `
                    <div class="glass-item"><span class="lbl">RNP</span> <span class="val highlight">0.30</span></div>
                    <div class="glass-item right"><span class="lbl">ANP</span> <span class="val">0.02</span></div>
                 `;
                 // Insert before bottom row
                 const bottom = container.querySelector('.bottom-row');
                 if(bottom) container.insertBefore(row, bottom);
                 this.elRnp = true; // flag
             }
        }

        // 2. Distances & Progress
        if (this.departure && this.destination) {
            const distFromDep = this.calculateDistance(lat, lon, this.departure.lat, this.departure.lon);
            const distToDest = this.calculateDistance(lat, lon, this.destination.lat, this.destination.lon);
            const totalDist = this.calculateDistance(this.departure.lat, this.departure.lon, this.destination.lat, this.destination.lon);

            if(this.elDistDep) this.elDistDep.textContent = Math.round(distFromDep) + ' NM';
            if(this.elDistDest) this.elDistDest.textContent = Math.round(distToDest) + ' NM';

            // Progress bar
            let progress = 0;
            if (totalDist > 0) {
                progress = Math.min(100, Math.max(0, (1 - (distToDest / totalDist)) * 100));
            }
            if(this.elProgressBar) this.elProgressBar.style.width = `${progress}%`;

            // ETE
            const speedKnots = data.speed * 1.94384;
            if (speedKnots > 30) {
                const hours = distToDest / speedKnots;
                const h = Math.floor(hours);
                const m = Math.floor((hours - h) * 60);
                if(this.elETE) this.elETE.textContent = `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}`;
            } else {
                if(this.elETE) this.elETE.textContent = "--:--";
            }
        }

        // 3. Live Weather
        const now = Date.now();
        if (now - this.lastWeatherCheck > this.weatherInterval) {
            this.fetchWeather(lat, lon);
            this.lastWeatherCheck = now;
        }
    }

    calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 3440; // NM
        const φ1 = lat1 * Math.PI/180;
        const φ2 = lat2 * Math.PI/180;
        const Δφ = (lat2-lat1) * Math.PI/180;
        const Δλ = (lon2-lon1) * Math.PI/180;

        const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                  Math.cos(φ1) * Math.cos(φ2) *
                  Math.sin(Δλ/2) * Math.sin(Δλ/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

        return R * c;
    }

    updateTime(lat, lon) {
        if (!this.elTime) return;

        // Determine Timezone Offset based on Longitude + Rough Region Rules
        let offset = Math.round(lon / 15);
        let tzName = "UTC";

        // Simple Region Database
        if (lat > 24 && lat < 50 && lon > -125 && lon < -65) {
            // USA
            if (lon < -114) { offset = -8; tzName = "PST"; }
            else if (lon < -102) { offset = -7; tzName = "MST"; }
            else if (lon < -86) { offset = -6; tzName = "CST"; }
            else { offset = -5; tzName = "EST"; }
        } else if (lat > 35 && lat < 70 && lon > -10 && lon < 40) {
            // Europe
            if (lon < 0) { offset = 0; tzName = "GMT"; }
            else if (lon < 15) { offset = 1; tzName = "CET"; }
            else { offset = 2; tzName = "EET"; }
        } else if (lat > -40 && lat < 10 && lon > 10 && lon < 50) {
            // Africa (Rough)
            if (lon < 30) { offset = 2; tzName = "CAT"; }
            else { offset = 3; tzName = "EAT"; }
        } else if (lat > 10 && lat < 55 && lon > 60 && lon < 140) {
            // Asia (Very Rough)
            if (lon < 100) { offset = 5.5; tzName = "IST"; } // India approx
            else if (lon < 120) { offset = 8; tzName = "CST"; } // China
            else { offset = 9; tzName = "JST"; } // Japan
        } else if (lat < -10 && lon > 110) {
            // Oceania
             offset = 10; tzName = "AEST";
        }

        // Apply Offset to current UTC time
        const now = new Date();
        const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
        const localTime = new Date(utc + (3600000 * offset));
        
        const h = localTime.getHours().toString().padStart(2, '0');
        const m = localTime.getMinutes().toString().padStart(2, '0');
        
        this.elTime.textContent = `${h}:${m}`;
        if (this.elTz) {
            // Format offset string
            const sign = offset >= 0 ? '+' : '';
            const displayOffset = (tzName === "UTC" || tzName.includes("T")) ? tzName : `${tzName} (UTC${sign}${offset})`;
            this.elTz.textContent = displayOffset;
        }
    }

    async fetchWeather(lat, lon) {
        try {
            if(this.elWxCond) this.elWxCond.textContent = "SCAN..";
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current_weather=true`;
            
            const response = await fetch(url);
            if (!response.ok) throw new Error('Weather API Error');
            
            const data = await response.json();
            const w = data.current_weather;
            
            const condition = this.getWeatherString(w.weathercode);
            
            if(this.elWxTemp) this.elWxTemp.textContent = `${w.temperature}°C`;
            if(this.elWxWind) this.elWxWind.textContent = `${w.windspeed} km/h ${this.getCardinal(w.winddirection)}`;
            if(this.elWxCond) this.elWxCond.textContent = condition;
            
        } catch (e) {
            console.warn("Weather fetch failed", e);
            if(this.elWxCond) this.elWxCond.textContent = "N/A";
        }
    }

    getCardinal(deg) {
        const val = Math.floor((deg / 22.5) + 0.5);
        const arr = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
        return arr[val % 16];
    }

    getWeatherString(code) {
        // Simplified WMO codes
        if (code === 0) return "CLEAR SKY";
        if (code === 1 || code === 2 || code === 3) return "PARTLY CLOUDY";
        if (code === 45 || code === 48) return "FOG";
        if (code >= 51 && code <= 55) return "DRIZZLE";
        if (code >= 61 && code <= 65) return "RAIN";
        if (code >= 71 && code <= 77) return "SNOW";
        if (code >= 80 && code <= 82) return "RAIN SHOWERS";
        if (code >= 95) return "THUNDERSTORM";
        return "UNKNOWN";
    }
    
    updateLocationName(lat, lon) {
        let loc = "OCEAN";
        // Rough approximations
        if (lat > 20 && lat < 50 && lon > -130 && lon < -60) loc = "N.AMERICA";
        else if (lat > 35 && lat < 70 && lon > -10 && lon < 40) loc = "EUROPE";
        else if (lat > 10 && lat < 45 && lon > 60 && lon < 140) loc = "ASIA";
        else if (lat > -35 && lat < 10 && lon > 10 && lon < 50) loc = "AFRICA";
        else if (lat < -10 && lon > 110) loc = "OCEANIA";
        else if (lat < 12 && lat > -55 && lon > -85 && lon < -35) loc = "S.AMERICA";
        else if (Math.abs(lat) > 60) loc = "POLAR";
        
        if(this.elLoc) this.elLoc.textContent = loc;
    }
}