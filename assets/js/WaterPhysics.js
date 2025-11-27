import * as THREE from 'three';

export class WaterPhysics {
    constructor() {
        this.mass = 1000;
        this.inertia = new THREE.Vector3(1,1,1);
        this.maxThrustSL = 1000;
        this.category = 'WATER';
    }

    setConfig(params) {
        this.mass = params.mass;
        this.inertia = params.inertia;
        this.maxThrustSL = params.maxThrust;
        this.category = params.category || 'WATER';
    }

    compute(params) {
        const { velocity, quaternion, angularVel, throttle, flapsAmount, altitude, inputState } = params;
        
        const forces = new THREE.Vector3(0, -9.81 * this.mass, 0); 
        const moments = new THREE.Vector3(0, 0, 0);

        // 1. Buoyancy
        const waterLevel = 2.0; 
        const depth = waterLevel - altitude;
        const isSub = this.category === 'SUBMARINE';
        
        if (depth > -1) { 
            const displacement = isSub ? 2.0 : 1.0;
            const submergedFactor = Math.min(1.0, Math.max(0, depth + 1.0)); 
            
            // Stable Buoyancy Force (No bounce)
            let buoyancy = (this.mass * 9.81) * submergedFactor * 1.05; 
            
            if (isSub) {
                // Submarine Ballast Logic
                // Flaps/Pitch control depth
                const ballast = inputState.pitch; // Use elevation input for depth control
                buoyancy *= (1.0 - (ballast * 0.1));
            }
            
            forces.y += buoyancy;
            
            // Vertical Damping (Stop bobbing)
            forces.y -= velocity.y * this.mass * 2.0;

            // Water Drag
            const speed = velocity.length();
            const dragCoeff = isSub ? 0.1 : 0.5;
            const waterDrag = 0.5 * 1000 * speed * speed * dragCoeff * submergedFactor;
            
            if (speed > 0.1) {
                forces.add(velocity.clone().normalize().multiplyScalar(-waterDrag));
            }
        }

        // 2. Propulsion
        if (depth > -0.5) {
            const thrust = this.maxThrustSL * throttle;
            const forward = new THREE.Vector3(0,0,-1).applyQuaternion(quaternion);
            forces.add(forward.multiplyScalar(thrust));
            
            // Rudder - Map A/D (Roll) to Yaw for boats
            const turnInput = Math.max(-1, Math.min(1, inputState.roll + inputState.yaw));
            
            moments.y += turnInput * this.mass * 0.5 * Math.min(1, velocity.length());
            
            // Pitch Control (Hydroplanes / Submarines)
            if (isSub) {
                moments.x += inputState.pitch * this.mass * 0.5;
            } else {
                // Boat trim
                moments.x += inputState.pitch * this.mass * 0.1;
            }
        }

        // Stability Damping
        moments.x -= angularVel.x * this.inertia.x * 4.0; // Pitch damping
        moments.z -= angularVel.z * this.inertia.z * 4.0; // Roll damping
        moments.y -= angularVel.y * this.inertia.y * 2.0; // Yaw damping

        return { forces, moments, alpha: 0, beta: 0, mach: 0 };
    }
}


