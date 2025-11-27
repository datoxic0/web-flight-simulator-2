import { Agent } from './Agent.js';

export class CaptainAgent extends Agent {
    constructor() { super("CPT. REYNOLDS", "COMMANDER", "agent-captain", "en-male"); }

    decide(board) {
        const t = board.telemetry;
        const p = board.targets.phase;
        
        // --- PHASE STATE MACHINE ---

        if (p === 'IDLE') {
            if (!t.isOnGround && t.agl > 50) {
                // We spawned in air or just took off manually
                this.transition(board, 'INITIAL_CLIMB', "Airborne. Establishing climb.");
            } else if (t.speed * 1.94 > 40 && t.isOnGround) {
                this.transition(board, 'TAKEOFF', "Takeoff roll active. V1.");
            }
        }
        else if (p === 'TAKEOFF') {
            // Commit to climb only when safe
            if (t.agl > 1000 && t.verticalSpeed > 500) {
                this.transition(board, 'INITIAL_CLIMB', "Positive climb. Gear Up.");
            }
        }
        else if (p === 'INITIAL_CLIMB') {
            if (t.altitude > 5000) {
                this.transition(board, 'CLIMB', "Passing 5000. Accelerating.");
            }
        }
        else if (p === 'CLIMB') {
            // Check if we reached target altitude (within 500ft)
            if (Math.abs(t.altitude - board.targets.targetAltitude) < 500) {
                this.transition(board, 'CRUISE', "Cruise altitude reached.");
            }
        }
        else if (p === 'CRUISE') {
            // Descent Trigger
            // Standard 3:1 Rule: 3 NM distance per 1000ft altitude loss
            const altToLose = t.altitude - (t.destElevation + 2000);
            const nmRequired = (altToLose / 1000) * 3;
            const distNM = t.distToDest / 1852;
            
            if (distNM < nmRequired + 5) { // 5nm buffer
                this.transition(board, 'DESCENT', "Top of Descent. Reducing power.");
            }
        }
        else if (p === 'DESCENT') {
            // Approach Trigger: 15NM out AND below 5000ft AGL
            const distNM = t.distToDest / 1852;
            if (distNM < 15 && t.agl < 5000) {
                this.transition(board, 'APPROACH', "Localizer captured. Configuring for landing.");
            }
        }
        else if (p === 'APPROACH') {
            // Landing Trigger: Crossing Threshold (50ft) or very close
            if (t.agl < 100 && t.distToDest < 1000) {
                this.transition(board, 'LANDING', "Threshold. Landing.");
            }
            // Go Around Logic: If we are too close but too high
            if (t.distToDest < 500 && t.agl > 300) {
                // Missed Approach
                board.targets.targetAltitude = t.altitude + 3000;
                this.transition(board, 'CLIMB', "Missed approach! Going around.");
            }
        }
        else if (p === 'LANDING') {
            if (t.isOnGround && t.speed < 40) {
                this.transition(board, 'IDLE', "Taxi speed. Welcome to destination.");
                board.controls.throttle = 0;
            }
        }
    }
    
    transition(board, newPhase, msg) {
        if (board.targets.phase !== newPhase) {
            board.targets.phase = newPhase;
            this.speakAI(board, msg, "Phase change.");
        }
    }
}