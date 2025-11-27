import { Agent } from './Agent.js';

export class NavOfficer extends Agent {
    constructor() { super("LT. SULU", "NAV", "agent-nav", "en-female"); }

    steer(board) {
        const t = board.telemetry;
        const tg = board.targets;
        const phase = tg.phase;

        const toRad = Math.PI / 180;
        const toDeg = 180 / Math.PI;
        const R = 6371000; // Earth Radius (m)

        // Default: Fly directly to destination if no route logic applies
        let desiredHeading = t.bearingToDest; 
        
        const hasRoute = (t.routeStartLat !== 0 && t.routeEndLat !== 0);
        const isEnRoute = phase === 'CLIMB' || phase === 'CRUISE' || phase === 'DESCENT';

        if (hasRoute && isEnRoute) {
            // 1. Calculate Route Geometry
            const lat1 = t.routeStartLat * toRad;
            const lon1 = t.routeStartLon * toRad;
            const lat2 = t.routeEndLat * toRad;
            const lon2 = t.routeEndLon * toRad;
            
            // Plane Position
            const lat3 = t.lat * toRad;
            const lon3 = t.lon * toRad;

            // Calculate Course Heading (Great Circle Initial Bearing from Start)
            // This represents the "Ideal Path" vector at the start.
            // Note: On very long flights this shifts, but for sim scale it's a stable reference.
            const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
            const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
            let courseBearing = Math.atan2(y, x) * toDeg;
            courseBearing = (courseBearing + 360) % 360;

            // Calculate Cross Track Error (XTE)
            // Distance from point 3 to Great Circle defined by 1->2
            const dist13 = Math.acos(Math.sin(lat1)*Math.sin(lat3) + Math.cos(lat1)*Math.cos(lat3)*Math.cos(lon3-lon1));
            
            // Bearing from Start to Plane
            const y3 = Math.sin(lon3 - lon1) * Math.cos(lat3);
            const x3 = Math.cos(lat1) * Math.sin(lat3) - Math.sin(lat1) * Math.cos(lat3) * Math.cos(lon3 - lon1);
            let bearingToPlane = Math.atan2(y3, x3) * toDeg;
            
            // XTE in Meters
            // Formula: XTE = asin(sin(dist13) * sin(bearing13 - bearing12)) * R
            const angleDiff = (bearingToPlane - courseBearing) * toRad;
            const xte = Math.asin(Math.sin(dist13) * Math.sin(angleDiff)) * R;
            
            board.telemetry.crossTrackError = xte;

            // 2. Calculate Intercept Heading
            // If we are Right of course (Positive XTE), we must turn Left (Negative Intercept)
            // Max intercept angle: 45 degrees
            
            // Variable Gain: 
            // Far away (>2km): 45 deg intercept
            // Close (<500m): Shallow intercept to prevent weaving
            
            const maxIntercept = 45;
            const interceptGain = 0.02; // degrees per meter error
            
            let interceptAngle = -xte * interceptGain;
            interceptAngle = Math.max(-maxIntercept, Math.min(maxIntercept, interceptAngle));
            
            // We apply this intercept to the COURSE bearing, NOT the direct bearing.
            // This forces the plane to align with the path, not just the destination point.
            desiredHeading = courseBearing + interceptAngle;
            
            // 3. Arrival Logic override
            // If we are very close to destination (e.g. < 20NM), start blending towards Direct To
            // because the "Course Line" might miss the runway threshold if start point wasn't aligned.
            if (t.distToDest < 37000) { // 20NM
                 desiredHeading = t.bearingToDest;
            }
        }

        // --- TERMINAL PHASE (LOCALIZER) ---
        if (phase === 'APPROACH' || phase === 'LANDING') {
            const rwyHdg = t.runwayHeading;
            const distNM = t.distToDest / 1852;
            
            // Simple Localizer
            // Within 15NM, align with runway
            if (distNM < 15) {
                let angleDiff = desiredHeading - rwyHdg;
                // Normalize -180 to 180
                angleDiff = (angleDiff + 540) % 360 - 180; 
                
                // If we are roughly aligned, lock on
                if (Math.abs(angleDiff) < 60) {
                    // Simplified Approach: Just fly Direct To. 
                    // Real localizer requires calculating XTE relative to runway vector.
                    // For now, Direct To is stable enough for visual landing.
                    desiredHeading = t.bearingToDest;
                }
            }
        } 

        tg.targetHeading = (desiredHeading + 360) % 360;

        // --- ROLL COMMAND ---
        let error = tg.targetHeading - t.heading;
        // Normalize -180 to 180
        error = (error + 540) % 360 - 180;

        // Dynamic Bank Limiter
        let maxBank = 30; 
        if (t.altitude < 2000 && phase !== 'APPROACH') maxBank = 20;
        if (Math.abs(error) < 5) maxBank = 10; // Shallow bank for small corrections

        // Command Roll based on Heading Error
        // INVERTED LOGIC: 
        // Positive Error (Target > Heading) -> Turn Right.
        // Right Turn requires Right Bank (Negative Roll).
        // Therefore reqBank must be NEGATIVE of Error.
        
        let reqBank = -error * 2.0; 
        
        // Clamp
        tg.targetRoll = Math.max(-maxBank, Math.min(maxBank, reqBank));
        
        // Rudder coordination (Simple)
        board.controls.rudder = t.isOnGround ? 
            Math.max(-1, Math.min(1, error * 0.05)) : 0;
    }
}

