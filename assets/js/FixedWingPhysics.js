import * as THREE from 'three';

export class FixedWingPhysics {
    constructor(atmosphere) {
        this.atmosphere = atmosphere;
        // Defaults
        this.mass = 1000;
        this.wingArea = 20;
        this.aspectRatio = 5;
        this.maxThrustSL = 1000;
        this.inertia = new THREE.Vector3(1,1,1);
        this.category = 'FIXED_WING';
        this.efficiencyFactor = 0.8;
        
        // Stability derivatives (placeholders)
        this.Cm_alpha = -0.5;
        this.Cm_q = -15.0;
        this.Cl_p = -10.0;
        this.Cn_r = -8.0;
        this.Cn_beta = 0.1;
        
        this.elevatorPower = 1.2;
        this.aileronPower = 1.2;
        this.rudderPower = 1.0;
        this.supersonic = false; // Optimizations for high speed
    }

    setConfig(params) {
        this.mass = params.mass;
        this.wingArea = params.wingArea;
        this.aspectRatio = params.aspectRatio;
        this.maxThrustSL = params.maxThrust;
        this.inertia = params.inertia;
        this.category = params.category;
        this.supersonic = params.supersonic || false; // New Flag
        
        // Calculate derivatives based on responsiveness
        const r = params.responsiveness || { pitch: 1, roll: 1, yaw: 1 };
        this.Cm_alpha = -0.5 * r.pitch; 
        this.Cm_q = -15.0 / r.pitch;    
        this.Cl_p = -10.0 / r.roll;     
        this.Cn_r = -8.0 / r.yaw;       
        this.Cn_beta = 0.1 * r.yaw;     

        this.elevatorPower = 1.2 * r.pitch;
        this.aileronPower = 1.2 * r.roll;
        this.rudderPower = 1.0 * r.yaw;
    }

    compute(params) {
        const { velocity, quaternion, angularVel, throttle, flapsAmount, gearDown, brake, altitude, inputState, agl } = params;
        
        const forces = new THREE.Vector3(0, -9.81 * this.mass, 0);
        const moments = new THREE.Vector3(0, 0, 0);
        
        const speed = velocity.length();
        
        // 1. Atmosphere & Mach
        const atmos = this.atmosphere.getAt(altitude);
        const safeSpeed = Math.max(1.0, speed);
        const mach = speed / atmos.a;
        const q = 0.5 * atmos.rho * speed * speed; // Dynamic Pressure
        
        // 2. Body Frame Velocities
        const invQuat = quaternion.clone().invert();
        const vBody = velocity.clone().applyQuaternion(invQuat);
        
        // Alpha & Beta
        const alpha = (speed > 1.0) ? Math.atan2(-vBody.y, -vBody.z) : 0;
        const beta = (speed > 1.0) ? Math.asin(Math.max(-1, Math.min(1, vBody.x / speed))) : 0;

        // 3. Lift
        const alphaDeg = THREE.MathUtils.radToDeg(alpha);
        let CL = 0;
        const liftSlope = 0.11; 
        
        // Stall logic with supersonic relaxation (delta wings stall later/softer)
        const stallAngle = this.supersonic ? 30 : 20;
        
        if (Math.abs(alphaDeg) < stallAngle) {
            CL = liftSlope * alphaDeg;
        } else {
            const stallFactor = Math.exp(-(Math.abs(alphaDeg) - stallAngle) * 0.1);
            CL = liftSlope * stallAngle * Math.sign(alphaDeg) * stallFactor;
        }
        
        CL += flapsAmount * 0.5;
        
        // Ground Effect
        let groundEffect = 1.0;
        if (agl < 50 && agl > 0) {
            groundEffect = 1.0 + (0.5 * Math.pow((50 - agl) / 50, 2));
        }
        CL *= groundEffect;

        const lift = CL * q * this.wingArea;
        const liftDir = new THREE.Vector3(0, 1, 0).applyQuaternion(quaternion);
        forces.add(liftDir.multiplyScalar(lift));

        // 4. Drag
        let CD0 = 0.02; 
        if (gearDown > 0.1) CD0 += 0.02 * gearDown;
        if (flapsAmount > 0) CD0 += 0.03 * flapsAmount;
        if (brake) CD0 += 0.05; 

        // Induced Drag
        const geDragFactor = (agl < 50 && agl > 0) ? (agl / 50) : 1.0;
        const k = 1.0 / (Math.PI * this.aspectRatio * this.efficiencyFactor);
        const CDi = k * CL * CL * Math.max(0.4, geDragFactor);

        // Wave Drag (Compressibility)
        let CDwave = 0;
        if (mach > 0.85) {
            if (this.supersonic) {
                // Delta wing / Area ruled aircraft handle Mach better
                // Peak drag at Mach 1.0, then reduces or stabilizes
                if (mach < 1.2) {
                    CDwave = 0.04 * Math.sin((mach - 0.85) * Math.PI); // Smaller peak
                } else {
                    CDwave = 0.02; // Low supersonic drag
                }
            } else {
                // Conventional wing hits a wall
                CDwave = (mach < 1.5) ? 0.5 * Math.pow((mach - 0.85), 2) : 0.3;
            }
        }

        const CD = CD0 + CDi + CDwave;
        const drag = CD * q * this.wingArea;
        
        if (speed > 0.1) {
            const dragDir = velocity.clone().normalize().negate();
            forces.add(dragDir.multiplyScalar(drag));
        }

        // 5. Thrust
        const rho0 = 1.225;
        const densityRatio = atmos.rho / rho0;
        
        // Improved Thrust Physics for easier takeoff
        // SIGNIFICANTLY Boosted low speed/static thrust to overcome friction and high altitude density loss
        let thrustFactor = Math.pow(densityRatio, 0.5); // Less penalty for altitude
        
        if (this.supersonic) {
            const ramRecovery = 1.0 + (mach * mach * 0.5); 
            thrustFactor = densityRatio * ramRecovery; 
            if (altitude > 15000 && thrustFactor < 0.4) thrustFactor = 0.4;
        }
        
        // Boost low speed thrust massively for gameplay (2.0x -> 1.5x taper)
        // This ensures planes actually move on the runway
        if (speed < 100) {
            const lowSpeedBoost = 2.0 - (speed / 100); 
            thrustFactor *= Math.max(1.0, lowSpeedBoost);
        }

        let thrust = this.maxThrustSL * throttle * thrustFactor;
        
        // Afterburner boost logic
        if (this.supersonic && throttle > 0.95) {
             thrust *= 1.5; // Stronger Reheat
        }

        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(quaternion);
        forces.add(forward.multiplyScalar(thrust));

        // 6. Moments
        const dynScale = Math.min(1.0, Math.max(0.2, speed / 50.0)); 

        // Pitch
        moments.x += this.Cm_alpha * alpha * q * this.wingArea * this.aspectRatio;
        moments.x += this.Cm_q * angularVel.x * q * this.wingArea * (1.0/safeSpeed);
        moments.x += inputState.pitch * this.elevatorPower * q * this.wingArea * dynScale;

        // Fake Prop Wash / Thrust Vectoring for Pitch at low speed
        if (speed < 100) {
            // Increased authority for rotation (Vr)
            const powerAuth = Math.max(0.4, throttle); 
            moments.x += inputState.pitch * this.maxThrustSL * powerAuth * 8.0; // Doubled rotation power
        }

        // Yaw
        moments.y += this.Cn_beta * -beta * q * this.wingArea * this.aspectRatio;
        moments.y += this.Cn_r * angularVel.y * q * this.wingArea * (1.0/safeSpeed);
        moments.y += inputState.yaw * this.rudderPower * q * this.wingArea * dynScale;
        
        // GROUND STEERING LOGIC
        // Unified Steering: Allow both Q/E (Yaw) AND A/D (Roll) to steer on ground for ease of use
        if (agl < 10.0 && speed < 120) {
             const steeringInput = inputState.yaw + inputState.roll; // Combine inputs
             
             // HYDRAULIC NOSEWHEEL STEERING
             const noseWheelEffect = 10000.0 * this.mass * 0.1; // Stronger steering
             const speedScaling = Math.max(0.1, 1.0 - (speed / 80.0));
             
             if (Math.abs(steeringInput) > 0.01) {
                 moments.y += steeringInput * noseWheelEffect * speedScaling;
             }
        }

        // Roll
        moments.z += this.Cl_p * angularVel.z * q * this.wingArea * this.aspectRatio * (1.0/safeSpeed);
        moments.z += inputState.roll * this.aileronPower * q * this.wingArea * dynScale;

        return { forces, moments, alpha, beta, mach };
    }
}


