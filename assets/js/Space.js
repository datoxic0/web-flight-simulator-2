export const SPACE_VEHICLES = {
    X15: {
        id: 'x15',
        name: 'X-15 HYPERSONIC',
        type: 'ROCKET PLANE',
        uiType: 'FIGHTER',
        stats: { speed: 'MACH 6.7', range: 'SUB-ORBITAL', agility: 'RCS' },
        physics: {
            mass: 15420.0,
            wingArea: 18.6,
            aspectRatio: 2.5,
            maxThrust: 600000.0, 
            inertia: { x: 50000, y: 200000, z: 250000 }, // Increased stability
            responsiveness: { pitch: 0.5, roll: 0.8, yaw: 0.3 }, // Reduced sensitivity
            hasAfterburner: true, 
            category: 'SPACECRAFT',
            maxSpeed: 2500
        }
    },
    SAUCER: {
        id: 'saucer',
        name: 'X-TR3B ASTRA',
        type: 'ANTIGRAVITY',
        uiType: 'FIGHTER',
        stats: { speed: 'CLASSIFIED', range: 'UNLIMITED', agility: 'INERTIALESS' },
        physics: {
            mass: 12000.0, 
            wingArea: 150.0, 
            aspectRatio: 1.0,
            maxThrust: 1500000.0,
            inertia: { x: 60000, y: 80000, z: 60000 }, // Stabilized
            responsiveness: { pitch: 1.5, roll: 1.5, yaw: 1.5 }, 
            hasAfterburner: false,
            category: 'SPACECRAFT'
        }
    },
    ROCKET: {
        id: 'rocket',
        name: 'ATLAS V ROCKET',
        type: 'LAUNCH VEHICLE',
        uiType: 'SPACECRAFT',
        stats: { speed: 'MACH 25', range: 'ORBITAL', agility: 'THRUST VEC' },
        physics: {
            mass: 30000.0,
            wingArea: 10.0, // Body lift only
            aspectRatio: 10.0,
            maxThrust: 8000000.0, // Massive thrust
            inertia: { x: 100000, y: 500000, z: 500000 },
            responsiveness: { pitch: 0.5, roll: 0.5, yaw: 0.5 },
            hasAfterburner: true,
            category: 'SPACECRAFT',
            maxSpeed: 8000
        }
    },
    INTERGALACTIC: {
        id: 'intergalactic',
        name: 'INTERGALACTIC CRUISER',
        type: 'WARP SHIP',
        uiType: 'SPACECRAFT',
        stats: { speed: 'FTL', range: 'GALACTIC', agility: 'INERTIALESS' },
        physics: {
            mass: 50000.0,
            wingArea: 200.0,
            aspectRatio: 1.0,
            maxThrust: 5000000.0,
            inertia: { x: 100000, y: 200000, z: 100000 },
            responsiveness: { pitch: 1.5, roll: 1.5, yaw: 1.5 },
            hasAfterburner: true,
            category: 'SPACECRAFT',
            maxSpeed: 15000
        }
    },
    SCOUT: {
        id: 'scout',
        name: 'ALIEN SCOUT',
        type: 'UAP PROBE',
        uiType: 'SPACECRAFT',
        stats: { speed: 'MACH 10', range: 'UNKNOWN', agility: 'HIGH' },
        physics: {
            mass: 2000.0,
            wingArea: 20.0,
            aspectRatio: 1.0,
            maxThrust: 200000.0,
            inertia: { x: 1000, y: 2000, z: 1000 },
            responsiveness: { pitch: 4.0, roll: 4.0, yaw: 4.0 },
            hasAfterburner: false,
            category: 'SPACECRAFT',
            maxSpeed: 5000
        }
    }
};


