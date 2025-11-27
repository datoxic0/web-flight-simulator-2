import * as THREE from 'three';

export class FloatingOrigin {
    constructor(game) {
        this.game = game;
        this.threshold = 8000;
    }

    update() {
        if (!this.game.plane || !this.game.plane.mesh) return;

        const planePos = this.game.plane.mesh.position;
        const distFromOrigin = Math.max(Math.abs(planePos.x), Math.abs(planePos.z));
        
        if (distFromOrigin > this.threshold) {
            const offset = planePos.clone();
            offset.y = 0;
            
            this.game.world.shiftOrigin(offset.x, offset.z);
            this.game.plane.mesh.position.sub(offset);
            this.game.cameraSystem.handleFloatingOriginShift(offset);
            
            if(this.game.multiplayer) this.game.multiplayer.shiftPeers(offset.x, offset.z);
            if(this.game.runway) this.game.runway.shiftOrigin(offset);
            if(this.game.routeSystem) this.game.routeSystem.shiftOrigin(offset);
            
            // console.log("Floating Origin Shift Applied", offset);
        }
    }
}