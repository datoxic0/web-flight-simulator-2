import * as THREE from 'three';

export class Multiplayer {
    constructor(scene, world) {
        this.scene = scene;
        this.world = world;
        this.room = null;
        this.peers = new Map(); // clientId -> Mesh
        this.lastUpdate = 0;
        this.updateRate = 100; // ms
        this.connected = false;
    }

    async init() {
        try {
            // Check if WebsimSocket exists globally
            if (typeof WebsimSocket === 'undefined') {
                console.warn("WebsimSocket not found. Multiplayer disabled.");
                return;
            }

            this.room = new WebsimSocket();
            await this.room.initialize();        
            this.connected = true;

            // Handle peers
            this.room.subscribePresence((presence) => {
                this.updatePeers(presence);
            });
            console.log("Multiplayer Initialized.");
        } catch (e) {
            console.warn("Multiplayer init failed:", e);
            this.connected = false;
        }
    }

    updatePeers(presence) {
        if (!this.connected || !this.room) return;

        // Add new peers or update existing
        for (const clientId in presence) {
            if (clientId === this.room.clientId) continue;

            const data = presence[clientId];
            if (!data || !data.position) continue;

            let peerMesh = this.peers.get(clientId);
            if (!peerMesh) {
                peerMesh = this.createPeerMesh(data.color || 0xff0000);
                this.scene.add(peerMesh);
                this.peers.set(clientId, peerMesh);

                // Create nametag
                const div = document.createElement('div');
                div.className = 'nametag';
                const peerInfo = this.room.peers[clientId];
                div.textContent = peerInfo ? peerInfo.username : 'Pilot';
                document.getElementById('game-container').appendChild(div);
                peerMesh.userData.nametag = div;
            }
            
            // -- Position Correction for Different Origins --
            let targetX = data.position.x;
            let targetY = data.position.y;
            let targetZ = data.position.z;

            if (this.world && data.originLat !== undefined && data.originLon !== undefined) {
                // Convert Peer Origin to Pixels
                const peerOrigin = this.world.latLonToWorld(data.originLat, data.originLon);
                // Convert My Origin to Pixels
                const myOrigin = this.world.latLonToWorld(this.world.originLat, this.world.originLon);
                
                // Delta in Pixels
                const dxPx = peerOrigin.x - myOrigin.x;
                const dyPx = peerOrigin.y - myOrigin.y; // Map Y (World Z)

                // Convert to Meters (using my local resolution approximation)
                // Note: If they are very far, resolution difference might matter, but this is sufficient for visual range.
                const dxM = dxPx * this.world.resolution;
                const dzM = dyPx * this.world.resolution;
                
                // Apply offset to peer's local position
                targetX += dxM;
                targetZ += dzM; // Add World Z offset
            }

            // Interpolation target
            peerMesh.userData.targetPos = { x: targetX, y: targetY, z: targetZ };
            peerMesh.userData.targetQuat = data.quaternion;
        }

        // Remove disconnected peers
        for (const [clientId, mesh] of this.peers) {
            if (!presence[clientId]) {
                this.scene.remove(mesh);
                if (mesh.userData.nametag) mesh.userData.nametag.remove();
                this.peers.delete(clientId);
            }
        }
    }

    createPeerMesh(color) {
        // Simple representation of other planes
        const group = new THREE.Group();

        const fuselage = new THREE.Mesh(
            new THREE.CylinderGeometry(1, 0.5, 10, 8),
            new THREE.MeshStandardMaterial({ color: color })
        );
        fuselage.rotateX(-Math.PI/2);

        const wing = new THREE.Mesh(
            new THREE.BoxGeometry(14, 0.2, 2),
            new THREE.MeshStandardMaterial({ color: 0xcccccc })
        );
        wing.position.set(0, 0.5, 1);

        group.add(fuselage);
        group.add(wing);
        return group;
    }

    shiftPeers(dx, dz) {
        for (const [clientId, mesh] of this.peers) {
            mesh.position.x -= dx;
            mesh.position.z -= dz;
            if (mesh.userData.targetPos) {
                mesh.userData.targetPos.x -= dx;
                mesh.userData.targetPos.z -= dz;
            }
        }
    }

    update(playerMesh, camera) {
        if (!this.connected || !this.room) return;

        const now = Date.now();
        if (now - this.lastUpdate > this.updateRate) {
            // Send serialized data (explicit properties to avoid private prop issues)
            
            const safeVal = (v) => (Number.isFinite(v) ? v : 0);

            this.room.updatePresence({
                position: {
                    x: safeVal(playerMesh.position.x),
                    y: safeVal(playerMesh.position.y),
                    z: safeVal(playerMesh.position.z)
                },
                quaternion: {
                    x: safeVal(playerMesh.quaternion.x),
                    y: safeVal(playerMesh.quaternion.y),
                    z: safeVal(playerMesh.quaternion.z),
                    w: safeVal(playerMesh.quaternion.w)
                },
                // Send our Origin so others can correct position
                originLat: this.world ? this.world.originLat : 0,
                originLon: this.world ? this.world.originLon : 0
            });
            this.lastUpdate = now;
        }

        // Interpolate peers
        for (const [clientId, mesh] of this.peers) {
            if (mesh.userData.targetPos) {
                mesh.position.lerp(new THREE.Vector3(
                    mesh.userData.targetPos.x,
                    mesh.userData.targetPos.y,
                    mesh.userData.targetPos.z
                ), 0.1);
            }
            
            if (mesh.userData.targetQuat) {
                const tq = mesh.userData.targetQuat;
                // Handle potential data structure mismatch (x vs _x)
                const qx = tq.x !== undefined ? tq.x : tq._x;
                const qy = tq.y !== undefined ? tq.y : tq._y;
                const qz = tq.z !== undefined ? tq.z : tq._z;
                const qw = tq.w !== undefined ? tq.w : tq._w;

                if (qx !== undefined) {
                    mesh.quaternion.slerp(new THREE.Quaternion(qx, qy, qz, qw), 0.1);
                }
            }

            // Update nametag position
            if (mesh.userData.nametag) {
                const tempV = mesh.position.clone();
                tempV.y += 5; // Above plane
                tempV.project(camera);

                const x = (tempV.x * .5 + .5) * window.innerWidth;
                const y = (tempV.y * -.5 + .5) * window.innerHeight;

                // Hide if behind camera
                if (tempV.z > 1) {
                    mesh.userData.nametag.style.display = 'none';
                } else {
                    mesh.userData.nametag.style.display = 'block';
                    mesh.userData.nametag.style.left = x + 'px';
                    mesh.userData.nametag.style.top = y + 'px';
                }
            }
        }
    }
}