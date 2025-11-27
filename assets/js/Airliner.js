import * as THREE from 'three';
import { createGear } from './Gear.js';

export function buildAirliner(mesh, mats) {
    const mat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.2});
    // 737 Style
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 24, 24), mat);
    fuselage.rotation.x = -Math.PI/2;
    
    const nose = new THREE.Mesh(new THREE.SphereGeometry(2, 24, 24, 0, Math.PI*2, 0, Math.PI/2), mat);
    nose.position.z = -12;
    
    const tailCone = new THREE.Mesh(new THREE.ConeGeometry(2, 4, 24), mat);
    tailCone.rotation.x = -Math.PI/2;
    tailCone.position.z = 14;

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0,0); wingShape.lineTo(14, 8); wingShape.lineTo(14, 11); wingShape.lineTo(2, 9); wingShape.lineTo(0, 9);
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {depth:0.5, bevelEnabled:true, bevelSize:0.1});
    const wingL = new THREE.Mesh(wingGeo, mat);
    wingL.rotation.x = Math.PI/2;
    wingL.position.set(1.5, -0.5, -5);
    const wingR = wingL.clone();
    wingR.rotation.y = Math.PI;
    wingR.rotation.x = Math.PI/2;
    wingR.position.set(-1.5, -0.5, -5);
    
    const engGeo = new THREE.CylinderGeometry(0.8, 0.8, 3, 24);
    engGeo.rotateX(Math.PI/2);
    const engL = new THREE.Mesh(engGeo, mat);
    engL.position.set(5, -1.5, -2);
    const engR = engL.clone();
    engR.position.set(-5, -1.5, -2);

    const vStabShape = new THREE.Shape();
    vStabShape.moveTo(0,0); vStabShape.lineTo(3, 7); vStabShape.lineTo(6, 7); vStabShape.lineTo(8, 0);
    const vStabGeo = new THREE.ExtrudeGeometry(vStabShape, {depth:0.3, bevelEnabled:true, bevelSize:0.05});
    const vStab = new THREE.Mesh(vStabGeo, mat);
    vStab.rotation.y = -Math.PI/2;
    vStab.position.set(0, 1.5, 12);
    
    const hStabGeo = new THREE.BoxGeometry(10, 0.3, 3);
    const hStab = new THREE.Mesh(hStabGeo, mat);
    hStab.position.set(0, 1.0, 15);
    
    const gear = createGear(mats.dark, 2.5, -3.5, -10, 2);

    const cockpitWin = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.5, 24, 1, true, -0.5, 1.0), mats.glass);
    cockpitWin.rotation.z = Math.PI/2;
    cockpitWin.rotation.y = Math.PI/2;
    cockpitWin.position.set(0, 0.5, -11);

    mesh.add(fuselage, nose, tailCone, wingL, wingR, engL, engR, vStab, hStab, gear, cockpitWin);
    
    return {
        gearGroup: gear,
        cockpitViewPosition: new THREE.Vector3(0, 0.5, -11.5)
    };
}

