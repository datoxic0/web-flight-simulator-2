import * as THREE from 'three';
import { createGear } from './Gear.js';

export function buildX15(mesh, mats) {
    const mat = mats.dark; 
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 15, 16), mat);
    fuselage.rotation.x = -Math.PI/2;
    
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.8, 4, 16), mat);
    nose.rotation.x = Math.PI/2;
    nose.position.z = -9.5;
    
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 14), mat);
    fairing.position.y = 0;
    
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0,0); wingShape.lineTo(3, 2); wingShape.lineTo(3, 4); wingShape.lineTo(0, 5);
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {depth:0.2});
    const wingL = new THREE.Mesh(wingGeo, mat);
    wingL.rotation.set(-Math.PI/2, 0, -Math.PI/2);
    wingL.position.set(1.0, 0, 2);
    
    const wingR = wingL.clone();
    wingR.scale.x = -1;
    wingR.rotation.z = Math.PI/2;
    wingR.position.set(-1.0, 0, 2);
    
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0,0); tailShape.lineTo(0, 3); tailShape.lineTo(2, 3); tailShape.lineTo(4, 0);
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {depth:0.4});
    const dorsal = new THREE.Mesh(tailGeo, mat);
    dorsal.position.set(-0.2, 0.5, 5);
    
    const ventral = dorsal.clone();
    ventral.rotation.x = Math.PI;
    ventral.position.set(-0.2, -0.5, 5);
    
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 2), mats.glass);
    cockpit.position.set(0, 0.8, -5);
    
    // Flame effect
    const flameGeo = new THREE.ConeGeometry(0.8, 10, 16);
    const flameMat = new THREE.MeshBasicMaterial({color: 0xffaa00, transparent:true, opacity:0});
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.rotation.x = Math.PI/2;
    flame.position.z = 13;
    
    const gear = createGear(mats.dark, 1.0, -1.5, -6, 5);
    mesh.add(fuselage, nose, fairing, wingL, wingR, dorsal, ventral, cockpit, flame, gear);
    
    return {
        gearGroup: gear,
        afterburners: [flame],
        cockpitViewPosition: new THREE.Vector3(0, 0.8, -5.0)
    };
}

export function buildSaucer(mesh, mats) {
    const mat = mats.stealth;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(10, 12, 2, 32), mat);
    
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 16, 0, Math.PI*2, 0, Math.PI/2), mat);
    dome.position.y = 1.0;
    
    const core = new THREE.Mesh(new THREE.CircleGeometry(3, 32), mats.glow);
    core.rotation.x = Math.PI/2;
    core.position.y = -1.05;
    
    mesh.add(disc, dome, core);
    return { cockpitViewPosition: new THREE.Vector3(0, 3.0, 0) };
}

