import * as THREE from 'three';
import { createGear } from './Gear.js';

export function buildWarbird(mesh, mats) {
    // P-51 Style
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.7, 8.5, 16), mats.body);
    fuselage.rotation.x = -Math.PI/2;
    fuselage.scale.set(1, 1.3, 1); // Oval cross section
    
    const chin = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 2.5), mats.body);
    chin.position.set(0, -0.8, 1.5); // Radiator scoop
    
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 1.8, 16), mats.dark); // Cowling
    nose.rotation.x = -Math.PI/2;
    nose.position.z = -5.15;
    
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.5, 16), mats.prop);
    spinner.rotation.x = -Math.PI/2;
    spinner.position.z = -6.8;
    
    const propGroup = new THREE.Group();
    const bladeGeo = new THREE.BoxGeometry(3.8, 0.4, 0.05);
    const b1 = new THREE.Mesh(bladeGeo, mats.dark);
    const b2 = b1.clone(); b2.rotation.z = Math.PI/2;
    
    // Yellow tips
    const tipGeo = new THREE.BoxGeometry(0.5, 0.42, 0.06);
    const tipMat = new THREE.MeshBasicMaterial({color: 0xffff00});
    const t1 = new THREE.Mesh(tipGeo, tipMat); t1.position.x = 1.8;
    const t2 = new THREE.Mesh(tipGeo, tipMat); t2.position.x = -1.8;
    const t3 = t1.clone(); t3.rotation.z = Math.PI/2; t3.position.set(0, 1.8, 0);
    const t4 = t2.clone(); t4.rotation.z = Math.PI/2; t4.position.set(0, -1.8, 0);
    
    b1.add(t1, t2);
    b2.add(t3, t4);
    propGroup.add(b1, b2);
    propGroup.position.z = -6.1;

    // Wings
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0,0); wingShape.lineTo(5.5, 0.5); wingShape.lineTo(5.5, 2.5); wingShape.lineTo(0, 4);
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {depth:0.25, bevelEnabled:true, bevelSize:0.05});
    const wingL = new THREE.Mesh(wingGeo, mats.body);
    wingL.rotation.x = -Math.PI/2;
    wingL.rotation.z = -Math.PI/2;
    wingL.position.set(0.8, -0.4, -2.5);
    const wingR = wingL.clone();
    wingR.rotation.x = -Math.PI/2;
    wingR.rotation.z = Math.PI/2;
    wingR.scale.x = -1;
    wingR.position.set(-0.8, -0.4, -2.5);

    const vStab = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.5, 2), mats.body);
    vStab.position.set(0, 1.0, 3.5);
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.2, 1.5), mats.body);
    hStab.position.set(0, 0.2, 3.2);

    // Bubble Canopy
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 16, 0, Math.PI*2, 0, Math.PI/2), mats.glass);
    canopy.scale.set(0.9, 0.8, 2.2);
    canopy.position.set(0, 0.6, -1.5);

    // Tail Dragger Gear Setup (Simulated with Tricycle for physics stability but visually hacked)
    const gear = createGear(mats.dark, 1.5, -1.8, -2.0, 4.0); 
    
    mesh.add(fuselage, chin, nose, spinner, propGroup, wingL, wingR, vStab, hStab, canopy, gear);

    return {
        gearGroup: gear,
        propeller: propGroup,
        cockpitViewPosition: new THREE.Vector3(0, 0.6, -2.0)
    };
}