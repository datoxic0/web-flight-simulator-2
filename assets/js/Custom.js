// UPDATED CUSTOM LIST WITH RECENT UPLOADS
export const CUSTOM_AIRCRAFT = {
    XWING: {
        id: 'xwing',
        name: 'X-WING FIGHTER',
        type: 'SPACE SUPERIORITY',
        uiType: 'FIGHTER',
        stats: { speed: 'MACH 10', range: 'HYPERDRIVE', agility: 'FORCE' },
        physics: {
            mass: 15000.0, 
            wingArea: 40.0,
            aspectRatio: 3.0,
            maxThrust: 600000.0,
            // Significantly increased inertia to stop vibration
            inertia: { x: 100000, y: 150000, z: 150000 }, 
            responsiveness: { pitch: 0.8, roll: 1.0, yaw: 0.6 }, // Reduced responsiveness
            hasAfterburner: true,
            category: 'SPACECRAFT'
        }
    },
    ESSEX: {
        id: 'essex',
        name: 'USS ESSEX CARRIER',
        type: 'NAVAL VESSEL',
        uiType: 'BOAT',
        stats: { speed: '33 KTS', range: 'GLOBAL', agility: 'HEAVY' },
        physics: {
            mass: 40000000.0,
            wingArea: 0.0,
            aspectRatio: 0.0,
            maxThrust: 80000000.0,
            inertia: { x: 1e9, y: 2e9, z: 1e9 },
            responsiveness: { pitch: 0.01, roll: 0.01, yaw: 0.05 },
            hasAfterburner: false,
            category: 'WATER'
        }
    },
    MOTHERSHIP: {
        id: 'mothership',
        name: 'ALIEN MOTHERSHIP',
        type: 'CAPITAL SHIP',
        uiType: 'SPACECRAFT',
        stats: { speed: 'WARP', range: 'GALACTIC', agility: 'LOW' },
        physics: {
            mass: 5000000.0,
            wingArea: 10000.0,
            aspectRatio: 1.0,
            maxThrust: 200000000.0,
            inertia: { x: 2e9, y: 4e9, z: 4e9 }, // More inertia
            responsiveness: { pitch: 0.02, roll: 0.02, yaw: 0.02 }, 
            hasAfterburner: true,
            category: 'SPACECRAFT'
        }
    },
    // Explicitly naming these to verify they appear in the UI
    SCOUT_A: { 
        id: 'custom_4', 
        name: 'ALIEN SCOUT (VAR A)', 
        type: 'UAP FIGHTER', 
        uiType: 'FIGHTER', 
        stats: {speed:'MACH 5', range:'Unknown', agility:'EXTREME'}, 
        physics: {
            mass: 6000, 
            wingArea:22, 
            aspectRatio:1, 
            maxThrust:180000, 
            inertia:{x:30000,y:30000,z:30000}, // Stabilized
            responsiveness:{pitch:1.0,roll:1.0,yaw:1.0}, 
            category:'SPACECRAFT'
        } 
    },
    ROCKET_HEAVY: { 
        id: 'custom_5', 
        name: 'HEAVY LIFT ROCKET', 
        type: 'ORBITAL LAUNCHER', 
        uiType: 'SPACECRAFT', 
        stats: {speed:'MACH 25', range:'ORBIT', agility:'LOW'}, 
        physics: {mass: 50000, wingArea:10, aspectRatio:8, maxThrust:9000000, inertia:{x:50000,y:200000,z:200000}, responsiveness:{pitch:0.5,roll:0.5,yaw:0.5}, category:'SPACECRAFT'} 
    },
    A380_VAR: { 
        id: 'custom_6', 
        name: 'A380 (VARIANT 2)', 
        type: 'SUPERJUMBO', 
        uiType: 'AIRLINER', 
        stats: {speed:'MACH 0.85', range:'8000 NM', agility:'HEAVY'}, 
        // Boosted Thrust and Responsiveness to ensure takeoff capability
        physics: {mass: 575000, wingArea:845, aspectRatio:7.5, maxThrust:2200000, inertia:{x:3e7,y:6e7,z:7e7}, responsiveness:{pitch:0.6,roll:0.4,yaw:0.3}, category:'FIXED_WING'} 
    },
    INTERGALACTIC_B: { 
        id: 'custom_7', 
        name: 'INTERGALACTIC B', 
        type: 'DEEP SPACE', 
        uiType: 'SPACECRAFT', 
        stats: {speed:'FTL', range:'UNLIMITED', agility:'MED'}, 
        physics: {
            mass: 200000, 
            wingArea:300, 
            aspectRatio:2, 
            maxThrust:8000000, 
            inertia:{x:1000000,y:2000000,z:2000000}, // Heavier
            responsiveness:{pitch:0.4,roll:0.4,yaw:0.2}, 
            category:'SPACECRAFT'
        } 
    },
    BALLOON_B: { 
        id: 'custom_8', 
        name: 'HOT AIR BALLOON', 
        type: 'LTA CRAFT', 
        uiType: 'BALLOON', 
        stats: {speed:'WIND', range:'LOCAL', agility:'NONE'}, 
        physics: {mass: 800, wingArea:200, aspectRatio:1, maxThrust:15000, inertia:{x:5000,y:5000,z:5000}, responsiveness:{pitch:0.1,roll:0.1,yaw:0.5}, category:'ROTARY'} 
    },
    SCOUT_B: { 
        id: 'custom_9', 
        name: 'ALIEN SCOUT (VAR B)', 
        type: 'UAP FIGHTER', 
        uiType: 'FIGHTER', 
        stats: {speed:'MACH 6', range:'Unknown', agility:'EXTREME'}, 
        physics: {
            mass: 4500, 
            wingArea:25, 
            aspectRatio:1, 
            maxThrust:200000, 
            inertia:{x:9000,y:9000,z:9000}, 
            responsiveness:{pitch:2.0,roll:2.0,yaw:2.0}, 
            category:'SPACECRAFT'
        } 
    }
};

