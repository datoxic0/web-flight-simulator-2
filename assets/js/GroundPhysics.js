import * as THREE from 'three';

export class GroundPhysics {
    constructor() {
        this.mass = 1500;
        this.inertia = new THREE.Vector3(1,1,1);
        this.maxThrust = 2000;
        this.raycaster = new THREE.Raycaster();
        this.down = new THREE.Vector3(0, -1, 0);
    }

    setConfig(params) {
        this.mass = params.mass;
        this.inertia = params.inertia;
        this.maxThrust = params.maxThrust;
    }

    // "Raycast Suspension" approximation
    // Since we don't have the terrain mesh passed in every frame efficiently without global access,
    // we use the `agl` (height above terrain) passed in, which is central.
    // To simulate 4 wheels, we need to sample terrain at offsets.
    // Ideally `GroundHandling` or `World` exposes a `getHeightsAt(points)` method.
    // For now, we use the center point suspension model but tuned to feel like a car.

    compute(params) {
        const { velocity, quaternion, angularVel, throttle, brake, inputState, agl } = params;
        
        const forces = new THREE.Vector3(0, -9.81 * this.mass, 0); // Gravity
        const moments = new THREE.Vector3(0, 0, 0);

        // Car Orientation Vectors
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(quaternion);
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(quaternion);
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(quaternion);

        // 1. SUSPENSION (Center + Damping)
        const rideHeight = 0.8; 
        const currentH = Math.max(0, agl);
        const displacement = rideHeight - currentH;
        
        let onGround = false;
        
        if (displacement > -0.2) { // Touching ground (allow some drop)
            onGround = true;
            // Spring
            const k = this.mass * 40; 
            const springForce = Math.max(0, k * displacement);
            
            // Damper
            const c = this.mass * 4;
            const damperForce = -c * velocity.y;
            
            const totalSuspension = Math.max(0, springForce + damperForce);
            
            // Apply normal force aligned with car UP, but also projected to world Y for simplicity in this engine
            forces.y += totalSuspension;
            
            // Fake stability torque to keep car upright
            const tiltX = Math.asin(right.y); // Roll
            const tiltZ = Math.asin(forward.y); // Pitch
            
            moments.z -= tiltX * this.mass * 50; // Righting torque
            moments.x += tiltZ * this.mass * 50;
        }

        // 2. TRACTION & DRIVE
        if (onGround) {
            // Improved Drive Logic
            // Combine Persistent Throttle (Cruise) with W/S Input (Pedal)
            
            let driveInput = throttle; // Base cruise control from Space/Shift
            
            // Add W/S Input (W = -1 pitch = Forward, S = +1 pitch = Reverse)
            if (inputState.pitch < -0.1) driveInput += 1.0; 
            else if (inputState.pitch > 0.1) driveInput -= 1.0; 
            
            // Clamp
            driveInput = Math.max(-1.0, Math.min(1.0, driveInput));

            const engineForce = driveInput * this.maxThrust;
            
            // Apply Force
            forces.add(forward.multiplyScalar(engineForce));

            // Lateral Friction (Tires) - INCREASED GRIP
            const lateralVel = velocity.dot(right);
            // High friction to prevent sliding unless drifting
            const lateralFriction = -lateralVel * this.mass * 15.0; 
            forces.add(right.multiplyScalar(lateralFriction));
            
            // 3. STEERING - INCREASED
            const speed = velocity.length();
            
            // Turning radius logic
            // MAP A/D (Roll) TO STEERING. Also support Q/E (Yaw).
            // A/Q = +1 (Left), D/E = -1 (Right)
            const turnFactor = Math.max(-1, Math.min(1, inputState.roll + inputState.yaw));

            // Make steering tighter at low speed, less sensitive at high speed
            const steerSens = Math.max(0.5, 3.0 - (speed / 40)); 
            
            if (Math.abs(turnFactor) > 0.1) {
                // Apply torque even at very low speeds (hydraulic steering)
                // Boosted torque for Q/E responsiveness
                moments.y += turnFactor * this.mass * 30.0 * steerSens;
                
                // Add centripetal helper force to reduce sliding
                const turnDir = (turnFactor > 0) ? right.clone().negate() : right.clone();
                // This helps "pull" the car into the turn
                if (speed > 5) {
                    forces.add(turnDir.multiplyScalar(speed * this.mass * 0.5));
                }
            }
            
            // Angular Damping (Tire scrub)
            moments.y -= angularVel.y * this.mass * 4.0;
            
            // Fake Brakes
            if (brake) {
                 const vForward = velocity.dot(forward);
                 forces.add(forward.multiplyScalar(-Math.sign(vForward) * this.mass * 10));
            }
        }

        // 4. DRAG (Air resistance)
        const speedSq = velocity.lengthSq();
        const drag = 0.5 * 1.225 * speedSq * 2.0 * 0.35; // Area * Cd
        if (speedSq > 0.1) {
            forces.add(velocity.clone().normalize().multiplyScalar(-drag));
        }

        return { forces, moments, alpha: 0, beta: 0, mach: 0 };
    }
}


