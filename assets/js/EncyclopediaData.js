import { INTRO_SECTIONS } from './encyclopedia/Introduction.js';
import { TAXONOMY_SECTIONS } from './encyclopedia/Taxonomy.js';
import { HISTORY_TECH_SECTIONS } from './encyclopedia/HistoryAndTech.js';
import { DYNAMICS_SECTIONS } from './encyclopedia/FlightDynamics.js';
import { AVIONICS_SECTIONS } from './encyclopedia/Avionics.js';
import { COMPENDIUM_SECTIONS } from './encyclopedia/Compendium.js';
import { FLIGHT_OPS_SECTIONS } from './encyclopedia/FlightOps.js';

export const ENCYCLOPEDIA_DATA = {
    title: "AEROSPACE HORIZONS",
    subtitle: "Advanced Analysis of Aviation Technology Evolution",
    sections: [
        ...INTRO_SECTIONS,
        ...FLIGHT_OPS_SECTIONS,
        ...TAXONOMY_SECTIONS,
        ...HISTORY_TECH_SECTIONS,
        ...DYNAMICS_SECTIONS,
        ...AVIONICS_SECTIONS,
        ...COMPENDIUM_SECTIONS
    ]
};