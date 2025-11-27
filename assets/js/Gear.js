import * as THREE from 'three';

export function createGear(mat, strutLen, yPos, noseZ, mainZ) {
    const group = new THREE.Group();
    const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16);
    wheelGeo.rotateZ(Math.PI/2);
    
    const strutGeo = new THREE.BoxGeometry(0.15, strutLen, 0.15);
    
    const nStrut = new THREE.Mesh(strutGeo, mat);
    nStrut.position.set(0, yPos + strutLen/2, noseZ);
    const nWheel = new THREE.Mesh(wheelGeo, mat);
    nWheel.userData.isWheel = true;
    nWheel.position.set(0, yPos, noseZ);
    
    const lStrut = new THREE.Mesh(strutGeo, mat);
    lStrut.position.set(1.5, yPos + strutLen/2, mainZ);
    const lWheel = new THREE.Mesh(wheelGeo, mat);
    lWheel.userData.isWheel = true;
    lWheel.position.set(1.5, yPos, mainZ);

    const rStrut = new THREE.Mesh(strutGeo, mat);
    rStrut.position.set(-1.5, yPos + strutLen/2, mainZ);
    const rWheel = new THREE.Mesh(wheelGeo, mat);
    rWheel.userData.isWheel = true;
    rWheel.position.set(-1.5, yPos, mainZ);

    group.add(nStrut, nWheel, lStrut, lWheel, rStrut, rWheel);
    return group;
}

