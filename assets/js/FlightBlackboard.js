export class FlightBlackboard {
    constructor() {
        // SENSOR DATA (READ ONLY for Agents)
        this.telemetry = {
            altitude: 0, agl: 0, speed: 0, verticalSpeed: 0,
            heading: 0, pitch: 0, roll: 0, alpha: 0, // Added alpha
            pitchRate: 0, rollRate: 0, yawRate: 0,
            isOnGround: true,
            isGroundVehicle: false, // New Flag
            lat: 0, lon: 0,
            distToDest: 0,
            totalDist: 0,
            destElevation: 0,
            runwayHeading: 0,
            bearingToDest: 0,
            destName: "Unknown",
            depName: "Unknown",
            // Advanced Navigation Context
            routeStartLat: 0, routeStartLon: 0,
            routeEndLat: 0, routeEndLon: 0,
            crossTrackError: 0, // Positive = Right of course, Negative = Left
            terrainAhead: 0, // Elevation 5km ahead
            terrainGradient: 0 // Slope ahead
        };

        // AIRCRAFT CONTEXT (Capabilities)
        this.aircraftInfo = {
            id: 'unknown',
            type: 'GENERIC',
            category: 'FIXED_WING', // CRITICAL: Determines AI logic path
            maxSpeed: 500,
            ceiling: 40000,
            maneuverability: 1.0
        };

        // PILOT INPUTS (For Learning)
        this.pilotInput = {
            pitch: 0,
            roll: 0,
            yaw: 0,
            throttle: 0
        };

        // INTENTIONS (Voted on by Agents)
        this.targets = {
            phase: 'IDLE',
            targetSpeed: 0,
            targetAltitude: 5000,
            targetHeading: 0,
            targetPitch: 0,
            targetRoll: 0
        };

        // CONTROL STATE (For PID Integrals)
        this.pid = {
            pitchIntegral: 0,
            rollIntegral: 0,
            lastTime: 0
        };

        // MACHINE LEARNING MEMORY (Persistent across session)
        this.learning = {
            samples: 0,
            aggression: 1.0, // 1.0 = Standard, >1 = Sport/Military
            smoothness: 0.5,
            preferredBankAngle: 25,
            adaptationRate: 0.1
        };

        // OUTPUTS (Executed by Servo Controllers)
        this.controls = {
            throttle: 0,
            elevator: 0,
            aileron: 0,
            rudder: 0,
            flaps: 0,
            gear: true,
            brakes: false
        };
        
        this.dialogue = []; // Chat history
        this.lastSpeakerTime = {}; // Throttle chattiness
    }

    addDialogue(agent, message, type = 'info'){
        if (!agent || !message) return;
        
        // Smart De-Duplication
        const name = agent.name || 'Unknown';
        const templateKey = `${name}:${message.replace(/[0-9.-]/g, '#')}`;
        const now = Date.now();
        
        if (this.lastSpeakerTime[templateKey] && now - this.lastSpeakerTime[templateKey] < 5000) return;
        this.lastSpeakerTime[templateKey] = now;

        const time = new Date().toLocaleTimeString('en-US', { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit"});
        
        this.dialogue.push({ 
            time, 
            agentName: name, 
            agentRole: agent.role || 'SYSTEM',
            agentClass: agent.cssClass || 'agent-generic',
            message 
        });
        
        // Keep log clean
        if (this.dialogue.length > 50) this.dialogue.shift();
    }
}