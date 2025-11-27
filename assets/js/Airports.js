import { AFRICA } from './airports/Africa.js';
import { ASIA } from './airports/Asia.js';
import { EUROPE } from './airports/Europe.js';
import { NORTH_AMERICA } from './airports/NorthAmerica.js';
import { OCEANIA } from './airports/Oceania.js';
import { SOUTH_AMERICA } from './airports/SouthAmerica.js';
import { US_SMALL } from './airports/USSmall.js';

// Consolidated Airport Database
// Defensive loading to prevent total failure if one region is missing/malformed
const regions = [
    { name: 'AFRICA', data: AFRICA },
    { name: 'ASIA', data: ASIA },
    { name: 'EUROPE', data: EUROPE },
    { name: 'NORTH_AMERICA', data: NORTH_AMERICA },
    { name: 'OCEANIA', data: OCEANIA },
    { name: 'SOUTH_AMERICA', data: SOUTH_AMERICA },
    { name: 'US_SMALL', data: US_SMALL }
];

let aggregated = [];

regions.forEach(r => {
    if (Array.isArray(r.data)) {
        aggregated = aggregated.concat(r.data);
    } else {
        console.warn(`[Airports] Warning: Region ${r.name} failed to load or is empty.`);
    }
});

// Emergency Fallback to ensure the app never runs with 0 airports
if (aggregated.length === 0) {
    console.error("[Airports] CRITICAL FAILURE: All regional data missing. Loading emergency backup.");
    aggregated = [
        { name: "Backup Int (EGLL)", lat: 51.47, lon: -0.4543, elevation: 83, heading: 270, continent: "EU" },
        { name: "System Default (KJFK)", lat: 40.6413, lon: -73.7781, elevation: 13, heading: 310, continent: "NA" },
        { name: "Dubai Int (OMDB)", lat: 25.2532, lon: 55.3657, elevation: 62, heading: 300, continent: "AS" }
    ];
}

export const AIRPORTS = aggregated;
console.log(`[System] Airport Database Initialized: ${AIRPORTS.length} airports loaded.`);

