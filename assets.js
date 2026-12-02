/** ASSETS
 * Here is where asset loading is handled.
 * All assets are scaled by 10x because the blender scene is 10x smaller  
**/ 
import * as THREE from 'three'; 
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { heightAt } from './world.js'; 


/* Load GLTFs */ 


export function createLamppost(scene, x, z) {
    const loader = new GLTFLoader();
    const group = new THREE.Group(); // container for the lamppost + helper

    // settings
    const modelPath = 'media/lamppost.glb';
    const modelScale = 10;
    const yOffset = -30;

    loader.load(modelPath, (gltf) => {
        const b = gltf.scene;
        b.scale.set(modelScale, modelScale, modelScale);

        // make materials respond to light
        b.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                child.material = new THREE.MeshLambertMaterial({
                    map: child.material.map,
                    color: child.material.color,
                });
            }
        });

        // measure the model once, after scaling (outside traverse)
        const box = new THREE.Box3().setFromObject(b);
        const size = new THREE.Vector3();
        box.getSize(size);
        const modelHeight = size.y;

        // bounding box helper (hidden)
        const boxH = new THREE.BoxHelper(b, 0xffff00);
        boxH.visible = false;

        group.add(boxH);
        group.add(b);

        group.position.set(x, heightAt(x, z) + modelHeight / 2 + yOffset, z);
        console.log('model height: ' + modelHeight);
    });

    scene.add(group); // add right away; the model pops in once loaded
    return group;
}

export function generateStreetLights(scene, x, z, width, depth, spacing = 150) {
    const columns = Math.max(1, Math.floor(width / spacing));
    const rows = Math.max(1, Math.floor(depth / spacing));
    const lights = [];
    const startX = x - ((columns - 1) * spacing) / 2;
    const startZ = z - ((rows - 1) * spacing) / 2;

    for (let column = 0; column < columns; column++) {
        for (let row = 0; row < rows; row++) {
            lights.push(createLamppost(
                scene,
                startX + column * spacing,
                startZ + row * spacing
            ));
        }
    }

    return lights;
}
