import * as THREE from 'three';

export class GroundHandling {
    constructor(plane) {
        this.plane = plane;
    }

    update(dt, inputState, terrainHeight) {
        const plane = this.plane;
        
        // Dynamic Ground Clearance Calculation
        // Uses the calculated gear height from Plane.js (based on bbox) or defaults
        const gearHeight = plane.gearHeightOffset || 3.5; 
        
        // Ground Y is where the center of the plane SHOULD be when on ground
        const groundY = terrainHeight + gearHeight;
        
        // Prediction step to catch high speed collisions
        const predictedY = plane.mesh.position.y + (plane.velocity.y * dt);
        
        // Check if we are touching or about to touch ground
        if (predictedY <= groundY || plane.mesh.position.y <= groundY) {
            
            // 1. Position Clamping (Hard Floor)
            // If we penetrated deep, snap back to surface to prevent falling through world
            if (plane.mesh.position.y < groundY - 0.5) {
                plane.mesh.position.y = groundY;
                // Kill downward velocity immediately if penetrating
                if (plane.velocity.y < 0) plane.velocity.y = 0;
            }

            // 2. Hard Landing / Crash Logic
            if (plane.velocity.y < -25.0 && plane.invulnTimer <= 0) { // Increased tolerance slightly
                plane.crashed = true;
                plane.crashReason = "IMPACT";
                return;
            }
            
            // 3. Suspension Physics (Spring-Damper)
            const compression = Math.max(0, groundY - plane.mesh.position.y);
            
            // Stiffer spring for heavy vehicles to prevent sinking
            const springK = plane.aero.mass * 20.0; 
            const dampC = plane.aero.mass * 3.0;   

            const springForce = springK * compression;
            const dampForce = -plane.velocity.y * dampC;
            
            const totalForceY = Math.max(0, springForce + dampForce);
            plane.velocity.y += (totalForceY * dt) / plane.aero.mass;
            
            // 4. Ground Friction & Stability
            if (plane.onGround || compression > 0.05) {
                const mu = inputState.brake ? 2.0 : 0.2; // High friction for brakes
                
                // Get local velocity
                const invQuat = plane.mesh.quaternion.clone().invert();
                const localVel = plane.velocity.clone().applyQuaternion(invQuat);
                
                // Apply friction
                localVel.x *= 0.85; // Lateral tire friction (stops sliding sideways)
                localVel.z *= (1.0 - (mu * dt)); // Rolling friction

                plane.velocity.copy(localVel.applyQuaternion(plane.mesh.quaternion));
                
                // Angular Damping (Stop wobbling on ground)
                // REDUCED damping when user is actively steering to allow rotation
                const isSteering = Math.abs(inputState.yaw) > 0.01 || Math.abs(inputState.roll) > 0.01;
                const dampingBase = isSteering ? 1.0 : 5.0; // Less damping when steering
                
                const dampingFactor = 1.0 - (dampingBase * dt); 
                plane.angularVelocity.multiplyScalar(Math.max(0, dampingFactor));
                
                // Auto-Leveling (Keep upright on ground)
                // FIXED: Only level pitch if user is NOT trying to pitch (takeoff)
                const e = new THREE.Euler().setFromQuaternion(plane.mesh.quaternion, 'YXZ');
                
                // Roll leveling (Always want wings level on ground unless crashing)
                if (Math.abs(inputState.roll) < 0.1) {
                    e.z *= 0.9; // Level wings
                }
                
                // Pitch leveling (Only if stick neutral)
                // This allows rotation for takeoff (pulling back stick = positive pitch input)
                if (Math.abs(inputState.pitch) < 0.1) {
                    e.x *= 0.9; 
                }
                
                plane.mesh.quaternion.setFromEuler(e);
            }
            
            plane.onGround = true;
        } else {
            plane.onGround = false;
        }
    }
}