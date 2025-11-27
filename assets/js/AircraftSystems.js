import * as THREE from 'three';

export class AircraftSystems {
    constructor(plane) {
        this.plane = plane;
        this.lastKeys = { f: false, g: false, z: false, t: false };
    }

    update(dt, inputState, inputManager) {
        const plane = this.plane;

        // Map Elevation Slider input to Plane state
        // Prioritize manual drag, otherwise allow keys to accumulate value (Trim/Hold behavior)
        if (inputManager.isDraggingElevation) {
            plane.elevationInput = inputManager.elevationInput;
        } else {
            // Keys modify plane.elevationInput persistently (Accumulator)
            if (inputState.elevationUp) plane.elevationInput -= dt * 0.5;
            if (inputState.elevationDown) plane.elevationInput += dt * 0.5;
            plane.elevationInput = Math.max(-1, Math.min(1, plane.elevationInput));
            
            // Sync state back to InputManager to ensure continuity if user grabs slider later
            inputManager.elevationInput = plane.elevationInput;
        }

        // Sync UI Slider to internal state (Bi-directional)
        const thumb = document.getElementById('el-thumb');
        if (thumb) {
             // Convert -1..1 range to 0..100% CSS top value
             // -1 (Top) = 0%, 1 (Bottom) = 100%
             const pct = (plane.elevationInput + 1) / 2 * 100;
             thumb.style.top = `${pct}%`;
        }

        // Toggle Speed Lock
        if (inputState.speedLock && !this.lastKeys.t) {
            if (plane.autopilot) {
                if(plane.game && plane.game.interface) {
                    plane.game.interface.toggleSpeedLock();
                } else {
                    plane.autopilot.toggleSpeedLock();
                }
            }
        }
        this.lastKeys.t = inputState.speedLock;

        // Toggle Autopilot
        if (inputState.autopilot && !this.lastKeys.z) {
            plane.autopilot.engaged = !plane.autopilot.engaged;
            if (plane.autopilot.engaged) {
                plane.autopilot.initialize();
                plane.autopilot.mode = 'AUTO'; 
                plane.flashMessage(`AUTOPILOT ON [${plane.autopilot.mode}]`);
            } else {
                plane.flashMessage("AUTOPILOT OFF");
            }
        }
        this.lastKeys.z = inputState.autopilot;

        // Assist Mode Override
        if (plane.autopilot && plane.autopilot.engaged) {
            const hasPitch = Math.abs(inputState.pitch) > 0.05;
            const hasRoll = Math.abs(inputState.roll) > 0.05;
            const hasYaw = Math.abs(inputState.yaw) > 0.05;
            const hasThrottle = Math.abs(inputState.throttle) > 0.05;
            const hasElev = Math.abs(plane.elevationInput) > 0.05; // Check slider too
            
            const isInput = hasPitch || hasRoll || hasYaw || hasThrottle || hasElev;
                          
            if (isInput) {
                let triggerAssist = true;
                if (hasThrottle && !hasPitch && !hasRoll && !hasYaw && !hasElev) {
                    if (plane.autopilot.speedLock) {
                        triggerAssist = false; 
                    }
                }
                if (triggerAssist) {
                    try { plane.autopilot.notifyManualInput(); } catch (e) {}
                }
            }
        }

        // Flaps
        if (inputState.flaps && !this.lastKeys.f) {
            plane.flapsIndex = (plane.flapsIndex + 1) % 3;
            plane.flashMessage(`FLAPS ${plane.flapsValues[plane.flapsIndex] * 100}%`);
        }
        
        // Gear
        if (inputState.gear && !this.lastKeys.g) {
            if (!plane.onGround || plane.velocity.y > 0.5) {
                plane.gearDown = !plane.gearDown;
                plane.flashMessage(plane.gearDown ? "GEAR DOWN" : "GEAR UP");
            }
        }
        
        this.lastKeys.f = inputState.flaps;
        this.lastKeys.g = inputState.gear;

        plane.flapsAmount = THREE.MathUtils.lerp(plane.flapsAmount, plane.flapsValues[plane.flapsIndex], dt * 2.0);

        // Throttle
        const isGroundVehicle = (plane.aero && plane.aero.category === 'GROUND');

        if (inputManager.isMobile && inputManager.mobileThrottleTarget !== null) {
             plane.throttle = THREE.MathUtils.lerp(plane.throttle, inputManager.mobileThrottleTarget, dt * 3); 
        } else {
             // Unified Throttle Logic: Space/Shift controls persistent throttle for ALL vehicles
             // W/S still provides direct impulse via inputState.pitch which Physics engines handle separately
             
             plane.throttle += inputState.throttle * dt * 0.5; // Slower increment for precision
             
             // For ground vehicles, ensure we don't fight the brakes too hard if throttle is persistent
             if (isGroundVehicle) {
                 if (inputState.brake) plane.throttle = 0; // B Key cuts cruise control
                 // Note: W/S (pitch) input logic is handled in GroundPhysics as overrides
             }
        }
        plane.throttle = Math.max(0, Math.min(1, plane.throttle));
    }
}