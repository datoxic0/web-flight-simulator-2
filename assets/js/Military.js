export const MILITARY_AIRCRAFT = {
    F16: {
        id: 'f16',
        name: 'F-16 VIPER',
        type: 'MULTIROLE',
        uiType: 'FIGHTER',
        stats: { speed: 'MACH 2.0', range: '2,280 NM', agility: '9G' },
        physics: {
            mass: 12000.0,
            wingArea: 27.87,
            aspectRatio: 3.0,
            maxThrust: 130000.0,
            inertia: { x: 15000, y: 60000, z: 70000 },
            responsiveness: { pitch: 3.0, roll: 3.5, yaw: 1.5 }, 
            hasAfterburner: true,
            category: 'FIXED_WING',
            supersonic: true,
            maxSpeed: 750
        }
    },
    F14: {
        id: 'f14',
        name: 'F-14 TOMCAT',
        type: 'FLEET DEFENDER',
        uiType: 'FIGHTER',
        stats: { speed: 'MACH 2.3', range: '1,600 NM', agility: 'SWEEP' },
        physics: {
            mass: 27000.0,
            wingArea: 54.5, // Variable
            aspectRatio: 2.5,
            maxThrust: 240000.0,
            inertia: { x: 35000, y: 180000, z: 200000 },
            responsiveness: { pitch: 2.2, roll: 2.5, yaw: 1.2 },
            hasAfterburner: true,
            category: 'FIXED_WING',
            supersonic: true,
            maxSpeed: 800
        }
    },
    F22: {
        id: 'f22',
        name: 'F-22 RAPTOR',
        type: 'AIR DOMINANCE',
        uiType: 'FIGHTER',
        stats: { speed: 'MACH 2.25', range: '1,600 NM', agility: 'VECTOR' },
        physics: {
            mass: 19700.0,
            wingArea: 78.0,
            aspectRatio: 2.36,
            maxThrust: 320000.0,
            inertia: { x: 30000, y: 150000, z: 170000 },
            responsiveness: { pitch: 2.5, roll: 3.0, yaw: 2.0 },
            hasAfterburner: true,
            category: 'FIXED_WING',
            supersonic: true,
            maxSpeed: 850
        }
    },
    SU27: {
        id: 'su27',
        name: 'SUKHOI SU-27',
        type: 'FLANKER',
        uiType: 'FIGHTER',
        stats: { speed: 'MACH 2.35', range: '1,900 NM', agility: 'COBRA' },
        physics: {
            mass: 23000.0,
            wingArea: 62.0,
            aspectRatio: 3.5,
            maxThrust: 270000.0,
            inertia: { x: 32000, y: 160000, z: 180000 },
            responsiveness: { pitch: 2.8, roll: 2.6, yaw: 1.8 },
            hasAfterburner: true,
            category: 'FIXED_WING',
            supersonic: true,
            maxSpeed: 800
        }
    },
    A10: {
        id: 'a10',
        name: 'A-10 WARTHOG',
        type: 'CLOSE AIR SUPPORT',
        uiType: 'FIGHTER',
        stats: { speed: '300 KTS', range: '800 NM', agility: 'LOITER' },
        physics: {
            mass: 13000.0, 
            wingArea: 47.0,
            aspectRatio: 6.5,
            maxThrust: 82000.0,
            inertia: { x: 50000, y: 80000, z: 100000 },
            responsiveness: { pitch: 1.2, roll: 1.0, yaw: 1.2 },
            hasAfterburner: false,
            category: 'FIXED_WING'
        }
    },
    B2: {
        id: 'b2',
        name: 'B-2 SPIRIT',
        type: 'STEALTH BOMBER',
        uiType: 'FIGHTER', // Uses Fighter HUD for tech
        stats: { speed: 'MACH 0.95', range: '6,000 NM', agility: 'FLYING WING' },
        physics: {
            mass: 150000.0,
            wingArea: 478.0,
            aspectRatio: 5.0, // Flying wing
            maxThrust: 300000.0, 
            inertia: { x: 900000, y: 1200000, z: 2000000 },
            responsiveness: { pitch: 0.8, roll: 0.6, yaw: 0.3 }, // Differential drag for yaw
            hasAfterburner: false,
            category: 'FIXED_WING'
        }
    }
};


