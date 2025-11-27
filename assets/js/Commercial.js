export const COMMERCIAL_AIRCRAFT = {
    B737: {
        id: 'b737',
        name: 'BOEING 737 MAX',
        type: 'NARROW BODY',
        uiType: 'AIRLINER',
        stats: { speed: 'MACH 0.79', range: '3,500 NM', agility: 'LOW' },
        physics: {
            mass: 79000.0,
            wingArea: 127.0,
            aspectRatio: 10.0,
            maxThrust: 260000.0, // 2x LEAP-1B
            inertia: { x: 4000000, y: 8000000, z: 9000000 },
            responsiveness: { pitch: 0.5, roll: 0.4, yaw: 0.2 },
            hasAfterburner: false,
            category: 'FIXED_WING'
        }
    },
    A320: {
        id: 'a320',
        name: 'AIRBUS A320 NEO',
        type: 'FLY-BY-WIRE',
        uiType: 'AIRLINER',
        stats: { speed: 'MACH 0.78', range: '3,400 NM', agility: 'FBW' },
        physics: {
            mass: 78000.0,
            wingArea: 122.0,
            aspectRatio: 10.3,
            maxThrust: 240000.0,
            inertia: { x: 3800000, y: 7500000, z: 8500000 },
            responsiveness: { pitch: 0.4, roll: 0.4, yaw: 0.2 }, // FBW damped
            hasAfterburner: false,
            category: 'FIXED_WING'
        }
    },
    B747: {
        id: 'b747',
        name: 'BOEING 747-8',
        type: 'JUMBO JET',
        uiType: 'AIRLINER',
        stats: { speed: 'MACH 0.86', range: '8,000 NM', agility: 'HEAVY' },
        physics: {
            mass: 447700.0,
            wingArea: 554.0,
            aspectRatio: 8.5,
            maxThrust: 1200000.0, 
            inertia: { x: 20000000, y: 40000000, z: 50000000 },
            responsiveness: { pitch: 0.3, roll: 0.2, yaw: 0.1 },
            hasAfterburner: false,
            category: 'FIXED_WING'
        }
    },
    B777: {
        id: 'b777',
        name: 'BOEING 777X',
        type: 'TRIPLE SEVEN',
        uiType: 'AIRLINER',
        stats: { speed: 'MACH 0.84', range: '7,285 NM', agility: 'HEAVY' },
        physics: {
            mass: 351500.0,
            wingArea: 427.8,
            aspectRatio: 9.0,
            maxThrust: 950000.0, // GE9X
            inertia: { x: 15000000, y: 30000000, z: 38000000 },
            responsiveness: { pitch: 0.35, roll: 0.25, yaw: 0.15 },
            hasAfterburner: false,
            category: 'FIXED_WING'
        }
    },
    A380: {
        id: 'a380',
        name: 'AIRBUS A380',
        type: 'SUPERJUMBO',
        uiType: 'AIRLINER',
        stats: { speed: 'MACH 0.85', range: '8,000 NM', agility: 'SLUGGISH' },
        physics: {
            mass: 575000.0,
            wingArea: 845.0,
            aspectRatio: 7.5,
            maxThrust: 1300000.0, 
            inertia: { x: 30000000, y: 60000000, z: 70000000 },
            responsiveness: { pitch: 0.2, roll: 0.15, yaw: 0.1 },
            hasAfterburner: false,
            category: 'FIXED_WING'
        }
    },
    CONCORDE: {
        id: 'concorde',
        name: 'AÉROSPATIALE CONCORDE',
        type: 'SST LEGEND',
        uiType: 'AIRLINER',
        stats: { speed: 'MACH 2.04', range: '3,900 NM', agility: 'FAST' },
        physics: {
            mass: 185000.0,
            wingArea: 358.0,
            aspectRatio: 1.55, 
            maxThrust: 1500000.0, // Increased for raw power
            inertia: { x: 3000000, y: 12000000, z: 14000000 },
            responsiveness: { pitch: 0.7, roll: 0.9, yaw: 0.4 },
            hasAfterburner: true,
            category: 'FIXED_WING',
            supersonic: true,
            maxSpeed: 700, // m/s (approx Mach 2.2)
            ceiling: 60000
        }
    },
    A380_REAL: {
        id: 'a380_real',
        name: 'AIRBUS A380 (REAL)',
        type: 'SUPERJUMBO',
        uiType: 'AIRLINER',
        stats: { speed: 'MACH 0.85', range: '8,000 NM', agility: 'HEAVY' },
        physics: {
            mass: 575000.0,
            wingArea: 845.0,
            aspectRatio: 7.5,
            maxThrust: 1300000.0,
            inertia: { x: 30000000, y: 60000000, z: 70000000 },
            responsiveness: { pitch: 0.2, roll: 0.15, yaw: 0.1 },
            hasAfterburner: false,
            category: 'FIXED_WING'
        }
    }
};


