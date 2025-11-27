import * as THREE from 'three';
import { Renderer } from '../graphics/Renderer.js';
import { CameraSystem } from '../CameraSystem.js';

export class SceneSetup {
    constructor(container) {
        this.scene = new THREE.Scene();
        // INCREASED FAR CLIP FOR SPACE MODE
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 10000000);
        
        this.renderer = new Renderer(container);
        this.renderer.initPostProcessing(this.scene, this.camera);
        
        this.cameraSystem = new CameraSystem(this.camera);
    }

    resize(width, height) {
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.cameraSystem.resize(width, height);
        this.renderer.resize(width, height);
    }

    render() {
        this.renderer.renderScene(this.scene, this.camera);
    }

    updateCamera(dt, state, plane, world) {
        this.cameraSystem.update(dt, state, plane, world);
    }
}