import { Agent } from './Agent.js';

export class SafetyModerator extends Agent {
    constructor() { super("HAL-9000", "SAFETY", "agent-safety", "en-male"); }

    veto(board) {
        const t = board.telemetry;
        const c = board.controls;
        const tg = board.targets;
        const phase = tg.phase;

        // 1. TERRAIN AVOIDANCE (EGPWS)
        // INHIBIT during intentional landing phases to prevent "PULL UP" during flare
        const landingInhibit = (phase === 'APPROACH' || phase === 'LANDING') && t.distToDest < 5000;
        
        if (!landingInhibit) {
            const descentRateAbs = -t.verticalSpeed;
            const sinkLimit = 1500 + (t.agl * 1.5); 
            
            let danger = false;
            
            // Mode 1: Excessive Sink
            if (descentRateAbs > sinkLimit && t.agl < 2000) danger = true;
            
            // Mode 2: Terrain Closure (Look ahead)
            if (t.terrainAhead > t.altitude && t.distToDest > 5000) danger = true;

            if (danger) {
                // EMERGENCY PULL UP
                tg.targetPitch = 20; 
                tg.targetRoll = 0;
                c.throttle = 1.0;
                c.brakes = false;
                
                const now = Date.now();
                if (!this.lastTerrMsg || now - this.lastTerrMsg > 3000) { 
                    this.say(board, `EGPWS: TERRAIN! PULL UP!`);
                    this.lastTerrMsg = now;
                }
                return; // VETO
            }
        }

        // 2. STALL PROTECTION
        if (!t.isOnGround && Math.abs(t.alpha) > 20 && phase !== 'LANDING') {
            c.throttle = 1.0;
            tg.targetPitch = -2.0; // Lower nose
            return;
        }

        // 3. GEAR SAFETY - PREVENT PREMATURE RETRACTION
        // The user complained about gear retracting on ground.
        // We FORCE gear down if we are on ground or very low and slow.
        if (t.isOnGround || (t.agl < 50 && t.verticalSpeed < 100)) {
            c.gear = true;
        }
        
        // 4. BANK ANGLE LIMIT
        if (t.agl < 500 && Math.abs(tg.targetRoll) > 30) {
            tg.targetRoll = Math.sign(tg.targetRoll) * 30;
        }
    }
}