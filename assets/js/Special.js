import * as THREE from 'three';
import { createGear } from './Gear.js';

export function buildA10(mesh, mats) {
    // Warthog
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 12, 16), mats.body);
    fuselage.rotation.x = -Math.PI/2;

    // Straight Wings
    const wingGeo = new THREE.BoxGeometry(16, 0.3, 2.5);
    const wing = new THREE.Mesh(wingGeo, mats.body);
    wing.position.set(0, -0.5, 1);

    // Tail Engines
    const nacGeo = new THREE.CylinderGeometry(0.8, 0.8, 3.0, 16);
    nacGeo.rotateX(Math.PI/2);
    const nacL = new THREE.Mesh(nacGeo, mats.body);
    nacL.position.set(2.5, 1.5, 4);
    const nacR = nacL.clone();
    nacR.position.set(-2.5, 1.5, 4);

    // H-Tail
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(5, 0.2, 1.5), mats.body);
    hStab.position.set(0, 0.5, 6);
    const vStabL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2, 1.5), mats.body);
    vStabL.position.set(2.5, 1.5, 6);
    const vStabR = vStabL.clone();
    vStabR.position.set(-2.5, 1.5, 6);

    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2), mats.dark);
    gun.rotation.x = -Math.PI/2;
    gun.position.set(0, -0.8, -6.5);

    const gear = createGear(mats.dark, 1.5, -1.8, -3, 2);

    mesh.add(fuselage, wing, nacL, nacR, hStab, vStabL, vStabR, gun, gear);
    return { gearGroup: gear, cockpitViewPosition: new THREE.Vector3(0, 0.8, -3.0) };
}

export function buildU2(mesh, mats) {
    // Dragon Lady (Black Glider)
    const mat = mats.stealth;
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 14, 16), mat);
    fuselage.rotation.x = -Math.PI/2;

    // Huge Wings
    const wingGeo = new THREE.BoxGeometry(24, 0.15, 2.0);
    const wing = new THREE.Mesh(wingGeo, mat);
    wing.position.set(0, 0, 1);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.5, 2), mat);
    tail.position.set(0, 1.5, 6);
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 1), mat);
    hStab.position.set(0, 0.5, 6);

    // Bicycle Gear
    const gear = createGear(mats.dark, 1.5, -1.5, -2, 2);

    mesh.add(fuselage, wing, tail, hStab, gear);
    return { gearGroup: gear, cockpitViewPosition: new THREE.Vector3(0, 0.5, -5.0) };
}