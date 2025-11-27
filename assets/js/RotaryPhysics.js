import * as THREE from 'three';

export class RotaryPhysics {
    constructor() {
        this.mass = 1000;
        this.inertia = new THREE.Vector3(1,1,1);
        this.maxThrustSL = 1000;
        this.wingArea = 50;
    }

    setConfig(params) {
        this.mass = params.mass;
        this.inertia = params.inertia;
        this.maxThrustSL = params.maxThrust;
        this.wingArea = params.wingArea;
    }

    compute(params) {
        const { velocity, quaternion, angularVel, throttle, inputState, agl } = params;
        
        const forces = new THREE.Vector3(0, -9.81 * this.mass, 0);
        const moments = new THREE.Vector3(0, 0, 0);

        // 1. Collective Control (Lift)
        let collective = Math.max(0, throttle);
        
        // Ground Effect (IGE)
        let groundEffect = 1.0;
        const height = agl !== undefined ? agl : 50;
        if (height < 20) {
            groundEffect = 1.0 + (0.4 * Math.pow((20 - height)/20, 2));
        }

        // Translational Lift (ETL)
        const speed = velocity.length();
        let transLift = 1.0;
        if (speed > 5) {
            transLift = 1.0 + Math.min(0.6, (speed - 5) / 20.0);
        }

        const thrustMag = this.maxThrustSL * collective * groundEffect * transLift;

        // 2. Cyclic Control (Thrust Vectoring)
        const maxTilt = 0.35; // ~20 degrees max tilt
        const tiltPitch = inputState.pitch * maxTilt;
        const tiltRoll = inputState.roll * maxTilt; 

        const rotorVec = new THREE.Vector3(0, 1, 0);
        rotorVec.applyAxisAngle(new THREE.Vector3(1, 0, 0), tiltPitch);
        rotorVec.applyAxisAngle(new THREE.Vector3(0, 0, 1), tiltRoll);

        const thrustDir = rotorVec.applyQuaternion(quaternion);
        forces.add(thrustDir.multiplyScalar(thrustMag));

        // 3. Drag
        if (speed > 0.1) {
            const dragDir = velocity.clone().normalize().negate();
            const dragMag = 0.5 * 1.225 * speed * speed * (this.wingArea * 0.04); 
            forces.add(dragDir.multiplyScalar(dragMag));
        }

        // 4. Moments & Torque
        moments.x += inputState.pitch * this.inertia.x * 4.0;
        moments.z += inputState.roll * this.inertia.z * 4.0;
        const mainTorque = thrustMag * 3.0; 
        moments.y -= mainTorque;

        // Anti-Torque Pedals
        const pedalInput = inputState.yaw;
        let trimTorque = 0;
        if (Math.abs(pedalInput) < 0.05) {
            trimTorque = mainTorque * 0.85;
        }
        const tailForce = (pedalInput * mainTorque * 2.5) + trimTorque;
        moments.y += tailForce;

        // Stability Damping
        moments.x -= angularVel.x * this.inertia.x * 3.0;
        moments.y -= angularVel.y * this.inertia.y * 5.0;
        moments.z -= angularVel.z * this.inertia.z * 3.0;

        return { forces, moments, alpha: 0, beta: 0, mach: 0 };
    }
}


