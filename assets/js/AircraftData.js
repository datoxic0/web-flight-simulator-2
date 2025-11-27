import { COMMERCIAL_AIRCRAFT } from './aircraft/Commercial.js';
import { MILITARY_AIRCRAFT } from './aircraft/Military.js';
import { ROTARY_AIRCRAFT } from './aircraft/Rotary.js';
import { SPECIAL_AIRCRAFT } from './aircraft/Special.js';
import { GENERAL_AVIATION } from './aircraft/GeneralAviation.js';
import { SPACE_VEHICLES } from './aircraft/Space.js';
import { GROUND_VEHICLES } from './aircraft/Ground.js';
import { WATER_VEHICLES } from './aircraft/Water.js';
import { CUSTOM_AIRCRAFT } from './aircraft/Custom.js';

export const AIRCRAFT_CONFIGS = {
    ...COMMERCIAL_AIRCRAFT,
    ...MILITARY_AIRCRAFT,
    ...ROTARY_AIRCRAFT,
    ...SPECIAL_AIRCRAFT,
    ...GENERAL_AVIATION,
    ...SPACE_VEHICLES,
    ...GROUND_VEHICLES,
    ...WATER_VEHICLES,
    ...CUSTOM_AIRCRAFT
};