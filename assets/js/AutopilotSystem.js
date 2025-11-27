import * as THREE from 'three';
import { FlightBlackboard } from './autopilot/FlightBlackboard.js';
import { CaptainAgent } from './autopilot/agents/CaptainAgent.js';
import { PhysicsExpert } from './autopilot/agents/PhysicsExpert.js';
import { NavOfficer } from './autopilot/agents/NavOfficer.js';
import { SafetyModerator } from './autopilot/agents/SafetyModerator.js';
import { LearningAgent } from './autopilot/agents/LearningAgent.js';
import { ServoController } from './autopilot/ServoController.js';
import { AutopilotUI } from './autopilot/AutopilotUI.js';

/**
 * THE "HAND OF GOD" FLY-BY-WIRE SYSTEM
 * Implements seamless Input Summation and Speed Lock.
 */
export class AutopilotSystem {
    constructor(plane) {
        this.plane = plane;
        this.blackboard = new FlightBlackboard();
        
        // State
        this.engaged = false; // "Full Auto" Navigation Mode
        this.speedLock = false; // "Cruise Control"
        this.learningEnabled = false;
        
        // Agents
        this.captain = new CaptainAgent();
        this.physics = new PhysicsExpert();
        this.nav = new NavOfficer();
        this.safety = new SafetyModerator();
        this.neural = new LearningAgent(); 
        this.servo = new ServoController();
        
        this.ui = new AutopilotUI(this.blackboard);
        
        // Initialize Targets to current state
        this.resetTargets();
        
        if (this.neural) this.neural.load(this.blackboard);
    }

    initialize() {
        this.engaged = true;
        this.resetTargets();
        this.blackboard.targets.phase = this.plane.onGround ? 'IDLE' : 'CRUISE';
        
        // UPDATE NAVIGATION: "Direct To" Logic
        // When engaging AP, reset the "Course Line" to start from CURRENT position.
        // This prevents the plane from turning back to intercept an old path (e.g. Dubai-Cape Town original line)
        // if the pilot has flown manually off-course.
        if (this.blackboard.telemetry.lat !== 0 && this.blackboard.telemetry.lon !== 0) {
            this.blackboard.telemetry.routeStartLat = this.blackboard.telemetry.lat;
            this.blackboard.telemetry.routeStartLon = this.blackboard.telemetry.lon;
            // Recalculate bearing to dest from here
            // (NavOfficer will handle steering, but we update the baseline)
            this.captain.speakAI(this.blackboard, "Course updated. Direct to destination.", "Nav update.");
        }

        this.captain.speakAI(this.blackboard, "Autopilot engaged. I have control.", "System Init.");
        this.ui.toggle(true);
    }

    resetTargets() {
        if (!this.plane || !this.plane.mesh) return;
        const t = this.blackboard.targets;
        const p = this.plane;
        
        t.targetSpeed = p.velocity.length() * 1.94384; // Knots
        
        // Heading
        const forward = new THREE.Vector3(0,0,-1).applyQuaternion(p.mesh.quaternion);
        t.targetHeading = (Math.atan2(-forward.x, -forward.z) * 180 / Math.PI + 360) % 360;
        
        // Altitude
        t.targetAltitude = p.mesh.position.y * 3.28084; // Feet
        
        // Attitude
        const euler = new THREE.Euler().setFromQuaternion(p.mesh.quaternion, 'YXZ');
        t.targetPitch = euler.x * (180/Math.PI);
        t.targetRoll = euler.z * (180/Math.PI);
    }

    toggleSpeedLock() {
        this.speedLock = !this.speedLock;
        this.blackboard.isSpeedLocked = this.speedLock;
        
        if (this.speedLock) {
            // Capture current speed as target
            this.blackboard.targets.targetSpeed = this.blackboard.telemetry.speed;
            this.plane.flashMessage(`SPEED LOCKED: ${Math.round(this.blackboard.targets.targetSpeed)} KTS`);
        } else {
            this.plane.flashMessage("SPEED UNLOCKED");
        }
    }

    setNavigationData(dist, totalDist, bearing, destEle) {
        this.blackboard.telemetry.distToDest = dist;
        this.blackboard.telemetry.totalDist = totalDist;
        this.blackboard.telemetry.destElevation = destEle || 0;
        // Only update heading if in Full Auto Nav mode
        if (this.engaged) {
            this.blackboard.targets.targetHeading = bearing;
        }
    }

    update(dt, ctrlState, terrainHeight) {
        // 1. SYNC SENSORS
        this.syncTelemetry(terrainHeight, ctrlState);
        
        // 2. FLY-BY-WIRE INPUT SUMMATION
        this.processFlyByWire(dt, ctrlState);

        // 3. AI LOGIC (Agents)
        if (this.engaged) {
            this.captain.decide(this.blackboard);
            this.nav.steer(this.blackboard); // Updates target heading/roll
            this.physics.calculate(this.blackboard); // Updates target pitch/speed
        }
        
        // Safety always runs (EGPWS)
        this.safety.veto(this.blackboard);

        // 4. SERVO EXECUTION
        // Calculates required surface deflections to meet targets
        this.servo.update(this.blackboard, dt);

        // 5. OUTPUT MIXING
        // Blends AI commands with Human Rate Commands
        this.mixControls(ctrlState);
        
        this.ui.update();
        
        // Learning
        if (this.learningEnabled) this.neural.observe(this.blackboard, true);
    }

    processFlyByWire(dt, ctrlState) {
        // Detect Human Intent
        const isHumanPitching = Math.abs(ctrlState.pitch) > 0.05;
        const isHumanRolling = Math.abs(ctrlState.roll) > 0.05;
        const isHumanYawing = Math.abs(ctrlState.yaw) > 0.05;
        const isHumanThrottling = Math.abs(ctrlState.throttle) > 0.01;

        const t = this.blackboard.targets;
        const tel = this.blackboard.telemetry;

        // --- ATTITUDE LOGIC ---
        if (this.engaged) {
            // In Full Auto, Human inputs MODIFY the target temporarily (Control Steering)
            if (isHumanRolling) {
                // Override AI roll target with human command
                t.targetRoll = tel.roll + (ctrlState.roll * 45); // Bank command
                // Disengage Nav temporarily? Or just steer?
                // Let's say human override takes priority
                this.blackboard.controls.overrideRoll = true;
            } else {
                this.blackboard.controls.overrideRoll = false;
            }
            
            if (isHumanPitching) {
                t.targetPitch = tel.pitch + (ctrlState.pitch * 20);
                this.blackboard.controls.overridePitch = true;
            } else {
                this.blackboard.controls.overridePitch = false;
            }
        } 
        else {
            // In Assist/Manual Mode (FBW)
            
            // Pitch: Rate Command / Attitude Hold
            if (isHumanPitching) {
                // Rate command: Stick = Pitch Rate
                t.targetPitch += ctrlState.pitch * 30 * dt; // 30 deg/s max rate
                t.targetPitch = Math.max(-80, Math.min(80, t.targetPitch));
            } else {
                // Stick Neutral: Hold last Target Pitch (Attitude Hold)
                // Slowly decay extreme pitch to stable?
                // t.targetPitch *= 0.999; 
            }

            // Roll: Rate Command / Angle Hold
            if (isHumanRolling) {
                t.targetRoll += ctrlState.roll * 60 * dt; // 60 deg/s roll rate
                t.targetRoll = Math.max(-80, Math.min(80, t.targetRoll));
            } else {
                // Wing Leveler if bank is small
                if (Math.abs(t.targetRoll) < 5) {
                    t.targetRoll = THREE.MathUtils.lerp(t.targetRoll, 0, dt * 2);
                }
            }
        }

        // --- THROTTLE LOGIC (SPEED LOCK) ---
        if (this.speedLock) {
            if (isHumanThrottling) {
                // Human moving throttle CHANGES the Speed Target
                // Map throttle input (-1 to 1) to speed change rate
                // Or map absolute throttle position to a speed range?
                // Let's do Rate change:
                const rate = 50 * dt; // 50 kts per second change max
                t.targetSpeed += ctrlState.throttle * rate;
                t.targetSpeed = Math.max(0, Math.min(2000, t.targetSpeed));
            }
            // If Human stops throttle (0 input in relative mode, or steady in absolute), Target stays locked.
        }
    }

    mixControls(ctrlState) {
        const ai = this.blackboard.controls;
        const t = this.blackboard.telemetry;
        
        // If Autopilot is engaged, we usually overwrite control state.
        // BUT for ground handling, we must allow human steering overrides.
        
        if (this.engaged) {
            ctrlState.pitch = ai.elevator;
            
            // ROLL LOGIC:
            // On ground, A/D (Roll) is used for steering.
            // If AP is steering (e.g. takeoff run), it uses ai.rudder mainly.
            // ai.aileron is usually 0 on ground.
            // We should ADD human roll input to ai.aileron if on ground to allow steering override.
            if (t.isOnGround) {
                ctrlState.roll = ai.aileron + ctrlState.roll; 
            } else {
                ctrlState.roll = ai.aileron;
            }

            // YAW LOGIC:
            // Always additive to allow rudder corrections / ground steering
            ctrlState.yaw = ai.rudder + ctrlState.yaw; 
            
            // Config
            if (ai.gear !== null) this.plane.gearDown = ai.gear;
            if (ai.flaps !== null) this.plane.flapsAmount = ai.flaps;
        }
        
        // Speed Lock is independent of Nav Mode
        if (this.speedLock || (this.engaged && this.blackboard.targets.phase !== 'IDLE')) {
            ctrlState.throttle = ai.throttle;
        }
    }

    syncTelemetry(terrainHeight, ctrlState) {
        const p = this.plane;
        const b = this.blackboard.telemetry;
        
        b.altitude = p.mesh.position.y * 3.28084; 
        b.agl = (p.mesh.position.y - terrainHeight) * 3.28084; 
        b.speed = p.velocity.length() * 1.94384; 
        b.verticalSpeed = p.velocity.y * 196.85; 
        b.isOnGround = p.onGround;
        b.isGroundVehicle = (p.aero.category === 'GROUND');

        const euler = new THREE.Euler().setFromQuaternion(p.mesh.quaternion, 'YXZ');
        b.pitch = euler.x * (180 / Math.PI);
        b.roll = euler.z * (180 / Math.PI);
        b.pitchRate = p.angularVelocity.x * (180 / Math.PI);
        b.rollRate = p.angularVelocity.z * (180 / Math.PI);
        
        // Raw Inputs for recording
        this.blackboard.pilotInput = { ...ctrlState };
    }
}
