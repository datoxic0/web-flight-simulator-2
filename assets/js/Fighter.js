import * as THREE from 'three';
import { createGear } from './Gear.js';

export function buildFighter(mesh, mats) {
    // F-22 Raptor Inspired
    const mat = mats.stealth;
    const bodyGeo = new THREE.CylinderGeometry(0.8, 1.5, 14, 6);
    bodyGeo.scale(1, 0.6, 1);
    const fuselage = new THREE.Mesh(bodyGeo, mat);
    fuselage.rotation.x = -Math.PI / 2;

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.8, 4.0, 6), mat);
    nose.scale.set(1, 1, 0.7); // Chine nose
    nose.rotation.x = Math.PI / 2;
    nose.position.z = -9.0;

    const canopy = new THREE.Mesh(new THREE.BufferGeometry(), mats.glass);
    // Simple canopy bubble
    const canopyGeo = new THREE.CapsuleGeometry(0.7, 2.0, 4, 8);
    canopy.geometry = canopyGeo;
    canopy.rotation.x = -Math.PI/2;
    canopy.position.set(0, 0.5, -4.5);
    canopy.scale.set(1, 0.8, 0.6);

    // Diamond Wings
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0,0); 
    wingShape.lineTo(2, -4);
    wingShape.lineTo(9, 2); 
    wingShape.lineTo(9, 4); 
    wingShape.lineTo(2, 6); // Trailing edge
    wingShape.lineTo(0, 5);

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {depth: 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05});
    const wingL = new THREE.Mesh(wingGeo, mat);
    wingL.rotation.x = -Math.PI/2;
    wingL.rotation.z = -Math.PI/2;
    wingL.position.set(1, -0.2, -4);

    const wingR = wingL.clone();
    wingR.rotation.x = -Math.PI/2;
    wingR.rotation.z = Math.PI/2;
    wingR.scale.x = -1; // Mirror
    wingR.position.set(-1, -0.2, -4);

    // Canted Tails
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0,0); tailShape.lineTo(3, 4); tailShape.lineTo(5, 4); tailShape.lineTo(6, 0);

    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {depth: 0.2});
    const tailL = new THREE.Mesh(tailGeo, mat);
    tailL.rotation.y = -Math.PI/2;
    tailL.rotation.x = -0.4; // 20 deg cant
    tailL.position.set(1.8, 0.5, 4);

    const tailR = tailL.clone();
    tailR.rotation.x = 0.4;
    tailR.position.set(-1.8, 0.5, 4);

    // Elevators
    const elevGeo = new THREE.BoxGeometry(4, 0.1, 3);
    const elevL = new THREE.Mesh(elevGeo, mat);
    elevL.position.set(2.5, 0, 7);
    elevL.rotation.y = 0.2;
    const elevR = elevL.clone();
    elevR.position.set(-2.5, 0, 7);
    elevR.rotation.y = -0.2;

    // Rectangular Nozzles (Vectoring)
    const nozGeo = new THREE.BoxGeometry(1.2, 0.8, 1.5);
    const nozL = new THREE.Mesh(nozGeo, mats.dark);
    nozL.position.set(1.0, 0, 7.5);
    const nozR = nozL.clone();
    nozR.position.set(-1.0, 0, 7.5);

    // Afterburners
    const abGeo = new THREE.PlaneGeometry(1.0, 0.6);
    const abMat = new THREE.MeshBasicMaterial({color: 0xaa44ff, side: THREE.DoubleSide, transparent: true, opacity: 0});
    const abL = new THREE.Mesh(abGeo, abMat);
    abL.position.set(1.0, 0, 8.3);

    const abR = abL.clone();
    abR.position.set(-1.0, 0, 8.3);

    // Gear
    const gear = createGear(mats.dark, 1.6, -1.8, -7, 1);

    mesh.add(fuselage, nose, canopy, wingL, wingR, tailL, tailR, elevL, elevR, nozL, nozR, abL, abR, gear);

    return {
        gearGroup: gear,
        afterburners: [abL, abR],
        cockpitViewPosition: new THREE.Vector3(0, 0.6, -4.0)
    };
}