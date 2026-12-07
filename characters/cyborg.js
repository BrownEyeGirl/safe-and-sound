

import * as THREE from 'three';
import { heightAt } from '../world.js'; // imports the hightAt function, gets Z at specific x,y
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const MOVE_SPEED = 50;       // units per second
const MOUSE_SENSITIVITY = 0.002;
const CAMERA_HEIGHT = 9;    // how far above the cyborg the camera sits (on flat ground)
const CAMERA_BEHIND = 20;    // how far behind the cyborg the camera sits ("x")
const CAMERA_SLOPE_EFFECT = 6; // how much the camera height changes on steep slopes
const CAMERA_SMOOTHING = 4;    // higher = camera reacts faster to slope changes

export let cyborgHeight = 20; 
export let cyborgWidth = 20; 

// Input: which keys are currently held down
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code.startsWith('Arrow')) e.preventDefault(); // stop the page from scrolling
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Create the cyborg and attach the camera to it 
export function createCyborg(scene, camera, domElement = document.body) {
  // empty holder that moves around; the cyborg model goes inside it once loaded
  const cyborg = new THREE.Group();
  cyborg.position.set(-100, 0, -100);
  cyborg.position.y = heightAt(cyborg.position.x, cyborg.position.z) + cyborgHeight/2; // start on the ground
  scene.add(cyborg);

  new GLTFLoader().load('media/cyborg.glb', (gltf) => {
    const model = gltf.scene;

    // scale the model so it is cyborgHeight tall
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const s = cyborgHeight / size.y;
    model.scale.setScalar(s);

    // centre it and put its feet at the bottom of the holder
    // (the holder's origin is at the middle of the cyborg, cyborgHeight/2 above the ground)
    const center = box.getCenter(new THREE.Vector3());
    model.position.set(-center.x * s, -box.min.y * s - cyborgHeight / 2, -center.z * s);

    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    cyborg.add(model);
  }, undefined, (error) => console.error('failed to load cyborg:', error));

  return cyborg;
}

// Move the cyborg. Call every frame; dt = seconds since last frame 
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const move = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);

export function updateCyborg(cyborg, dt) {

  // Direction the cyborg is facing, and the direction to their right
  forward.set(0, 0, -1).applyAxisAngle(up, cyborg.rotation.y);
  right.crossVectors(forward, up);

  // Add up whichever arrow keys are held
  move.set(0, 0, 0);
  if (keys['ArrowUp'])    move.add(forward);
  if (keys['ArrowDown'])  move.sub(forward);
  if (keys['ArrowRight']) move.add(right);
  if (keys['ArrowLeft'])  move.sub(right);

  // Normalize so diagonals aren't faster, then move
  let distance = 0;                 // how far cyborg moved this frame
  if (move.lengthSq() > 0) {
    move.normalize();
    distance = MOVE_SPEED * dt;
    cyborg.position.addScaledVector(move, distance);
  } 

    cyborg.position.y = heightAt(cyborg.position.x, cyborg.position.z) + 5;

}

export function attachPanningToCyborg() {
  
}