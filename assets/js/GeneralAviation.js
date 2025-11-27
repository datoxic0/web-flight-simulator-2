export const GENERAL_AVIATION = {
    TRAINER: {
        id: 'trainer',
        name: 'CESSNA 172',
        type: 'SKYHAWK',
        uiType: 'GA',
        stats: { speed: '124 KTS', range: '640 NM', agility: 'STABLE' },
        physics: {
            mass: 1111.0,
            wingArea: 16.2,
            aspectRatio: 7.3,
            maxThrust: 5000.0,
            inertia: { x: 1500, y: 2500, z: 4000 },
            responsiveness: { pitch: 2.5, roll: 2.0, yaw: 1.5 },
            hasAfterburner: false,
            category: 'FIXED_WING'
        }
    },
    MUSTANG: {
        id: 'mustang',
        name: 'P-51 MUSTANG',
        type: 'WARBIRD',
        uiType: 'GA',
        stats: { speed: '440 KTS', range: '1,650 NM', agility: 'HIGH' },
        physics: {
            mass: 3465.0,
            wingArea: 21.8,
            aspectRatio: 5.8,
            maxThrust: 22000.0,
            inertia: { x: 3500, y: 4500, z: 5500 },
            responsiveness: { pitch: 2.0, roll: 1.8, yaw: 1.4 },
            hasAfterburner: false,
            category: 'FIXED_WING'
        }
    },
    GULFSTREAM: {
        id: 'gulfstream',
        name: 'GULFSTREAM G650',
        type: 'BIZJET',
        uiType: 'GA',
        stats: { speed: 'MACH 0.925', range: '7,000 NM', agility: 'LUXURY' },
        physics: {
            mass: 45000.0,
            wingArea: 119.0,
            aspectRatio: 7.0,
            maxThrust: 140000.0,
            inertia: { x: 90000, y: 180000, z: 210000 },
            responsiveness: { pitch: 0.9, roll: 0.8, yaw: 0.4 },
            hasAfterburner: false,
            category: 'FIXED_WING'
        }
    }
};

