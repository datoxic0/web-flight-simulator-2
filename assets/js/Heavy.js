import * as THREE from 'three';
import { createGear } from './Gear.js';

export function buildB747(mesh, mats) {
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 35, 32), mats.body);
    fuselage.rotation.x = -Math.PI/2;
    
    const nose = new THREE.Mesh(new THREE.SphereGeometry(3.2, 32, 32, 0, Math.PI*2, 0, Math.PI/2), mats.body);
    nose.position.z = -17.5;
    
    // The Hump
    const humpGeo = new THREE.CylinderGeometry(1.5, 3.0, 10, 24, 1, true, 0, Math.PI);
    const hump = new THREE.Mesh(humpGeo, mats.body);
    hump.rotation.x = -Math.PI/2;
    hump.rotation.y = -Math.PI/2;
    hump.position.set(0, 2.0, -12);
    
    const tailCone = new THREE.Mesh(new THREE.ConeGeometry(3.2, 8, 32), mats.body);
    tailCone.rotation.x = -Math.PI/2;
    tailCone.position.z = 21.5;

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0,0); wingShape.lineTo(22, 15); wingShape.lineTo(22, 18); wingShape.lineTo(4, 14); wingShape.lineTo(0, 14);
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {depth:1.0, bevelEnabled:true, bevelSize:0.2});
    const wingL = new THREE.Mesh(wingGeo, mats.body);
    wingL.rotation.x = Math.PI/2;
    wingL.position.set(2.5, -1.0, -5);
    const wingR = wingL.clone();
    wingR.rotation.y = Math.PI;
    wingR.rotation.x = Math.PI/2;
    wingR.position.set(-2.5, -1.0, -5);
    
    // Engines (4x)
    const engGeo = new THREE.CylinderGeometry(1.3, 1.3, 4, 24);
    engGeo.rotateX(Math.PI/2);
    const engL1 = new THREE.Mesh(engGeo, mats.body); engL1.position.set(7, -2.5, -1);
    const engL2 = new THREE.Mesh(engGeo, mats.body); engL2.position.set(14, -3.5, 3);
    
    const engR1 = engL1.clone(); engR1.position.set(-7, -2.5, -1);
    const engR2 = engL2.clone(); engR2.position.set(-14, -3.5, 3);

    // Tail
    const vStab = new THREE.Mesh(new THREE.BoxGeometry(0.5, 8, 6), mats.body);
    vStab.position.set(0, 4, 18);
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 4), mats.body);
    hStab.position.set(0, 1.0, 20);

    const gear = createGear(mats.dark, 3.5, -4.5, -15, 2);
    
    mesh.add(fuselage, nose, hump, tailCone, wingL, wingR, engL1, engL2, engR1, engR2, vStab, hStab, gear);
    
    return { gearGroup: gear, cockpitViewPosition: new THREE.Vector3(0, 3.0, -14) };
}

export function buildConcorde(mesh, mats) {
    // Needle fuselage
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 40, 24), mats.body);
    fuselage.rotation.x = -Math.PI/2;

    const noseCone = new THREE.Mesh(new THREE.ConeGeometry(1.2, 10, 24), mats.body); // Droop snoot
    noseCone.rotation.x = -Math.PI/2;
    noseCone.position.z = -25;
    noseCone.rotation.x += 0.1; // Droop effect

    // Ogival Delta Wing
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0,0); 
    wingShape.bezierCurveTo(5, 5, 10, 15, 12, 25); // Curved LE
    wingShape.lineTo(0, 25);
    
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {depth:0.5});
    const wingL = new THREE.Mesh(wingGeo, mats.body);
    wingL.rotation.x = Math.PI/2;
    wingL.position.set(1.0, -0.2, -10);
    
    const wingR = wingL.clone();
    wingR.rotation.y = Math.PI;
    wingR.rotation.x = Math.PI/2;
    wingR.position.set(-1.0, -0.2, -10);
    
    const vStab = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6, 8), mats.body);
    vStab.position.set(0, 3, 16);
    
    const gear = createGear(mats.dark, 3.0, -3.2, -12, 8);
    
    mesh.add(fuselage, noseCone, wingL, wingR, vStab, gear);
    return { gearGroup: gear, cockpitViewPosition: new THREE.Vector3(0, 1.5, -22) };
}