import * as THREE from 'three';
import { createPlaneModel } from './PlaneModel.js';
import { Aerodynamics } from './Aerodynamics.js';
import { AIRCRAFT_CONFIGS } from './data/AircraftData.js';
import { AutopilotSystem } from './systems/AutopilotSystem.js';
import { GroundHandling } from './physics/GroundHandling.js';
import { AircraftSystems } from './aircraft/AircraftSystems.js';
import { AircraftAnimator } from './aircraft/AircraftAnimator.js';

export class Plane {
    constructor(scene) {
        this.scene = scene;
        this.aero = new Aerodynamics();
        
        this.velocity = new THREE.Vector3(0, 0, 0);      
        this.angularVelocity = new THREE.Vector3(0, 0, 0); 
        this.throttle = 0; 
        this.crashed = false;
        this.onGround = true;
        this.invulnTimer = 0;
        
        // Systems
        this.gearDown = true;
        this.gearAnimState = 1.0; 
        this.flapsIndex = 0; 
        this.flapsAmount = 0.0;
        this.flapsValues = [0.0, 0.5, 1.0];
        
        // Physics Geometry State
        this.gearHeightOffset = 3.5; // Default
        
        // Refactored Systems
        this.autopilot = new AutopilotSystem(this);
        this.groundHandling = new GroundHandling(this);
        this.systems = new AircraftSystems(this);
        this.animator = new AircraftAnimator(this);

        // Input buffers
        this.elevationInput = 0; // -1 to 1 from UI Slider

        // Default Load
        this.loadAircraft('fighter');
    }

    loadAircraft(typeId) {
        if (this.mesh) {
            this.scene.remove(this.mesh);
            this.mesh.traverse(c => {
                if(c.geometry) c.geometry.dispose();
            });
        }

        console.log("Loading Aircraft:", typeId);

        this.aero.setConfig(typeId);
        
        const modelData = createPlaneModel(typeId);
        this.mesh = modelData.mesh;
        this.gearGroup = modelData.gearGroup;
        this.afterburners = modelData.afterburners; 
        this.propeller = modelData.propeller;
        this.cockpitViewPosition = modelData.cockpitViewPosition;

        // Calculate Bounding Box for Ground Handling
        const box = new THREE.Box3().setFromObject(this.mesh);
        const center = new THREE.Vector3();
        box.getCenter(center);
        const size = new THREE.Vector3();
        box.getSize(size);
        
        // Distance from Center (pivot) to Bottom of mesh
        // Ideally model pivot is at center, so bottom is size.y/2
        // But some models are offset.
        // World Y of bottom = box.min.y
        // Pivot Y = this.mesh.position.y (which is 0 locally)
        // So offset = 0 - box.min.y (if pivot is 0)
        // We want positive height from ground to pivot
        
        this.gearHeightOffset = Math.max(2.0, (size.y / 2) * 0.9); 
        
        this.scene.add(this.mesh);
        
        if (this.currentPaint) this.setPaintColor(this.currentPaint);

        this.reset();
    }

    setPaintColor(hexColor) {
        this.currentPaint = hexColor;
        if (!this.mesh) return;
        this.mesh.traverse((child) => {
            if (child.isMesh && child.material.name !== 'dark' && child.material.name !== 'glass') {
                 if (child.material.color && child.material.roughness === 0.4) {
                     child.material = child.material.clone(); 
                     child.material.color.setHex(hexColor);
                 }
            }
        });
    }

    reset(groundY = 0, heading = 0) {
        if (!this.mesh) return;
        
        // Reset Position
        this.mesh.position.set(0, groundY + this.gearHeightOffset + 2.0, 1400); 
        
        // Reset Rotation (Face Heading)
        // Heading 0 = North (-Z)
        const headingRad = heading * (Math.PI / 180);
        this.mesh.quaternion.setFromEuler(new THREE.Euler(0, Math.PI + headingRad, 0)); // Adjust for model forward -Z?
        
        this.velocity.set(0, 0, 0); 
        this.angularVelocity.set(0, 0, 0);
        
        this.throttle = 0.15; 
        this.crashed = false;
        this.onGround = true;
        this.invulnTimer = 2.0; 
        
        this.gearDown = true;
        this.gearAnimState = 1.0;
        this.flapsIndex = 1; 
        this.flapsAmount = 0.5;
        
        this.elevationInput = 0; // Reset slider trim
        
        this.mesh.visible = true;
        this.aeroData = { alpha: 0, beta: 0, mach: 0 };
        this.autopilot.engaged = false;
    }

    update(dt, inputState, inputManager, terrainHeight) {
        if (this.crashed || !this.mesh) return;
        if (this.invulnTimer > 0) this.invulnTimer -= dt;

        this.systems.update(dt, inputState, inputManager);
        
        let finalControls = { ...inputState };
        finalControls.throttle = this.throttle;
        
        // Apply Elevation Slider as Pitch Input
        // Treat as "Stick position" held in place
        if (Math.abs(this.elevationInput) > 0.05) {
            // Mix with keyboard input?
            // If keyboard pressed, it adds to slider.
            finalControls.pitch += this.elevationInput;
            // Clamp
            finalControls.pitch = Math.max(-1, Math.min(1, finalControls.pitch));
        }

        this.autopilot.update(dt, finalControls, terrainHeight, this.game ? this.game.world : null);
        
        if (!this.autopilot.engaged && !this.autopilot.speedLock) {
            finalControls.pitch = inputState.pitch + this.elevationInput; // Mix slider
            finalControls.roll = inputState.roll;
            finalControls.yaw = inputState.yaw;
        }
        
        this.throttle = Math.max(0, Math.min(1, finalControls.throttle));

        this.animator.update(dt);
        
        const subSteps = 4;
        const stepDt = dt / subSteps;
        for(let i=0; i<subSteps; i++) {
            this.physicsStep(stepDt, finalControls, terrainHeight);
        }
    }

    physicsStep(dt, inputState, terrainHeight) {
        const agl = this.mesh.position.y - terrainHeight;
        const { forces, moments, alpha, beta, mach } = this.aero.computeForcesAndMoments({
            velocity: this.velocity,
            quaternion: this.mesh.quaternion,
            angularVel: this.angularVelocity,
            throttle: this.throttle,
            flapsAmount: this.flapsAmount,
            gearDown: this.gearAnimState,
            brake: inputState.brake,
            altitude: this.mesh.position.y,
            inputState: inputState,
            agl: agl
        });

        this.aeroData = { alpha, beta, mach };

        const accel = forces.divideScalar(this.aero.mass);
        this.velocity.add(accel.multiplyScalar(dt));
        this.mesh.position.add(this.velocity.clone().multiplyScalar(dt));

        const I = this.aero.inertia;
        const angAccel = new THREE.Vector3(moments.x / I.x, moments.y / I.y, moments.z / I.z);
        this.angularVelocity.add(angAccel.multiplyScalar(dt));
        
        // Damping for Stability
        const maxRot = 3.5; // Limited rotation rate
        if (this.angularVelocity.lengthSq() > maxRot * maxRot) this.angularVelocity.setLength(maxRot);

        const rotMag = this.angularVelocity.length();
        if (rotMag > 0.0001) {
            const axis = this.angularVelocity.clone().normalize();
            const deltaQ = new THREE.Quaternion().setFromAxisAngle(axis, rotMag * dt);
            this.mesh.quaternion.multiply(deltaQ).normalize();
        }
        
        // PITCH CLAMP (The Swing Effect)
        // Limit pitch to +/- 85 degrees to prevent flipping loop-de-loop craziness
        const euler = new THREE.Euler().setFromQuaternion(this.mesh.quaternion, 'YXZ');
        const maxPitch = Math.PI / 2.1; // Approx 85 degrees
        
        if (euler.x > maxPitch) {
            euler.x = maxPitch;
            // Kill pitch velocity
            this.angularVelocity.x = 0;
            this.mesh.quaternion.setFromEuler(euler);
        } else if (euler.x < -maxPitch) {
            euler.x = -maxPitch;
            this.angularVelocity.x = 0;
            this.mesh.quaternion.setFromEuler(euler);
        }

        if (this.aero.category === 'FIXED_WING' || this.aero.category === 'ROTARY') {
            this.groundHandling.update(dt, inputState, terrainHeight);
        }
    }
    
    flashMessage(msg) {
        const div = document.createElement('div');
        div.textContent = msg;
        div.className = 'flash-message';
        document.body.appendChild(div);
        setTimeout(() => { if(div.parentNode) div.remove(); }, 2500);
    }
}