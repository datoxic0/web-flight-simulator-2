export const WATER_VEHICLES = {
    SPEEDBOAT: {
        id: 'speedboat',
        name: 'HYPERFOIL 40',
        type: 'RACING BOAT',
        uiType: 'BOAT',
        stats: { speed: '80 KTS', range: 'COASTAL', agility: 'SHARP' },
        physics: {
            mass: 4000.0,
            wingArea: 0.0,
            aspectRatio: 0.0,
            maxThrust: 25000.0,
            inertia: { x: 3000, y: 8000, z: 5000 },
            responsiveness: { pitch: 0.5, roll: 0.5, yaw: 1.5 }, // Pitch/Roll due to waves
            hasAfterburner: false,
            category: 'WATER'
        }
    },
    SUBMARINE: {
        id: 'submarine',
        name: 'TRIDENT D5',
        type: 'SUBMERSIBLE',
        uiType: 'SUB',
        stats: { speed: '35 KTS', range: 'GLOBAL', agility: 'SLOW' },
        physics: {
            mass: 18000000.0, // Heavy
            wingArea: 0.0,
            aspectRatio: 0.0,
            maxThrust: 4000000.0, 
            inertia: { x: 50000000, y: 50000000, z: 50000000 },
            responsiveness: { pitch: 0.2, roll: 0.1, yaw: 0.2 },
            hasAfterburner: false,
            category: 'SUBMARINE'
        }
    }
};

