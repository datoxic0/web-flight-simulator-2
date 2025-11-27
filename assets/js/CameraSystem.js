import * as THREE from 'three';

export class CameraSystem {
    constructor(camera) {
        this.camera = camera;
        
        // State
        this.mode = 0; // 0: Chase, 1: Cockpit, 2: Far, 3: Top Down, 4: Rear
        this.lastToggleTime = 0;
        this.zoomLevel = 1.0;
        
        // Physics / Animation
        this.currentOffset = new THREE.Vector3(0, 10, -30);
        this.currentLook = new THREE.Vector3(0, 0, -100);
        this.currentFov = 60;
        this.shakeMagnitude = 0;
        
        this.modes = ["CHASE VIEW", "COCKPIT VIEW", "CINEMATIC VIEW", "SATELLITE VIEW", "REAR VIEW"];

        // Cinematic properties
        this.cineTimer = 0;
        this.cineIndex = 0;
        this.cineAngles = [
            { offset: new THREE.Vector3(30, 10, 60), look: null }, // Standard
            { offset: new THREE.Vector3(-30, 5, 60), look: null }, // Left Rear
            { offset: new THREE.Vector3(0, 50, 10), look: new THREE.Vector3(0, 0, 0) }, // Top Down
            { offset: new THREE.Vector3(50, 0, 0), look: new THREE.Vector3(0, 0, 0) }, // Side Profile
            { offset: new THREE.Vector3(-40, -10, 20), look: new THREE.Vector3(0, 0, 0) }, // Low Side
            { offset: new THREE.Vector3(0, -20, 100), look: new THREE.Vector3(0, 0, 0) }, // Belly Look Up
            { offset: new THREE.Vector3(20, 5, -40), look: new THREE.Vector3(0, 0, 50) }, // Front Quarter
            { offset: new THREE.Vector3(-20, 2, -50), look: new THREE.Vector3(0, 0, 50) }, // Low Front
            { offset: new THREE.Vector3(60, 30, 60), look: null } // High Iso
        ];
        this.shuffleCinematics();
    }

    shuffleCinematics() {
        for (let i = this.cineAngles.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cineAngles[i], this.cineAngles[j]] = [this.cineAngles[j], this.cineAngles[i]];
        }
    }

    toggleMode(ui) {
        const now = Date.now();
        if (now - this.lastToggleTime > 300) {
            this.mode = (this.mode + 1) % this.modes.length;
            this.lastToggleTime = now;
            this.zoomLevel = 1.0; // Reset zoom on mode switch
            
            // Reset Cinematic
            if (this.mode === 2) {
                this.shuffleCinematics();
                this.cineTimer = 0;
                this.cineIndex = 0;
            }

            // Inform UI
            if (ui) {
                // Displaying mode clearly as requested
                ui.showFlashMessage(`VIEW: ${this.modes[this.mode]}`);
                ui.setCameraMode(this.mode);
            }
        }
    }

    resize(width, height) {
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
    }

    handleZoom(delta) {
        const direction = Math.sign(delta);
        // Zoom out (increase distance) with scroll down
        this.zoomLevel += direction * 0.1;
        // Clamp zoom (0.5x to 4.0x)
        this.zoomLevel = Math.max(0.5, Math.min(this.zoomLevel, 4.0));
    }

    handleFloatingOriginShift(offset) {
        // Shift the camera absolute position
        this.camera.position.sub(offset);
        // Gently reset the interpolation vector to prevent visual jumps
        this.currentOffset.lerp(new THREE.Vector3(0, 10, -30), 0.01);
    }

    update(dt, state, plane, world) {
        if (state !== 'PLAYING') {
            this.updateIdleOrbit(plane.mesh.position);
            return;
        }
        
        this.updateActiveCamera(dt, plane, world);
    }

    updateIdleOrbit(centerPos) {
        const time = Date.now() * 0.0002;
        this.camera.position.set(
            centerPos.x + Math.cos(time) * 40,
            centerPos.y + 20,
            centerPos.z + Math.sin(time) * 40
        );
        this.camera.lookAt(centerPos);
    }

    updateActiveCamera(dt, plane, world) {
        const planePos = plane.mesh.position;
        const planeQuat = plane.mesh.quaternion;
        const speed = plane.velocity.length();
        const speedFactor = Math.min(speed / 400, 1.0);

        // Get Plane rotation as Euler to analyze bank/pitch
        const planeEuler = new THREE.Euler().setFromQuaternion(planeQuat, 'YXZ');

        let targetOffset = new THREE.Vector3();
        let targetLook = new THREE.Vector3();
        let targetFov = 60;
        let lookAtTarget = null;
        let upVector = new THREE.Vector3(0, 1, 0);

        if (this.mode === 1) { 
            // COCKPIT VIEW - Locked to plane
            // Use plane-specific cockpit position if available, otherwise default
            if (plane.cockpitViewPosition) {
                targetOffset.copy(plane.cockpitViewPosition);
            } else {
                targetOffset.set(0, 0.85, -2.2);
            }
            
            targetLook.set(0, -0.05, -100); // Look slightly down/forward
            
            // For cockpit, zoom changes FOV (seat position effect)
            // Higher zoomLevel (>1) = Wider FOV (Zoom Out / Move Seat Back visual)
            const baseFov = 75 + (speedFactor * 10);
            targetFov = baseFov * Math.sqrt(this.zoomLevel);
            targetFov = Math.max(20, Math.min(130, targetFov));
            
            upVector.copy(new THREE.Vector3(0, 1, 0).applyQuaternion(planeQuat));
            
        } else if (this.mode === 2) { 
            // CINEMATIC - DYNAMIC
            this.cineTimer += dt;
            if (this.cineTimer > 8.0) { // Switch every 8 seconds
                this.cineTimer = 0;
                this.cineIndex = (this.cineIndex + 1) % this.cineAngles.length;
            }
            
            const shot = this.cineAngles[this.cineIndex];
            targetOffset.copy(shot.offset).multiplyScalar(this.zoomLevel);
            
            if (shot.look) {
                // Look at specific relative point
                targetLook.copy(shot.look);
            } else {
                // Look at center
                lookAtTarget = planePos;
            }
            targetFov = 40; 

        } else if (this.mode === 3) {
            // SATELLITE
            targetOffset.set(0, 200 * this.zoomLevel, 0);
            lookAtTarget = planePos;
            targetFov = 60;
            const forward = new THREE.Vector3(0,0,-1).applyQuaternion(planeQuat);
            forward.y = 0; forward.normalize();
            upVector.copy(forward);

        } else if (this.mode === 4) {
            // REAR VIEW (Looking Aft)
            // Position behind tail, looking further back
            targetOffset.set(0, 4, 15).multiplyScalar(this.zoomLevel); 
            targetLook.set(0, 0, 200); 
            targetFov = 90;
            // Ensure we rotate with plane
            upVector.copy(new THREE.Vector3(0, 1, 0).applyQuaternion(planeQuat));

        } else { 
            // CHASE VIEW (Default) - Arcade Style (Horizon Stabilized)
            // We rely on the special logic block below for Mode 0 position
        }
        
        // Smooth Transitions
        // Lower t for smoother lag
        const t = dt * 2.0; 
        
        if (this.mode === 0) {
             // SPECIAL CHASE LOGIC
             // Reduced base distance significantly as per request
             const baseDist = 55 + (speedFactor * 20); // Slightly increased base to 55 to ensure no clipping on larger aircraft
             const baseHeight = 12 + (speedFactor * 5);

             // Apply Zoom
             const dist = baseDist * this.zoomLevel;
             const height = baseHeight * this.zoomLevel;
             
             // Desired position: Behind plane along its velocity vector (or heading), but elevated
             // Use velocity for smoother turns if moving fast
             let forwardDir;
             if (speed > 10) {
                 forwardDir = plane.velocity.clone().normalize();
             } else {
                 forwardDir = new THREE.Vector3(0, 0, -1).applyQuaternion(planeQuat);
             }
             
             // Blend forward direction to avoid jitters
             forwardDir.y *= 0.3; // Flatten vertical movement of camera more aggressively
             forwardDir.normalize();
             
             const desiredPos = planePos.clone()
                 .sub(forwardDir.multiplyScalar(dist))
                 .add(new THREE.Vector3(0, height, 0));
             
             // Terrain avoidance
             const groundH = world.getTerrainHeight(desiredPos.x, desiredPos.z);
             if (desiredPos.y < groundH + 3) desiredPos.y = groundH + 3;

             // Interpolate Position
             this.camera.position.lerp(desiredPos, dt * 5.0); // Faster positional tracking
             
             // Look At Plane
             // Lead the target slightly based on velocity
             const lookTarget = planePos.clone().add(plane.velocity.clone().multiplyScalar(0.2));
             
             // Smooth the lookAt point
             if (!this.currentLookAt) this.currentLookAt = lookTarget;
             this.currentLookAt.lerp(lookTarget, dt * 10.0);
             
             this.camera.lookAt(this.currentLookAt);
             
             // Horizon Banking (Subtle roll into turn)
             const bankAmount = planeEuler.z * 0.2; // Reduced bank effect
             const desiredUp = new THREE.Vector3(Math.sin(bankAmount), Math.cos(bankAmount), 0);
             // Transform to world space relative to camera look dir?
             // Simpler: Just Slerp current up to (0,1,0)
             this.camera.up.lerp(new THREE.Vector3(0,1,0), dt * 3.0);

             // Apply shake
             this.applyShake(dt, speed, plane.throttle, world, this.camera.position);
             
             this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 60 + speedFactor * 15, t);
             this.camera.updateProjectionMatrix();
             return; // Skip standard logic
        }

        // STANDARD LOGIC FOR OTHER MODES
        this.currentOffset.lerp(targetOffset, t);
        if (!lookAtTarget) {
            this.currentLook.lerp(targetLook, t);
        }
        this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, t);

        // Apply Position
        const finalOffset = this.currentOffset.clone().applyQuaternion(planeQuat);
        let finalPos = planePos.clone().add(finalOffset);
        
        this.applyShake(dt, speed, plane.throttle, world, finalPos);

        this.camera.position.copy(finalPos);
        
        // Orientation
        if (lookAtTarget) {
             this.camera.lookAt(lookAtTarget);
             this.camera.up.copy(upVector);
        } else {
             const lookTarget = planePos.clone().add(this.currentLook.clone().applyQuaternion(planeQuat));
             this.camera.lookAt(lookTarget);
             this.camera.up.copy(upVector);
        }
        
        this.camera.fov = this.currentFov;
        this.camera.updateProjectionMatrix();
    }

    applyShake(dt, speed, throttle, world, posVector) {
        const terrainH = world.getTerrainHeight(posVector.x, posVector.z);
        const alt = posVector.y - terrainH;
        
        const shakeBase = (speed * 0.00005) + (throttle * 0.005);
        let turbulence = 0;
        if (alt < 50 && speed > 50) {
             turbulence = (50 - alt) / 50 * (speed / 400) * 0.2;
        }
        
        this.shakeMagnitude = THREE.MathUtils.lerp(this.shakeMagnitude, shakeBase + turbulence, dt);
        
        if (this.shakeMagnitude > 0.001) {
            posVector.x += (Math.random() - 0.5) * this.shakeMagnitude * 0.3;
            posVector.y += (Math.random() - 0.5) * this.shakeMagnitude * 0.3;
            posVector.z += (Math.random() - 0.5) * this.shakeMagnitude * 0.3;
        }
    }
}