export class ServoController {
    update(board, dt) {
        const t = board.telemetry;
        const tg = board.targets;
        const c = board.controls;
        const pid = board.pid;
        const phase = tg.phase;

        // --- THROTTLE CONTROLLER ---
        if (phase === 'TAKEOFF') {
            // TO/GA Mode: Full power blindly
            c.throttle = 1.0;
        }
        else if (board.isSpeedLocked || board.mode === 'AUTO') {
            const speedErr = tg.targetSpeed - (t.speed * 1.94); // Convert m/s to kts for error calc
            
            // Aggressive PI Controller
            const Kp = 0.02;
            const Ki = 0.01;
            
            if (!pid.throttleIntegral) pid.throttleIntegral = 0;
            pid.throttleIntegral += speedErr * dt;
            pid.throttleIntegral = Math.max(-0.5, Math.min(0.5, pid.throttleIntegral));
            
            // Feed forward (base throttle for cruise) + Error
            let output = 0.5 + (speedErr * Kp) + pid.throttleIntegral;
            
            c.throttle = Math.max(0, Math.min(1, output));
        }

        // --- SURFACE CONTROLLERS (PID) ---
        // PITCH
        const pitchErr = tg.targetPitch - t.pitch;
        const Kp_pit = 0.1; 
        const Kd_pit = 0.05; 
        
        c.elevator = (pitchErr * Kp_pit) - (t.pitchRate * Kd_pit);
        
        // Clamp elevator
        c.elevator = Math.max(-1, Math.min(1, c.elevator));

        // ROLL
        const rollErr = tg.targetRoll - t.roll;
        const Kp_roll = 0.05; 
        const Kd_roll = 0.05; 
        
        c.aileron = (rollErr * Kp_roll) - (t.rollRate * Kd_roll);
        c.aileron = Math.max(-1, Math.min(1, c.aileron));

        // RUDDER (Coordination + Taxi)
        if (t.isOnGround) {
            // Nosewheel steering via Heading Error
            let hdgErr = tg.targetHeading - t.heading;
            hdgErr = (hdgErr + 540) % 360 - 180;
            c.rudder = Math.max(-1, Math.min(1, -hdgErr * 0.1));
        } else {
            // Yaw Damper
            c.rudder = -t.yawRate * 0.2;
        }
    }
}