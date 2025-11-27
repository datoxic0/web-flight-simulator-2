export const ROTARY_AIRCRAFT = {
    APACHE: {
        id: 'apache',
        name: 'AH-64 APACHE',
        type: 'ATTACK HELO',
        uiType: 'ROTARY',
        stats: { speed: '150 KTS', range: '260 NM', agility: 'HOVER' },
        physics: {
            mass: 8000.0,
            wingArea: 50.0,
            aspectRatio: 10.0,
            maxThrust: 160000.0,
            inertia: { x: 14000, y: 24000, z: 19000 },
            responsiveness: { pitch: 2.1, roll: 2.1, yaw: 3.0 },
            hasAfterburner: false,
            category: 'ROTARY'
        }
    },
    ROOIVALK: {
        id: 'rooivalk',
        name: 'DENEL ROOIVALK',
        type: 'ATTACK HELO',
        uiType: 'ROTARY',
        stats: { speed: '160 KTS', range: '400 NM', agility: 'HOVER' },
        physics: {
            mass: 8750.0,
            wingArea: 60.0, 
            aspectRatio: 10.0,
            maxThrust: 180000.0, 
            inertia: { x: 15000, y: 25000, z: 20000 },
            responsiveness: { pitch: 2.0, roll: 2.0, yaw: 3.0 },
            hasAfterburner: false,
            category: 'ROTARY'
        }
    },
    OSPREY: {
        id: 'osprey',
        name: 'V-22 OSPREY',
        type: 'TILT-ROTOR',
        uiType: 'ROTARY',
        stats: { speed: '270 KTS', range: '879 NM', agility: 'VTOL' },
        physics: {
            mass: 15000.0,
            wingArea: 40.0,
            aspectRatio: 5.0,
            maxThrust: 300000.0,
            inertia: { x: 40000, y: 60000, z: 50000 },
            responsiveness: { pitch: 1.5, roll: 1.2, yaw: 1.0 },
            hasAfterburner: false,
            category: 'ROTARY' 
        }
    }
};

