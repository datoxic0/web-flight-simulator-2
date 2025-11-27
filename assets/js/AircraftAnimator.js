import * as THREE from 'three';

export class AircraftAnimator {
    constructor(plane) {
        this.plane = plane;
    }

    update(dt) {
        const plane = this.plane;
        
        // Propeller
        if (plane.propeller) {
            const rpm = 500 + (plane.throttle * 2500);
            plane.propeller.rotation.z -= (rpm * dt * 0.1);
        }

        // Afterburners
        if (plane.afterburners && plane.afterburners.length > 0) {
            const abVal = (plane.throttle > 0.9) ? (plane.throttle - 0.9) * 8.0 : 0;
            plane.afterburners.forEach(ab => {
                ab.material.opacity = abVal;
                ab.visible = abVal > 0.01;
                // Flicker
                if (ab.visible) ab.scale.setScalar(1.0 + Math.random() * 0.1);
            });
        }

        // Gear Animation
        plane.gearAnimState = THREE.MathUtils.lerp(plane.gearAnimState, plane.gearDown ? 1.0 : 0.0, dt * 2.0);
        if (plane.gearGroup) {
            plane.gearGroup.position.y = (1.0 - plane.gearAnimState) * 1.5;
            plane.gearGroup.visible = plane.gearAnimState > 0.01;
        }
        
        // Control Surfaces (Visual only, physics handled in Aerodynamics)
        // Could add visual aileron/elevator movement here if meshes were separated
    }
}