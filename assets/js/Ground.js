export const GROUND_VEHICLES = {
    SUPERC: {
        id: 'superc',
        name: 'CYBER TRUCK',
        type: 'OFF-ROAD EV',
        uiType: 'CAR',
        stats: { speed: '130 MPH', range: '500 MI', agility: 'HIGH' },
        physics: {
            mass: 3000.0,
            wingArea: 0.0, // No lift
            aspectRatio: 0.0,
            maxThrust: 15000.0, // Wheel torque force approx
            inertia: { x: 2000, y: 4000, z: 2000 },
            responsiveness: { pitch: 0.0, roll: 0.0, yaw: 2.5 }, // Yaw is steering
            hasAfterburner: false,
            category: 'GROUND'
        }
    },
    F1CAR: {
        id: 'f1car',
        name: 'FORMULA ALPHA',
        type: 'RACING',
        uiType: 'CAR',
        stats: { speed: '220 MPH', range: 'TRACK', agility: 'EXTREME' },
        physics: {
            mass: 800.0,
            wingArea: 4.0, // Downforce wings
            aspectRatio: 2.0,
            maxThrust: 12000.0,
            inertia: { x: 600, y: 800, z: 600 },
            responsiveness: { pitch: 0.0, roll: 0.0, yaw: 4.0 },
            hasAfterburner: false,
            category: 'GROUND'
        }
    },
    BMW_GT3: {
        id: 'bmw_gt3',
        name: 'BMW Z4 GT3',
        type: 'RACING',
        uiType: 'CAR',
        stats: { speed: '180 MPH', range: 'TRACK', agility: 'HIGH' },
        physics: {
            mass: 1190.0,
            wingArea: 2.5,
            aspectRatio: 3.0,
            maxThrust: 14000.0,
            inertia: { x: 1500, y: 2000, z: 1500 },
            responsiveness: { pitch: 0.0, roll: 0.0, yaw: 3.5 },
            hasAfterburner: false,
            category: 'GROUND'
        }
    }
};


