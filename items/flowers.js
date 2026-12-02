import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mulberry32, heightAt } from '../world.js'


export let flowers = []
const visibleDist = 100 / 3;

export class Flower {
    constructor(scene, position, model) {
        this.scene = scene; 
        this.collected = false;
        this.mesh = model.clone(true);
        this.mesh.position.copy(position); // set position 
        this.mesh.traverse((child) => {
            if (child.isMesh) child.castShadow = true;
        });
        this.scene.add(this.mesh);

        // bounding box 
        this.boundingBox = new THREE.BoxHelper(this.mesh, 0x04D9FF);
        this.boundingBox.visible = false;
        this.scene.add(this.boundingBox);

        flowers.push(this);
    }

    getMesh() {
        return this.mesh; 
    }
    
    collect() {
        this.mesh.visible = false; 
        this.boundingBox.visible = false; 
    }
}



/* Spawn flower GLB pickups across a square zone. */
export function spawnFlowers(scene, cx, cz, width, depth, count) {
  const rand = mulberry32(69); // seeded random, same numbers every load
  const loader = new GLTFLoader();

  loader.load('media/flower.glb', (gltf) => {
    for (let i = 0; i < count; i++) {
      const x = cx + (rand() - 0.5) * width;
      const z = cz + (rand() - 0.5) * depth;
      new Flower(scene, new THREE.Vector3(x, heightAt(x, z), z), gltf.scene);
    }
  }, undefined, (error) => {
    console.error('Failed to load flower model:', error);
  });
}

export function checkFlowerCollection(player, flowers, playerInAcid = false) {
    const playerBounds = new THREE.Box3().setFromObject(player);

    for (const flower of flowers) {

        if (flower.collected) continue;

        const flowerBounds = new THREE.Box3().setFromObject(flower.mesh);

        if (player.position.distanceTo(flower.mesh.position) < visibleDist) {

            flower.boundingBox.visible = true;

            if (!playerInAcid && playerBounds.intersectsBox(flowerBounds)) {
                flower.collected = true; 
                flower.collect() 
            }
        }

        else {
            flower.boundingBox.visible = false;
        }
    }
}

