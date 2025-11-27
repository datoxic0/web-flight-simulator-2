import * as THREE from 'three';
import { createGear } from './Gear.js';

export function buildBizJet(mesh, mats) {
    // Gulfstream Style
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 18, 24), mats.body);
    fuselage.rotation.x = -Math.PI/2;

    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 24, 0, Math.PI*2, 0, Math.PI/2), mats.body);
    nose.position.z = -9;
    const tailCone = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4.5, 24), mats.body);
    tailCone.rotation.x = -Math.PI/2;
    tailCone.position.z = 11.2;

    // Swept Wings
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0,0); wingShape.lineTo(12, 7); wingShape.lineTo(12, 9); wingShape.lineTo(2, 8); wingShape.lineTo(0, 8);
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {depth:0.4, bevelEnabled:true, bevelSize:0.05});
    const wingL = new THREE.Mesh(wingGeo, mats.body);
    wingL.rotation.x = Math.PI/2;
    wingL.position.set(1.0, -0.6, -2);
    
    // Winglets
    const wletGeo = new THREE.BoxGeometry(0.2, 2.0, 1.5);
    const wletL = new THREE.Mesh(wletGeo, mats.body);
    wletL.position.set(11.8, 1.0, 8.5);
    wletL.rotation.z = 0.5;
    wletL.rotation.y = -0.2;
    wingL.add(wletL); // Attach to wing

    const wingR = wingL.clone();
    wingR.rotation.x = Math.PI/2;
    wingR.rotation.y = Math.PI;
    wingR.position.set(-1.0, -0.6, -2);

    // Rear Engines
    const nacGeo = new THREE.CylinderGeometry(0.8, 0.8, 3.5, 16);
    nacGeo.rotateX(Math.PI/2);
    const nacL = new THREE.Mesh(nacGeo, mats.body);
    nacL.position.set(2.4, 0.8, 7.5);
    const pylonL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 2), mats.body);
    pylonL.position.set(1.5, 0.5, 7.5);
    pylonL.rotation.z = 0.4;
    
    const nacR = nacL.clone();
    nacR.position.set(-2.4, 0.8, 7.5);
    const pylonR = pylonL.clone();
    pylonR.position.set(-1.5, 0.5, 7.5);
    pylonR.rotation.z = -0.4;

    // T-Tail
    const vStabShape = new THREE.Shape();
    vStabShape.moveTo(0,0); vStabShape.lineTo(2.5, 5); vStabShape.lineTo(5, 5); vStabShape.lineTo(6.5, 0);
    const vStabGeo = new THREE.ExtrudeGeometry(vStabShape, {depth:0.35});
    const vStab = new THREE.Mesh(vStabGeo, mats.body);
    vStab.rotation.y = -Math.PI/2;
    vStab.position.set(0, 1.0, 8);
    
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(7, 0.25, 2.5), mats.body);
    hStab.position.set(0, 6.0, 11.5);

    // Cockpit
    const cockpit = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 1.8, 24, 1, true, -0.6, 1.2), mats.glass);
    cockpit.rotation.z = Math.PI/2;
    cockpit.rotation.y = Math.PI/2;
    cockpit.position.set(0, 0.2, -7.5);
    
    // Windows
    const portholes = new THREE.Group();
    for(let i=0; i<6; i++) {
        const p = new THREE.Mesh(new THREE.CircleGeometry(0.35, 16), mats.dark);
        p.rotation.y = -Math.PI/2;
        p.position.set(1.41, 0.2, -3 + i*2.2);
        const p2 = p.clone();
        p2.rotation.y = Math.PI/2;
        p2.position.set(-1.41, 0.2, -3 + i*2.2);
        portholes.add(p, p2);
    }

    const gear = createGear(mats.dark, 1.6, -2.0, -8, 1);

    mesh.add(fuselage, nose, tailCone, wingL, wingR, nacL, nacR, pylonL, pylonR, vStab, hStab, cockpit, portholes, gear);

    return {
        gearGroup: gear,
        cockpitViewPosition: new THREE.Vector3(0, 0.5, -8.5)
    };
}