import * as THREE from 'three';
import { createGear } from './Gear.js';

export function buildBomber(mesh, mats) {
    // B-2 Spirit
    const mat = mats.stealth;
    
    // Flying Wing Main Body
    const shape = new THREE.Shape();
    // Complex jagged W shape approximation
    shape.moveTo(0, -10); // Nose
    shape.lineTo(25, 10); // Wingtip
    shape.lineTo(25, 15); // Wingtip trailing
    shape.lineTo(15, 8); // Sawtooth
    shape.lineTo(10, 12); // Sawtooth
    shape.lineTo(0, 5); // Center tail
    shape.lineTo(-10, 12);
    shape.lineTo(-15, 8);
    shape.lineTo(-25, 15);
    shape.lineTo(-25, 10);
    shape.lineTo(0, -10);
    
    const geo = new THREE.ExtrudeGeometry(shape, {depth: 2.5, bevelEnabled:true, bevelSize:0.5, bevelThickness:0.5});
    // Flatten it
    geo.center(); 
    const wing = new THREE.Mesh(geo, mat);
    wing.scale.set(1, 1, 0.15); // Very flat
    wing.rotation.x = -Math.PI/2;
    wing.rotation.z = Math.PI; // Nose forward
    
    // Cockpit humps
    const hump1 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 16, 0, Math.PI*2, 0, Math.PI/2), mat);
    hump1.scale.set(1, 0.4, 2);
    hump1.position.set(0, 0.5, -3);
    
    const windows = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5), mats.glass);
    windows.position.set(0, 0.8, -4);
    windows.rotation.x = -0.5;
    
    // Engine intakes (Top mounted)
    const intakeGeo = new THREE.BoxGeometry(2, 0.5, 2);
    const intL = new THREE.Mesh(intakeGeo, mats.dark);
    intL.position.set(3, 0.5, -1);
    const intR = intL.clone(); 
    intR.position.set(-3, 0.5, -1);
    
    // Gear
    const gear = createGear(mats.dark, 2.0, -2.0, -3, 3);
    
    mesh.add(wing, hump1, windows, intL, intR, gear);
    
    return {
        gearGroup: gear,
        cockpitViewPosition: new THREE.Vector3(0, 1.0, -4.0)
    };
}