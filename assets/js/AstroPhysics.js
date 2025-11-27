import * as THREE from 'three';

export class AstroPhysics {
    constructor() {
        this.mass = 1000;
        this.inertia = new THREE.Vector3(1,1,1);
        this.maxThrust = 1000;
        this.GM = 3.986e14; 
        this.earthRadius = 6371000;
    }

    setConfig(params) {
        this.mass = params.mass;
        this.inertia = params.inertia;
        this.maxThrust = params.maxThrust;
    }

    compute(params) {
        const { velocity, quaternion, angularVel, throttle, inputState, altitude } = params;
        
        const forces = new THREE.Vector3(0, 0, 0);
        const moments = new THREE.Vector3(0, 0, 0);

        // 1. Gravity
        const r = altitude + this.earthRadius;
        const gForce = (this.GM * this.mass) / (r * r);
        forces.y -= gForce;

        // 2. Propulsion
        const thrust = this.maxThrust * throttle; 
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(quaternion);
        forces.add(forward.multiplyScalar(thrust));

        // 3. Reaction Control System (RCS)
        // Reduced power for finer control
        const rcsPower = this.inertia.x * 1.5; 
        
        if (Math.abs(inputState.pitch) > 0.01) moments.x += inputState.pitch * rcsPower;
        if (Math.abs(inputState.yaw) > 0.01)   moments.y += inputState.yaw * rcsPower;
        if (Math.abs(inputState.roll) > 0.01)  moments.z += inputState.roll * rcsPower;

        // SAS (Stability Augmentation) - HEAVY DAMPING
        // Increased from 2.0 to 5.0 to stop vibrations
        const damping = 5.0;
        moments.x -= angularVel.x * this.inertia.x * damping;
        moments.y -= angularVel.y * this.inertia.y * damping;
        moments.z -= angularVel.z * this.inertia.z * damping;

        return { forces, moments, alpha: 0, beta: 0, mach: velocity.length() / 300 };
    }
}


