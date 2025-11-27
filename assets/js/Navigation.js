// Handles Airport Data and Selection Menu
import { AIRPORTS } from './data/Airports.js';

export class Navigation {
    constructor() {
        const safeAirports = (AIRPORTS && AIRPORTS.length > 0) ? AIRPORTS : [
            {name: "Default Airfield", lat:0, lon:0, elevation:0, heading:0, continent:"Backup"}
        ];

        this.departure = safeAirports.find(a => a.name.includes("Dubai")) || safeAirports[0];
        // Default destination different from departure
        this.destination = safeAirports.find(a => a.name.includes("Doha")) || safeAirports[1] || safeAirports[0];
    }

    initMenu(onDepChange, onDestChange) {
        this.setupSelect('airport-select', this.departure, (val) => {
            this.departure = val;
            if (onDepChange) onDepChange(val);
        });

        this.setupSelect('destination-select', this.destination, (val) => {
            this.destination = val;
            if (onDestChange) onDestChange(val);
        });
    }

    setupSelect(elementId, defaultVal, callback) {
        const select = document.getElementById(elementId);
        if (!select) return;

        select.innerHTML = '';

        const continents = {};
        AIRPORTS.forEach((apt, index) => {
            const cont = apt.continent || "Other";
            if (!continents[cont]) continents[cont] = [];
            continents[cont].push({ ...apt, originalIndex: index });
        });

        Object.keys(continents).sort().forEach(contName => {
            const group = document.createElement('optgroup');
            group.label = contName.toUpperCase();
            
            continents[contName].sort((a, b) => a.name.localeCompare(b.name));
            
            continents[contName].forEach(apt => {
                const opt = document.createElement('option');
                opt.value = apt.originalIndex;
                opt.textContent = apt.name;
                if (AIRPORTS[apt.originalIndex].name === defaultVal.name) opt.selected = true;
                group.appendChild(opt);
            });
            
            select.appendChild(group);
        });

        select.addEventListener('change', (e) => {
            const idx = parseInt(e.target.value);
            callback(AIRPORTS[idx]);
        });
    }

    getDeparture() { return this.departure; }
    getDestination() { return this.destination; }

    update(plane, world) {
        if (!this.destination || !plane || !world) return;

        const currentLatLon = world.worldPositionToLatLon(plane.mesh.position.x, plane.mesh.position.z);
        
        const bearingRad = Navigation.calculateBearing(
            currentLatLon.lat, currentLatLon.lon, 
            this.destination.lat, this.destination.lon
        );
        const bearingDeg = (bearingRad * 180 / Math.PI + 360) % 360;

        // Distance Calculation
        const dist = Navigation.calculateDistance(
            currentLatLon.lat, currentLatLon.lon,
            this.destination.lat, this.destination.lon
        );

        // Total Distance (From Departure)
        let totalDist = 100000; 
        if (this.departure) {
            totalDist = Navigation.calculateDistance(
                this.departure.lat, this.departure.lon,
                this.destination.lat, this.destination.lon
            );
        }

        // Update Autopilot if available
        if (plane.autopilot && plane.autopilot.setNavigationData) {
            plane.autopilot.setNavigationData(
                dist, 
                totalDist, 
                bearingDeg, 
                this.destination.elevation,
                this.destination.heading,
                this.destination.name,
                this.departure ? this.departure.name : "Unknown",
                this.departure ? this.departure.lat : 0,
                this.departure ? this.departure.lon : 0,
                this.destination.lat,
                this.destination.lon
            );
        } else if (plane.autopilot) {
            plane.autopilot.navBearing = bearingRad;
        }
    }

    static calculateBearing(lat1, lon1, lat2, lon2) {
        const φ1 = lat1 * Math.PI/180;
        const φ2 = lat2 * Math.PI/180;
        const Δλ = (lon2 - lon1) * Math.PI/180;
        const y = Math.sin(Δλ) * Math.cos(φ2);
        const x = Math.cos(φ1)*Math.sin(φ2) - Math.sin(φ1)*Math.cos(φ2)*Math.cos(Δλ);
        return Math.atan2(y, x); // Radians -PI to PI
    }

    static calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371e3; // meters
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
}