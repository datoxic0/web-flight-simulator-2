import * as THREE from 'three';
import { createGear } from './Gear.js';

// F-22 RAPTOR
export function buildF22(mesh, mats) {
    const mat = mats.stealth;
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.8, 14, 6), mat);
    fuselage.rotation.x = -Math.PI / 2;
    fuselage.scale.set(1, 0.5, 1);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.0, 5.0, 6), mat);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = -9.5;
    nose.scale.set(1, 1, 0.6);

    const canopy = new THREE.Mesh(new THREE.CapsuleGeometry(0.8, 2.5, 4, 8), mats.glass);
    canopy.rotation.x = -Math.PI/2;
    canopy.position.set(0, 0.5, -5.0);
    canopy.scale.set(0.9, 0.8, 0.6);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0,0); wingShape.lineTo(2, -3); wingShape.lineTo(9, 2); 
    wingShape.lineTo(9, 4); wingShape.lineTo(2, 6); wingShape.lineTo(0, 5);
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {depth: 0.2, bevelEnabled: true, bevelSize: 0.05});
    const wingL = new THREE.Mesh(wingGeo, mat);
    wingL.rotation.set(-Math.PI/2, 0, -Math.PI/2);
    wingL.position.set(1.2, -0.2, -3);
    const wingR = wingL.clone();
    wingR.scale.x = -1;
    wingR.rotation.set(-Math.PI/2, 0, Math.PI/2);
    wingR.position.set(-1.2, -0.2, -3);

    const tailShape = new THREE.Shape();
    tailShape.moveTo(0,0); tailShape.lineTo(3, 4); tailShape.lineTo(5, 4); tailShape.lineTo(6, 0);
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {depth: 0.2});
    const tailL = new THREE.Mesh(tailGeo, mat);
    tailL.position.set(2.0, 0.5, 4);
    tailL.rotation.set(-0.3, -Math.PI/2, 0); 
    const tailR = tailL.clone();
    tailR.position.set(-2.0, 0.5, 4);
    tailR.rotation.set(0.3, -Math.PI/2, 0);

    const nozGeo = new THREE.BoxGeometry(1.2, 0.6, 1.5);
    const nozL = new THREE.Mesh(nozGeo, mats.dark);
    nozL.position.set(1.2, 0, 7.5);
    const nozR = nozL.clone(); 
    nozR.position.set(-1.2, 0, 7.5);

    const abGeo = new THREE.PlaneGeometry(1.0, 0.6);
    const abMat = new THREE.MeshBasicMaterial({color: 0xaa44ff, side: THREE.DoubleSide, transparent: true, opacity: 0});
    const abL = new THREE.Mesh(abGeo, abMat);
    abL.position.set(1.2, 0, 8.3);
    const abR = abL.clone(); 
    abR.position.set(-1.2, 0, 8.3);

    const gear = createGear(mats.dark, 1.6, -1.8, -7, 2);
    mesh.add(fuselage, nose, canopy, wingL, wingR, tailL, tailR, nozL, nozR, abL, abR, gear);

    return { gearGroup: gear, afterburners: [abL, abR], cockpitViewPosition: new THREE.Vector3(0, 0.7, -4.5) };
}

// F-16 VIPER
export function buildF16(mesh, mats) {
    const mat = mats.body;
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 12, 12), mat);
    fuselage.rotation.x = -Math.PI/2;
    
    const intake = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 2.0), mats.dark); 
    intake.position.set(0, -0.8, -3);
    
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.8, 4.5, 12), mat);
    nose.rotation.x = Math.PI/2;
    nose.position.z = -8.25;
    
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 16, 0, Math.PI*2, 0, Math.PI/2), mats.glass);
    bubble.scale.set(0.9, 0.9, 2.5);
    bubble.position.set(0, 0.5, -4);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0,0); wingShape.lineTo(4, 4); wingShape.lineTo(4, 5.5); wingShape.lineTo(0, 5.5);
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {depth: 0.15});
    const wingL = new THREE.Mesh(wingGeo, mat);
    wingL.rotation.set(-Math.PI/2, 0, -Math.PI/2);
    wingL.position.set(0.8, 0, -2);
    const wingR = wingL.clone(); 
    wingR.scale.x = -1;
    wingR.rotation.set(-Math.PI/2, 0, Math.PI/2);
    wingR.position.set(-0.8, 0, -2);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 0.2), mat);
    tail.position.set(0, 2.5, 5);
    
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 1.5, 16), mats.dark);
    nozzle.rotation.x = -Math.PI/2;
    nozzle.position.z = 6.5;

    const ab = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), new THREE.MeshBasicMaterial({color: 0xffaa00, transparent: true, opacity:0}));
    ab.position.z = 7.3;

    const gear = createGear(mats.dark, 1.8, -2.0, -3, 2);

    mesh.add(fuselage, intake, nose, bubble, wingL, wingR, tail, nozzle, ab, gear);
    return { gearGroup: gear, afterburners: [ab], cockpitViewPosition: new THREE.Vector3(0, 0.8, -3.5) };
}