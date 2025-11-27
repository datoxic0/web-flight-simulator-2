import * as THREE from 'three';
import { createGear } from './Gear.js';

export function buildTrainer(mesh, mats) {
    // Cessna 172 Style (High Wing)
    const fuselageGeo = new THREE.BoxGeometry(1.2, 1.4, 8);
    const pos = fuselageGeo.attributes.position;
    for(let i=0; i<pos.count; i++) {
        if(pos.getZ(i) > 0) { 
             pos.setX(i, pos.getX(i) * 0.4);
             pos.setY(i, pos.getY(i) * 0.4);
        }
    }
    fuselageGeo.computeVertexNormals();
    const fuselage = new THREE.Mesh(fuselageGeo, mats.body);

    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.2, 1.5, 16), mats.body);
    nose.rotation.x = -Math.PI/2;
    nose.position.z = -4.75;

    const wingGeo = new THREE.BoxGeometry(11, 0.2, 2.5);
    const wing = new THREE.Mesh(wingGeo, mats.body);
    wing.position.set(0, 0.7, -1);

    const strutGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.5);
    const strutL = new THREE.Mesh(strutGeo, mats.dark);
    strutL.position.set(2, -0.2, -1);
    strutL.rotation.z = -0.6;
    const strutR = new THREE.Mesh(strutGeo, mats.dark);
    strutR.position.set(-2, -0.2, -1);
    strutR.rotation.z = 0.6;

    const vStab = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 1), mats.body);
    vStab.position.set(0, 1.0, 3.5);
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.1, 1), mats.body);
    hStab.position.set(0, 0.3, 3.5);

    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 16), mats.dark);
    spinner.rotation.x = Math.PI/2;
    spinner.position.z = -5.6;

    const bladeGeo = new THREE.BoxGeometry(2.2, 0.15, 0.05);
    const blade = new THREE.Mesh(bladeGeo, mats.prop);
    blade.position.z = -5.5;

    const gear = createGear(mats.dark, 1.0, -1.0, -3.5, 0);

    const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8), mats.glass);
    windshield.position.set(0, 0.6, -3.8);
    windshield.rotation.x = -0.5;

    mesh.add(fuselage, nose, wing, strutL, strutR, vStab, hStab, spinner, blade, gear, windshield);

    return {
        gearGroup: gear,
        propeller: blade,
        cockpitViewPosition: new THREE.Vector3(0, 0.4, -1.0)
    };
}