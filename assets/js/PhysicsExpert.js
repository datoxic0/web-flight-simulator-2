import { Agent } from './Agent.js';

export class PhysicsExpert extends Agent {
    constructor() { super("DR. NEWTON", "PHYSICS", "agent-physics", "en-male");}

    calculate(board) {
        const t = board.telemetry;
        const phase = board.targets.phase;
        const learning = board.learning;
        const info = board.aircraftInfo || {};

        // Dynamic Aggression based on Learning
        const aggressionMult = learning ? learning.aggression : 1.0;

        // Manage Flaps / Drag dynamically
        this.manageConfiguration(board);

        const maxSpeed = info.maxSpeed || 300; // m/s

        // --- TAKEOFF LOGIC ---
        if (phase === 'TAKEOFF'){
            // V-Speeds (Calculated based on mass approx)
            const Vr = 140; // Rotation speed (knots)
            const V2 = 160; // Safety climb speed
            
            // 1. POWER: Max throttle requested via Target Speed
            board.targets.targetSpeed = 500; // Command high speed to force max throttle in Servo
            
            if (t.isOnGround) {
                board.targets.targetRoll = 0;
                
                // Rotation Logic
                if (t.speed * 1.94 < Vr) {
                    // Acceleration Phase: Nose down slightly to keep nosewheel steering effective
                    board.targets.targetPitch = -1.0; 
                } else {
                    // Rotate Phase
                    board.targets.targetPitch = 12.5; // Standard rotation target
                }
            } else {
                // Airborne Initial: Pitch for V2 + 10
                board.targets.targetPitch = 15.0;
            }
        }
        else if (phase === 'INITIAL_CLIMB') {
            // "Peak at 350 kts" logic
            const targetClimbSpeed = 250; // Standard below 10k ft restriction usually
            board.targets.targetSpeed = targetClimbSpeed;
            
            // Pitch to Maintain Speed (Speed-on-Pitch / SOP)
            // If fast, pitch up. If slow, pitch down.
            const speedError = (t.speed * 1.94) - targetClimbSpeed;
            
            // Base pitch for climb
            let demandPitch = 10.0;
            demandPitch += speedError * 0.2; // Gain
            
            board.targets.targetPitch = Math.max(5.0, Math.min(20.0, demandPitch));
            board.targets.targetRoll = 0; 
        }
        else if (phase === 'CLIMB' || phase === 'CRUISE') {
            // Altitude Capture
            const altError = board.targets.targetAltitude - t.altitude;
            
            // Standard cruise speed or Max if high alt
            let cruiseSpeed = (maxSpeed * 1.94) * 0.9;
            if (t.altitude < 10000) cruiseSpeed = Math.min(cruiseSpeed, 250); // Speed limit
            
            board.targets.targetSpeed = cruiseSpeed;

            // Vertical Speed Demand
            // Simple P-controller for VS based on altitude error
            let targetVS = altError * 2.0; 
            targetVS = Math.max(-4000, Math.min(4000, targetVS)); // Clamp VS

            // Flight Path Angle (Gamma) Calculation
            // Gamma = asin(VS / TrueAirspeed)
            const vsMeters = targetVS / 196.85; 
            const speedMeters = Math.max(50, t.speed);
            
            let gammaRad = Math.asin(Math.max(-1, Math.min(1, vsMeters / speedMeters)));
            let gammaDeg = gammaRad * (180 / Math.PI);
            
            // Angle of Attack (Alpha) Estimation
            // Alpha decreases as speed increases
            const estimatedAlpha = Math.max(1.0, 150000 / (t.speed * t.speed)); 
            
            let reqPitch = gammaDeg + estimatedAlpha;
            
            // Soft Altitude Capture Damping
            if (Math.abs(altError) < 500) {
                reqPitch = reqPitch * 0.5; // Shallow out
            }

            board.targets.targetPitch = Math.max(-10, Math.min(25, reqPitch));
        }
        else if (phase === 'DESCENT') {
            // Controlled Descent
            const destElevMeters = (t.destElevation || 0) * 0.3048;
            
            // Distance check
            const distNM = t.distToDest / 1852;
            
            // Target specific altitude profile (3 degree slope to 3000ft above airport at 10NM)
            // We build a virtual glideslope from 50NM out
            
            // Aim for 3000ft AGL at 10NM out
            const targetHeightAt10NM = t.destElevation + 3000;
            
            // Current target alt
            let dynamicTargetAlt = targetHeightAt10NM + ((distNM - 10) * 318); // 318ft/nm
            
            // If we are currently higher, pitch down to intercept
            const altError = t.altitude - dynamicTargetAlt;
            
            let targetVS = -1500; // Base descent
            if (altError > 1000) targetVS = -2500; // Steep descent
            if (altError < -500) targetVS = -500; // Shallow descent
            
            board.targets.targetSpeed = 240; 
            
            // VS to Pitch
            const vsMeters = targetVS / 196.85;
            const speedMeters = Math.max(50, t.speed);
            const gammaDeg = Math.asin(Math.max(-1, Math.min(1, vsMeters / speedMeters))) * (180 / Math.PI);
            
            const alpha = 2.5; 
            board.targets.targetPitch = Math.max(-15, Math.min(5, gammaDeg + alpha));
        }
        else if (phase === 'APPROACH') {
            // ILS / GLIDESLOPE LOGIC (Geometric)
            // Target: Runway Threshold (Elev + 50ft)
            const rwyY = (t.destElevation + 50) * 0.3048; // Meters
            const currentY = t.altitude * 0.3048;
            const distM = t.distToDest;
            
            // Calculate Geometric Angle to Runway
            // angle = atan(dy / dx)
            const dy = currentY - rwyY;
            const dx = distM;
            
            let pathAngleRad = Math.atan2(dy, dx);
            let pathAngleDeg = pathAngleRad * (180 / Math.PI);
            
            // We WANT to be on a 3 degree slope.
            // If our actual path angle > 3 deg, we are HIGH -> Pitch Down more.
            // If actual < 3 deg, we are LOW -> Pitch Up / Shallow descent.
            
            const idealSlope = 3.0;
            const errorSlope = pathAngleDeg - idealSlope;
            
            // Corrections
            // Standard descent angle (gamma) is -3.0
            // Correction factor
            let commandGamma = -3.0 - (errorSlope * 2.0);
            
            // Limits (Don't dive steeper than -6, don't climb > 0)
            commandGamma = Math.max(-6.0, Math.min(2.0, commandGamma));
            
            board.targets.targetSpeed = 140; // Vref
            
            // Alpha at Vref (High lift config)
            const approachAlpha = 4.0; 
            
            board.targets.targetPitch = commandGamma + approachAlpha;
        }
        else if (phase === 'LANDING') {
            // FLARE AND ROLLOUT
            // Cut Power
            board.targets.targetSpeed = 0; // Idle
            
            const agl = t.agl;
            
            if (agl > 50) {
                // Stable approach continues
                board.targets.targetPitch = 0.0; // Flat
            } else if (agl > 10) {
                // FLARE START
                // Exponential flare: Pitch up to 5-7 deg
                const flareFactor = (50 - agl) / 40; // 0 to 1
                board.targets.targetPitch = flareFactor * 5.0;
            } else {
                // TOUCHDOWN / ROLLOUT
                if (t.isOnGround) {
                    board.targets.targetPitch = -2.0; // Nose down firmly
                    board.controls.brakes = true; // Max braking
                } else {
                    // Floating in ground effect, hold attitude
                    board.targets.targetPitch = 5.0;
                }
            }
        }
        else if (phase === 'ORBIT'){
            board.targets.targetPitch = 0;
            board.targets.targetRoll = 0;
            board.targets.targetSpeed = 15000;
        }
    }

    manageConfiguration(board) {
        const t = board.telemetry;
        const c = board.controls;
        const phase = board.targets.phase;

        // Force Gear logic
        if (phase === 'TAKEOFF' || phase === 'LANDING' || phase === 'APPROACH' || t.isOnGround) {
            c.gear = true; // Keep gear down in critical phases
        } else if (t.agl > 500 && t.verticalSpeed > 100) {
            c.gear = false; // Retract in climb
        }

        // Flaps
        if (phase === 'TAKEOFF') c.flaps = 0.5;
        else if (phase === 'APPROACH' || phase === 'LANDING') c.flaps = 1.0;
        else if (phase === 'CRUISE') c.flaps = 0.0;
        else if (t.speed * 1.94 < 180) c.flaps = 0.2; // Auto maneuvering flaps
        else c.flaps = 0.0;
        
        // Brakes
        if (phase === 'LANDING' && t.isOnGround) c.brakes = true;
        else c.brakes = false;
        
        // Speedbrakes in steep descent
        if (phase === 'DESCENT' && t.speed * 1.94 > 280) c.brakes = true;
    }
}