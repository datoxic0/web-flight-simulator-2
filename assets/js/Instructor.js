import { Euler, MathUtils } from 'three';

export class Instructor {
    constructor(game) {
        this.game = game;
        this.speaking = false;
        this.enabled = true;
        this.lastAltitude = 0;
        
        // Increased backoff to prevent 429 API errors
        this.errorBackoff = 0;
        this.lastErrorTime = 0;

        this.hasTakenOff = false;
        this.gearWarned = false;
        this.bankWarned = false;
        this.stallWarned = false;

        setTimeout(() => this.speak("Systems initialized."), 4000);
    }

    async speak(text, priority = false) {
        if (!this.enabled) return;
        
        // Route through Audio Manager Queue for consistency if available
        if (this.game.audio && this.game.audio.speak) {
            this.game.audio.speak(text, "en-male");
            return;
        }

        // Check backoff
        if (Date.now() < this.errorBackoff) return;
        
        if (this.speaking && !priority) return; 

        this.speaking = true;
        try {
            await window.websim.textToSpeech({
                text: text,
                voice: "en-male"
            });
            this.errorBackoff = 0; // Success reset
        } catch(e) {
            // 20s backoff on failure to clear rate limits
            this.errorBackoff = Date.now() + 20000; 
            console.warn("Instructor TTS throttled.");
        } finally {
            setTimeout(() => this.speaking = false, 2000);
        }
    }

    update(dt) {
        if (!this.game.plane || !this.game.plane.mesh) return;

        const plane = this.game.plane;
        const speed = plane.velocity.length(); 
        const alt = plane.mesh.position.y;
        
        const terrainH = (this.game.world && this.game.world.getTerrainHeight) ? 
            this.game.world.getTerrainHeight(plane.mesh.position.x, plane.mesh.position.z) : 0;
            
        const agl = alt - terrainH;
        const verticalSpeed = (alt - this.lastAltitude) / dt;
        this.lastAltitude = alt;
        const knots = speed * 1.94;

        // 1. Takeoff
        if (!this.hasTakenOff && this.game.onGround) {
            if (knots > 140) {
                this.speak("Rotate.", true);
                this.hasTakenOff = true; 
            }
        }

        // 2. Gear
        if (agl > 500 && plane.gearDown && !this.gearWarned && verticalSpeed > 10) {
            this.speak("Gear up.");
            this.gearWarned = true;
        }

        // 3. Bank Angle
        const euler = new Euler().setFromQuaternion(plane.mesh.quaternion, 'YXZ');
        const bankDeg = Math.abs(MathUtils.radToDeg(euler.z));
        if (bankDeg > 65 && !this.bankWarned) {
            this.speak("Bank angle!", true);
            this.bankWarned = true;
            setTimeout(() => this.bankWarned = false, 10000); // Slower repeat
        }

        // 4. Stall
        if (agl > 100 && knots < 110 && knots > 30 && !this.stallWarned && !this.game.onGround) {
            this.speak("Stall warning.", true);
            this.stallWarned = true;
            setTimeout(() => this.stallWarned = false, 10000);
        }

        // 5. Terrain (Only very critical)
        if (agl < 300 && verticalSpeed < -30 && !this.game.onGround) {
            this.speak("Pull up.", true);
        }
    }
}