import * as THREE from 'three';
import { AIRCRAFT_CONFIGS } from './data/AircraftData.js';
import { Atmosphere } from './physics/Atmosphere.js';
import { GroundPhysics } from './physics/GroundPhysics.js';
import { WaterPhysics } from './physics/WaterPhysics.js';
import { RotaryPhysics } from './physics/RotaryPhysics.js';
import { FixedWingPhysics } from './physics/FixedWingPhysics.js';
import { AstroPhysics } from './physics/AstroPhysics.js';

/**
 * Polymorphic Physics Kernel
 * Routes update calls to the appropriate solver based on vehicle type and environment.
 */
export class Aerodynamics {
    constructor() {
        this.atmosphere = new Atmosphere();
        
        // Solvers
        this.solvers = {
            FIXED_WING: new FixedWingPhysics(this.atmosphere),
            ROTARY: new RotaryPhysics(),
            GROUND: new GroundPhysics(),
            WATER: new WaterPhysics(),
            SUBMARINE: new WaterPhysics(), // Shares logic for now, configured differently
            SPACECRAFT: new AstroPhysics()
        };
        
        this.currentSolver = this.solvers.FIXED_WING;
        this.config = null;
        this.mass = 1000;
        this.inertia = new THREE.Vector3(1,1,1);
        this.category = 'FIXED_WING';
    }

    setConfig(typeId) {
        // ROBUST FALLBACK
        let config = Object.values(AIRCRAFT_CONFIGS).find(c => c.id === typeId);
        if (!config) config = AIRCRAFT_CONFIGS.F22;

        this.config = config.physics;
        this.mass = this.config.mass;
        this.category = this.config.category || 'FIXED_WING';
        this.inertia = new THREE.Vector3(this.config.inertia.x, this.config.inertia.y, this.config.inertia.z);
        
        // Initialize ALL solvers with this mass/inertia so we can switch dynamically
        Object.values(this.solvers).forEach(solver => {
            if (solver.setConfig) {
                solver.setConfig({
                    ...this.config,
                    mass: this.mass,
                    inertia: this.inertia
                });
            }
        });

        // Set initial solver based on category
        this.currentSolver = this.solvers[this.category] || this.solvers.FIXED_WING;
    }

    computeForcesAndMoments(params) {
        const { altitude } = params;

        // --- DYNAMIC DOMAIN SWITCHING ---
        // Spaceplane Logic: If high altitude, switch to Astro physics
        if (altitude > 80000) { // 80km boundary
            this.currentSolver = this.solvers.SPACECRAFT;
        } else {
            if (this.category === 'SPACECRAFT') {
                // Fallback to fixed wing for re-entry aerodynamics
                this.currentSolver = this.solvers.FIXED_WING; 
            } else {
                this.currentSolver = this.solvers[this.category] || this.solvers.FIXED_WING;
            }
        }

        // Execute Solver
        return this.currentSolver.compute(params);
    }
}