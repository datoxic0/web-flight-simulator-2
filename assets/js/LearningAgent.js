import { Agent } from './Agent.js';

export class LearningAgent extends Agent {
    constructor() { 
        super("CORTANA", "NEURAL NET", "agent-learning", "en-female"); 
        this.storageKey = 'wfs_neural_weights';
        this.lastSaveTime = 0;
        this.lastObserveTime = 0;
        this.lastCommentaryTime = 0; 
        
        // Cloud persistence
        this.cloudSaveInterval = 30000; // 30 seconds
        this.lastCloudSaveTime = 0;
        this.recordId = null;
    }

    async load(board) {
        // 1. Try Local Storage (Fast & Safe)
        try {
            const raw = localStorage.getItem(this.storageKey);
            if (raw) {
                const data = JSON.parse(raw);
                this.applyWeights(board, data);
            }
        } catch (e) {
            console.warn("Neural: Local load failed", e);
        }

        // 2. Cloud Load - DISABLED ON INIT FOR SECURITY/PRIVACY
        // We only connect to user profile when explicitly requested to save/load.
        // this.loadFromCloud(board); 
    }

    async loadFromCloud(board) {
        try {
            // Access global game instance to find multiplayer room
            const room = window.game?.multiplayer?.room;
            if (!room) {
                // Retry if multiplayer isn't ready yet
                setTimeout(() => this.loadFromCloud(board), 2000);
                return;
            }

            // Fetch current user to ensure we only load our own record
            let currentUser = null;
            try {
                if (window.websim && window.websim.getCurrentUser) {
                    currentUser = await window.websim.getCurrentUser();
                }
            } catch(e) { console.warn("User fetch error", e); }

            let records = [];
            if (currentUser && currentUser.username) {
                // Filter specifically for this user's records
                records = await room.collection('neural_profile').filter({ username: currentUser.username }).getList();
            }
            
            if (records && records.length > 0) {
                // Use the most recent record
                const data = records[0];
                this.recordId = data.id;
                this.applyWeights(board, data);
                
                // Pass flight state to Game if available
                if (data.lastFlightState && window.game) {
                    window.game.availableSaveData = data.lastFlightState;
                    window.dispatchEvent(new CustomEvent('save-found'));
                }

                this.speakAI(board, `Cloud memory synced. ${data.samples} flight vectors restored.`, "You are Cortana. Confirm cloud synchronization.");
            } else {
                // Reset ID if no record found for this user
                this.recordId = null;
                this.say(board, "No cloud profile found. Starting fresh neural matrix.");
            }
        } catch (e) {
            console.warn("Neural: Cloud sync failed", e);
        }
    }

    applyWeights(board, data) {
        if (!board.learning) return;
        if (data.aggression !== undefined) board.learning.aggression = data.aggression;
        if (data.smoothness !== undefined) board.learning.smoothness = data.smoothness;
        if (data.preferredBankAngle !== undefined) board.learning.preferredBankAngle = data.preferredBankAngle;
        if (data.samples !== undefined) board.learning.samples = data.samples;
    }

    save(board) {
        const now = Date.now();
        
        // Local Save (Frequent)
        if (now - this.lastSaveTime > 5000) {
            try {
                const l = board.learning;
                const data = {
                    aggression: l.aggression,
                    smoothness: l.smoothness,
                    preferredBankAngle: l.preferredBankAngle,
                    samples: l.samples
                };
                localStorage.setItem(this.storageKey, JSON.stringify(data));
                this.lastSaveTime = now;
            } catch (e) {}
        }

        // Cloud Save (Throttled)
        if (now - this.lastCloudSaveTime > this.cloudSaveInterval) {
            this.saveToCloud(board);
            this.lastCloudSaveTime = now;
        }
    }

    async saveToCloud(board, manual = false) {
        const room = window.game?.multiplayer?.room;
        if (!room) return;

        const l = board.learning;
        const t = board.telemetry;
        
        // Capture Flight State for Persistence
        const flightState = {
            lat: t.lat || (window.game?.world?.coords?.worldPositionToLatLon(window.game.plane.mesh.position.x, window.game.plane.mesh.position.z).lat),
            lon: t.lon || (window.game?.world?.coords?.worldPositionToLatLon(window.game.plane.mesh.position.x, window.game.plane.mesh.position.z).lon),
            alt: t.altitude,
            heading: t.heading,
            speed: t.speed,
            throttle: board.controls.throttle,
            fuel: 100, // Placeholder
            aircraft: window.game?.selectedAircraftId || 'fighter'
        };

        const payload = {
            aggression: l.aggression,
            smoothness: l.smoothness,
            preferredBankAngle: l.preferredBankAngle,
            samples: l.samples,
            lastFlightState: flightState
        };

        try {
            if (this.recordId) {
                await room.collection('neural_profile').update(this.recordId, payload);
            } else {
                const rec = await room.collection('neural_profile').create(payload);
                this.recordId = rec.id;
            }
            
            if (manual && window.game && window.game.plane) {
                window.game.plane.flashMessage("FLIGHT & NEURAL DATA SAVED");
            }
        } catch (e) {
            // Silent fail to avoid log spam
            console.warn("Cloud Save Error", e);
            // If update fails (e.g. permission error or record deleted), clear ID to force creation next time
            if (this.recordId) this.recordId = null;
        }
    }

    observe(board, manualInput) {
        if (!manualInput) return;
        if (!board || !board.learning) return;

        const t = board.telemetry;
        const pi = board.pilotInput;
        const l = board.learning;

        l.samples++;

        // Stick Deflection Analysis
        const stickMag = Math.sqrt(pi.pitch*pi.pitch + pi.roll*pi.roll);
        const gForce = Math.abs(1 + (t.pitchRate * 0.1)); 
        const rollRate = Math.abs(t.rollRate);

        let currentIntensity = 1.0;
        if (stickMag > 0.5) currentIntensity += 0.2;
        if (stickMag > 0.9) currentIntensity += 0.5;
        if (gForce > 1.5) currentIntensity += 0.5;
        if (gForce > 3.0) currentIntensity += 1.0;
        if (rollRate > 60) currentIntensity += 0.5;

        // Moving Average Update
        const alpha = 0.005; // Slow adaptation
        l.aggression = (l.aggression * (1 - alpha)) + (currentIntensity * alpha);
        l.aggression = Math.max(0.8, Math.min(3.0, l.aggression));

        // Learn Bank Angle Preference
        const currentBank = Math.abs(t.roll);
        if (currentBank > l.preferredBankAngle) {
            // If pilot banks harder, learn it
            l.preferredBankAngle = (l.preferredBankAngle * 0.95) + (currentBank * 0.05);
        } else {
            // Slowly decay if pilot is flying gentle
            if (l.preferredBankAngle > 30) l.preferredBankAngle -= 0.002;
        }
        l.preferredBankAngle = Math.min(85, Math.max(15, l.preferredBankAngle));

        // Save trigger
        if (l.samples % 100 === 0) {
            this.save(board);
        }
        
        // Commentary (Reduced frequency)
        const now = Date.now();
        if (now - this.lastCommentaryTime > 15000) { // 15 seconds cooldown
            this.lastCommentaryTime = now;
            const style = l.aggression > 1.5 ? "aggressive" : "calculated";
            // Only speak if something interesting happened
            if (stickMag > 0.3 || rollRate > 20) {
                 // Construct physics-aware context for the LLM
                 const context = `
                    Pilot input intensity: ${(stickMag*100).toFixed(0)}%. 
                    Roll rate: ${rollRate.toFixed(1)} deg/s. 
                    G-Force: ${gForce.toFixed(1)}. 
                    Learning Matrix: ${l.samples} samples collected.
                    Current Style: ${style}.
                    Critique this input.
                 `;
                 
                 this.speakAI(board, context, "You are Cortana. You are analyzing flight data to improve the neural matrix. Acknowledge the pilot's input style briefly.");
            }
        }
    }

    critique(board) {
        const l = board.learning;
        
        let profile = "STANDARD";
        if (l.aggression > 1.8) profile = "COMBAT / HIGH-G";
        else if (l.aggression > 1.3) profile = "SPORT / DYNAMIC";
        else if (l.aggression < 0.9) profile = "CIVILIAN / STABLE";
        
        this.speakAI(board, `Control returned. Profile: ${profile}.`, "You are Cortana. Brief handover.");
        this.save(board); // Force save on disengage
    }
}