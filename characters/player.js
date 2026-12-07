import * as THREE from 'three';
import { heightAt } from '../world.js'; // imports the hightAt function, gets Z at specific x,y
import { moveMesh } from '../cameraControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';


const MOVE_SPEED = 50;       // units per second
const MOUSE_SENSITIVITY = 0.002;
const CAMERA_HEIGHT = 9;    // how far above the player the camera sits (on flat ground)
const CAMERA_BEHIND = 20;    // how far behind the player the camera sits ("x")
const CAMERA_SLOPE_EFFECT = 6; // how much the camera height changes on steep slopes
const CAMERA_SMOOTHING = 4;    // higher = camera reacts faster to slope changes

// Input: which keys are currently held down
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code.startsWith('Arrow')) e.preventDefault(); // stop the page from scrolling
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});


// load mae's texture files
const textureLoader = new THREE.TextureLoader();
const loadMaeTexture = (file, isColor = false) => {
  const texture = textureLoader.load(`media/${file}`);
  texture.flipY = false; // gltf models expect textures not flipped
  if (isColor) texture.colorSpace = THREE.SRGBColorSpace; // so colours aren't washed out
  return texture;
};

const maeMaterial = new THREE.MeshStandardMaterial({
  map: loadMaeTexture('satin_fabric_05-07_color.jpg', true),                                    // colour
  normalMap: loadMaeTexture('satin_fabric_05-07_normal.jpg'),                                    // surface bumps
  roughnessMap: loadMaeTexture('satin_fabric_05-07_metallic-satin_fabric_05-07_roughness.png'), // shininess
  metalness: 0,      // not metal, so it doesn't go dark with no reflections
  side: THREE.DoubleSide,
});

let mixer = null;      // plays mae's animations
let walkAction = null; // the walk cycle

export function createPlayer(scene) {
  // empty holder that moves around; mae's model goes inside it once loaded
  const player = new THREE.Group();
  player.position.set(0, 0, 200);
  player.position.y = heightAt(player.position.x, player.position.z)+1;
  scene.add(player);

  new GLTFLoader().load('media/mae.glb', (gltf) => {
    const mae = gltf.scene;
    mae.rotation.y = 0; // facing forward (-z) as the model is
    mae.position.y = -1;      // player.y is ground + 1, so drop her feet onto the ground
    mae.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.material = maeMaterial; // the exported materials have no textures, so use ours
      }
    });
    player.add(mae);

    // set up the walk animation, paused until she moves
    mixer = new THREE.AnimationMixer(mae);
    const clip = THREE.AnimationClip.findByName(gltf.animations, 'Walk') ?? gltf.animations[0];
    if (!clip) {
      console.warn('mae has no walk animation');
      return;
    }
    walkAction = mixer.clipAction(clip);
    walkAction.play();
    walkAction.paused = true;
  }, undefined, (error) => console.error('failed to load mae:', error));

  return player;
}

// call every frame: walks while moving, stands still otherwise
export function animatePlayer(dt, moving) {
  if (!mixer || !walkAction) return; // model hasn't loaded yet (or has no animation)
  if (moving) {
    walkAction.paused = false;
  } else if (!walkAction.paused) {
    walkAction.paused = true;
    walkAction.time = 0; // go back to the first frame when she stops
  }
  mixer.update(dt);
}

export function updatePlayer(player, dt, MOVE_SPEED = 50) {
  moveMesh(player, dt, MOVE_SPEED);
  player.position.y = heightAt(player.position.x, player.position.z)+1;
}


/*
// Create the player and attach the camera to it 
export function createPlayer(scene, camera, domElement = document.body) {
  const player = new THREE.Mesh(
    new THREE.BoxGeometry(1, 2, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  player.position.set(0, 0, 200); // start in the flat field, facing the mountains
  player.position.y = heightAt(player.position.x, player.position.z) + 1; // start on the ground
  scene.add(player);  

  const pivot = new THREE.Object3D(); // pivot point for the camera to orbit around
  pivot.position.set(0, 5, 0);   // the point the camera orbits, 3 above the player
  player.add(pivot);
  pivot.add(camera);
  camera.position.set(0, 0, 10); // orbit radius
  let pitch = -0.5;
  pivot.rotation.x = pitch;
  //camera.rotation.x = -Math.atan2(CAMERA_HEIGHT, CAMERA_BEHIND);

  // Click the game to capture the mouse (press Esc to release it)
  domElement.addEventListener('click', () => domElement.requestPointerLock());

  // Mouse movement left/right turns the player
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === domElement) {
      player.rotation.y -= e.movementX * MOUSE_SENSITIVITY;
      pitch -= e.movementY * MOUSE_SENSITIVITY;
      pitch = Math.max(-1.2, Math.min(0.13, pitch)); // 0.13 stops the camera before it reaches the player's level
      pivot.rotation.x = pitch;
    }
  });
  return player;
}

// Move the player. Call every frame; dt = seconds since last frame 
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const move = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);
let smoothedSlope = 0; // the slope the camera is currently reacting to

export function updatePlayer(player, dt) {
  // Direction the player is facing, and the direction to their right
  forward.set(0, 0, -1).applyAxisAngle(up, player.rotation.y);
  right.crossVectors(forward, up);

  // Add up whichever arrow keys are held
  move.set(0, 0, 0);
  if (keys['ArrowUp'])    move.add(forward);
  if (keys['ArrowDown'])  move.sub(forward);
  if (keys['ArrowRight']) move.add(right);
  if (keys['ArrowLeft'])  move.sub(right);

  // Normalize so diagonals aren't faster, then move
  let distance = 0;                 // how far player moved this frame
  if (move.lengthSq() > 0) {
    move.normalize();
    distance = MOVE_SPEED * dt;
    player.position.addScaledVector(move, distance);
  } 


    player.position.y = heightAt(player.position.x, player.position.z) + 5;

}
*/



