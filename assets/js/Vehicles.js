import * as THREE from 'three';
import { createGear } from './Gear.js';

export function buildCar(mesh, mats, isRacing) {
    const matBody = isRacing ? new THREE.MeshStandardMaterial({color: 0xff0000, roughness: 0.3}) : mats.stealth;
    
    // Chassis
    const bodyGeo = new THREE.BoxGeometry(2.2, 1.0, 5.0);
    if (isRacing) bodyGeo.scale(1, 0.6, 1); // Lower profile
    const body = new THREE.Mesh(bodyGeo, matBody);
    body.position.y = 0.8;
    
    // Cabin
    const cabinGeo = new THREE.BoxGeometry(1.8, 0.7, 2.5);
    const cabin = new THREE.Mesh(cabinGeo, mats.glass);
    cabin.position.set(0, 1.5, -0.2);
    
    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.4, 16);
    wheelGeo.rotateZ(Math.PI/2);
    const wMat = mats.dark;
    
    const wFL = new THREE.Mesh(wheelGeo, wMat); wFL.position.set(1.1, 0.45, -1.8);
    const wFR = new THREE.Mesh(wheelGeo, wMat); wFR.position.set(-1.1, 0.45, -1.8);
    const wRL = new THREE.Mesh(wheelGeo, wMat); wRL.position.set(1.1, 0.45, 1.8);
    const wRR = new THREE.Mesh(wheelGeo, wMat); wRR.position.set(-1.1, 0.45, 1.8);
    
    mesh.add(body, cabin, wFL, wFR, wRL, wRR);
    
    // Headlights
    const hlGeo = new THREE.BoxGeometry(0.4, 0.2, 0.1);
    const hlMat = new THREE.MeshBasicMaterial({color: 0xffffff});
    const hlL = new THREE.Mesh(hlGeo, hlMat); hlL.position.set(0.7, 0.8, -2.5);
    const hlR = new THREE.Mesh(hlGeo, hlMat); hlR.position.set(-0.7, 0.8, -2.5);
    mesh.add(hlL, hlR);

    return { cockpitViewPosition: new THREE.Vector3(0, 1.6, -0.5) };
}

export function buildBoat(mesh, mats) {
    const matDeck = new THREE.MeshStandardMaterial({color: 0xeeeeee});
    const matHull = new THREE.MeshStandardMaterial({color: 0x224488});
    
    // Hull
    const hullShape = new THREE.Shape();
    hullShape.moveTo(0, -6);
    hullShape.quadraticCurveTo(2, -3, 2, 4);
    hullShape.lineTo(-2, 4);
    hullShape.quadraticCurveTo(-2, -3, 0, -6);
    
    const hullGeo = new THREE.ExtrudeGeometry(hullShape, {depth: 1.5, bevelEnabled: false});
    const hull = new THREE.Mesh(hullGeo, matHull);
    hull.rotation.x = Math.PI/2;
    hull.position.y = 0.5;
    
    // Deck
    const deckGeo = new THREE.BoxGeometry(3.5, 0.5, 8);
    const deck = new THREE.Mesh(deckGeo, matDeck);
    deck.position.set(0, 1.2, 0);
    
    // Windshield
    const windGeo = new THREE.BoxGeometry(3, 0.8, 0.1);
    const windshield = new THREE.Mesh(windGeo, mats.glass);
    windshield.position.set(0, 1.8, -1.5);
    windshield.rotation.x = -0.5;
    
    // Motor
    const motor = new THREE.Mesh(new THREE.BoxGeometry(1, 1.5, 1), mats.dark);
    motor.position.set(0, 1.5, 4.2);
    
    mesh.add(hull, deck, windshield, motor);
    return { cockpitViewPosition: new THREE.Vector3(0, 2.0, 0) };
}

export function buildSub(mesh, mats) {
    const matHull = mats.dark;
    
    const body = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 25, 16), matHull);
    body.rotation.x = -Math.PI/2;
    
    const nose = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 16, 0, Math.PI*2, 0, Math.PI/2), matHull);
    nose.position.z = -12.5;
    nose.scale.z = 1.5;
    
    const tail = new THREE.Mesh(new THREE.ConeGeometry(2, 6, 16), matHull);
    tail.rotation.x = -Math.PI/2;
    tail.position.z = 15.5;
    
    const conningTower = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3, 4), matHull);
    conningTower.position.set(0, 2.5, -4);
    
    const periscope = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2), new THREE.MeshStandardMaterial({color:0xaaaaaa}));
    periscope.position.set(0, 4.5, -3);
    
    mesh.add(body, nose, tail, conningTower, periscope);
    return { cockpitViewPosition: new THREE.Vector3(0, 5.0, -4) };
}


