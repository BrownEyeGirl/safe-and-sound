import * as THREE from "https://unpkg.com/three@0.182.0/build/three.module.js";
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Water } from 'https://unpkg.com/three@0.182.0/examples/jsm/objects/Water.js';
import { BokehPass } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/BokehPass.js";
import { EffectComposer } from 'https://unpkg.com/three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://unpkg.com/three/examples/jsm/postprocessing/RenderPass.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'; // for sky

//postprocessing
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RGBShiftShader } from 'three/addons/shaders/RGBShiftShader.js';
import { DotScreenShader } from 'three/addons/shaders/DotScreenShader.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FilmPass } from 'three/addons/postprocessing/FilmPass.js';
import { HalftonePass } from 'three/addons/postprocessing/HalftonePass.js';
import { LUTPass } from 'three/addons/postprocessing/LUTPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// sky 
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';


// imported functions 
import { heightAt, groundAt, isBlocked, setCollisionVisible } from './world.js'; // imports terrain helpers
import { exportMapBlueprintToGLB } from './exportMap.js';
import { createPlayer, updatePlayer, animatePlayer } from './characters/player.js';
import { renderParticles, groundFlock } from './boids.js';
import { createCyborg, cyborgHeight, cyborgWidth } from './characters/cyborg.js'; 
import { attachCamera, moveMesh } from './cameraControls.js';

import { checkFlowerCollection, flowers } from './items/flowers.js';

import { cemeteryZone, funZone,botanicalZone } from './zones.js';


import * as COLORS from './style/colors.js'; 
///
let scene, renderer, controls, camera, player, cyborg,loc;
let flock; // global variable for the flock of birds
let birds; // cemetery birds that wake up when mae is near
const clock = new THREE.Clock();

// move cyborg and player mesh 
let rig; // current camera rig, can be attached/detached when switchign meshes 
let cyborgGroundOffset = 0;
const playerWorld = new THREE.Vector3();
const FLOWERS_NEEDED = 1; // TEMPORARY: set back to 10 when done testing
const ACID_DEPTH = 0.1; // how far below the acid surface her feet must be to count (tweak in decimals)

// use mae's feet (not her logged position) when checking whether she is standing in acid
function isPlayerInAcid() {
  player.getWorldPosition(playerWorld);
  if (mounted) return false; // riding the cyborg keeps her out of the acid
  const feetY = playerWorld.y - 1; // player.y is ground + 1, so her feet are 1 below it
  // isUnderAcid subtracts 1 itself, so add it back: she's in acid when her feet are
  // at least ACID_DEPTH below the acid surface
  return map.isUnderAcid(playerWorld.x, feetY + 1 + ACID_DEPTH, playerWorld.z);
}
let mounted = false;
let onWalkway = false; // true while mae is on foot on top of the church walkway (after dismounting there)
let currentZone = null;
let showFlowerRewardDialogue = null;
let flowerRewardDialogueShown = false;

/* Items */ 
let trees = "media/pine_tree_low-poly/scene.gltf";
let dead_trees = "media/dead_tree/scene.gltf";

let bando1 = {
  x: -2000,
  y: 0,
  z: 500,
  model: "media/abandoned_building_lowpoly/scene.gltf",
  scale: 90,
}

let base = { 
  x: 0,
  y: -5,
  z: 0,
  model: "media/wooden_structure.glb",
  scale: 90,
}

let parking_garage = { 
  x: -800,
  y: 100,
  z: -800,
  model: "media/parking_garage.glb",
  scale: 60,
}

let dumpster = {
  x: -980,
  y: 0,
  z: 830,
  model: "media/dumpster_clean.glb",
  scale: 250,
}
let flower = {
  scale: 0.1,
  seed: 69,
  count: 50,
  model: "media/dead_tree/scene.gltf",
}


let the_fog = true; 
let birdsEyeView = false; // toggle for birds eye view camera


// scene
scene = new THREE.Scene();
// warm, clear sky until the sky texture loads
scene.background = new THREE.Color(0xF4E98C);
scene.fog = null;


// to see, ambient light 
//const light = new THREE.AmbientLight( COLORS.ambientL, 0.8); // soft white light
//light.distance = 1000; // size of perlin noise snowdrift map 
//scene.add( light );

const sun = new THREE.DirectionalLight(0xF4E98C, 2.2);
sun.position.set(1400, 500, 200);
sun.castShadow = true; 
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.camera.left = -2400;
sun.shadow.camera.right = 2400;
sun.shadow.camera.top = 2400;
sun.shadow.camera.bottom = -2400;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 6000;
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0001;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 0;
scene.add(sun);

const sunriseFill = new THREE.HemisphereLight(0xFFE4BE, 0x6D5038, 0.8);
scene.add(sunriseFill);

const paleYellowAmbient = new THREE.AmbientLight(0xFFF6C8, 0.25); // slight pale yellow ambient light
scene.add(paleYellowAmbient);


import { generateMap } from './genMap.js';

const map = generateMap(scene, { seed: 69 });
// create the player after this, player.position.set(map.spawn.x, 0, map.spawn.z)



//let botanical = botanicalZone(scene, 80, 0, m0); // x, z, radius
//let basez = cemeteryZone(scene,300,200)

//loadAnimals(); // load the boids (birds) into the scene. add to animate:  flock.update(); // boids
//loadPlants(); // load the trees into the scene
//loadReplen(); 
//loadArchitecture(); // load the base and other architecture

//import { loadZones } from './zones.js';

//let zones;                 // with your other top-level lets
//zones = loadZones(scene);  // replaces loadReplen(); and the acid lines



  /* Renderer */
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.NoToneMapping; // try to make corners invisible
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  document.body.appendChild(renderer.domElement);


  /* Sky  */
const skyLoader = new EXRLoader();
skyLoader.load('media/sky.exr', (texture) => {
  // Map the 2:1 image onto a 360° sphere
  texture.mapping = THREE.EquirectangularReflectionMapping;

  // Set as visible skybox and scene lighting/reflections
  scene.background = texture;
  scene.environment = null;
});  


  camera = new THREE.PerspectiveCamera(105, window.innerWidth / window.innerHeight, 0.4, 5000);
  cyborg = createCyborg(scene, camera);
  player = createPlayer(scene);
  player.position.set(
    map.spawn.x + 100,
    heightAt(map.spawn.x + 100, map.spawn.z) + 1,
    map.spawn.z
  );
  cyborg.position.set(
    player.position.x - 30,
    heightAt(player.position.x - 30, player.position.z) + cyborgHeight / 2,
    player.position.z
  );
  rig = attachCamera(mounted, camera, player);

  /* Birds sitting in the cemetery, they fly up when mae gets close */
  birds = groundFlock(40, 0x000000, 2, map.spawn.x - 100, map.spawn.z - 100); // count, colour, size, x, z
  scene.add(birds.points);

  /* Player Position Display */
  loc = document.createElement('div');
  loc.id = "info";
  document.body.appendChild(loc);

  // show the opening dialogue (loaded from dialogue.txt) and advance it with space
  const dialogue = document.createElement('div');
  dialogue.id = 'dialogue';
  let dialogueLines = [];
  let dialogueStep = 0;

  let rewardDialogueLine = '';
  const showDialogueStep = () => {
    const hint = dialogueStep < dialogueLines.length - 1 ? 'press space to continue' : 'press space to close';
    dialogue.textContent = `${dialogueLines[dialogueStep]}\n\n${hint}`;
  };

  fetch('dialogue.txt')
    .then((res) => {
      if (!res.ok) throw new Error(`dialogue.txt: ${res.status}`);
      return res.text();
    })
    .then((text) => {
      // entries are separated by blank lines; lines starting with # are comments
      dialogueLines = text
        .split('\n')
        .filter((line) => !line.trim().startsWith('#'))
        .join('\n')
        .split(/\n\s*\n/)
        .map((entry) => entry.trim())
        .filter(Boolean);
      if (!dialogueLines.length) return;
      rewardDialogueLine = dialogueLines[4] ?? '';
      dialogueLines = dialogueLines.slice(0, 4);
      showDialogueStep();
      document.body.appendChild(dialogue);
    })
    .catch((err) => console.error('Could not load dialogue:', err));

  showFlowerRewardDialogue = () => {
    if (!rewardDialogueLine || flowerRewardDialogueShown) return;
    flowerRewardDialogueShown = true;
    dialogueLines = [rewardDialogueLine];
    dialogueStep = 0;
    dialogue.classList.remove('dialogue-fade-out');
    showDialogueStep();
    if (!dialogue.isConnected) document.body.appendChild(dialogue);
  };

  document.addEventListener('keydown', (event) => {
    if (event.code !== 'Space' || event.repeat || !dialogue.isConnected) return;
    event.preventDefault();
    event.stopImmediatePropagation();

    if (dialogueStep < dialogueLines.length - 1) {
      dialogueStep++;
      showDialogueStep();
    } else {
      dialogue.classList.add('dialogue-fade-out');
      setTimeout(() => dialogue.remove(), 600);
    }
  });

  /* Bird's-eye view toggle */
  const viewToggle = document.createElement('label');
  viewToggle.style.cssText = 'position:fixed;top:10px;right:10px;z-index:10;padding:10px;background:rgba(0,0,0,0.8);color:white;font:16px sans-serif;cursor:pointer;';
  viewToggle.addEventListener('click', (event) => event.stopPropagation());
  const viewCheckbox = document.createElement('input');
  viewCheckbox.type = 'checkbox';
  viewCheckbox.checked = birdsEyeView;
  viewCheckbox.addEventListener('change', () => setBirdsEyeView(viewCheckbox.checked));
  viewToggle.append(viewCheckbox, ' Bird’s-eye view');
  document.body.appendChild(viewToggle);

  /* Collision boxes toggle */
  const collisionToggle = document.createElement('label');
  collisionToggle.style.cssText = 'position:fixed;top:55px;right:10px;z-index:10;padding:10px;background:rgba(0,0,0,0.8);color:white;font:16px sans-serif;cursor:pointer;';
  collisionToggle.addEventListener('click', (event) => event.stopPropagation());
  const collisionCheckbox = document.createElement('input');
  collisionCheckbox.type = 'checkbox';
  collisionCheckbox.addEventListener('change', () => setCollisionVisible(scene, collisionCheckbox.checked));
  collisionToggle.append(collisionCheckbox, ' Collision boxes');
  document.body.appendChild(collisionToggle);

  /* Export map blueprint button */
  const exportMapButton = document.createElement('button');
  exportMapButton.textContent = 'Export Map Blueprint GLB';
  exportMapButton.style.cssText = 'position:fixed;top:100px;right:10px;z-index:10;padding:10px;cursor:pointer;';
  exportMapButton.addEventListener('click', () => {
    exportMapBlueprintToGLB(scene, 'map-blueprint.glb');
  });
  document.body.appendChild(exportMapButton);

  function setBirdsEyeView(enabled) {
    birdsEyeView = enabled;
    rig?.detach();
    if (document.pointerLockElement) document.exitPointerLock();

    if (birdsEyeView) {
      camera = new THREE.PerspectiveCamera(100, window.innerWidth / window.innerHeight, 1, 20000);
      camera.position.set(0, 3000, 0);
      camera.lookAt(0, 0, 0);
      loc.hidden = true;
      return;
    }

    camera = new THREE.PerspectiveCamera(105, window.innerWidth / window.innerHeight, 0.4, 5000);
    const target = mounted ? cyborg : player;
    rig = attachCamera(mounted, camera, target, document.body,
      mounted ? CHAMBER_CAMERA : { pivotHeight: 7 });
    loc.hidden = false;
  }

  if (birdsEyeView) setBirdsEyeView(true);


/* Test zone functions */ 



// animate acid 
/*const acid = createAcid(scene,0,800,500);
const MIN = 1;
const MAX = 10;
const mid = (MAX + MIN) / 2;   // 10.5
const amp = (MAX - MIN) / 2;   // 9.5
const speed = 0.6; */              // radians per second

animate()
// check if mounted 
let mount_rad = 700

function animate() {

  let mount_rad = 700
const CYBORG_SPEED = 30; // attempt to move cyborhg
const PLAYER_SPEED = 15; 
  const dt = clock.getDelta();

  const collectedFlowerCount = flowers.filter((flower) => flower.collected).length;

  //if(!birdsEyeView) {updatePlayer(player, clock.getDelta());} // move the camera based on held keys (if not on birds eye view development mode)
  if(!birdsEyeView) {
    //sky.position.copy(player.position);

    // attemtp to move player and cyborg 
    player.getWorldPosition(playerWorld);
    const inAcidBelowSurface = isPlayerInAcid();

    const mover = mounted ? cyborg : player; // selects the body that receives movement
    const previousX = mover.position.x; // saves the starting horizontal position
    const previousZ = mover.position.z; // saves the starting depth position
    // no walking while a dialogue box is open (it's removed once it fades out)
    const dialogueBox = document.getElementById('dialogue');
    const dialogueOpen = dialogueBox && !dialogueBox.classList.contains('dialogue-fade-out');
    if (dialogueOpen) {
      // stay put
    } else if (mounted) {
      moveMesh(cyborg, dt, CYBORG_SPEED);
      cyborg.position.y = groundAt(cyborg.position.x, cyborg.position.z) + cyborgGroundOffset; // groundAt: the cyborg can drive up the church walkway
    } else {
      const playerSpeed = inAcidBelowSurface ? PLAYER_SPEED * 0.15 : PLAYER_SPEED; // slow mae by 85% in acid
      moveMesh(player, dt, playerSpeed);
      if (onWalkway) { // she got off the cyborg on the walkway: stay on its surface until she steps off
        const walkwayY = groundAt(player.position.x, player.position.z);
        if (walkwayY > heightAt(player.position.x, player.position.z)) player.position.y = walkwayY + 1;
        else onWalkway = false; // back on the terrain
      }
      //updatePlayer(player, dt, PLAYER_SPEED);
    }
    // keeps the player inside connected zone and hallway footprints
    // allows movement directly across shared boundaries
    player.getWorldPosition(playerWorld); // reads the player's world position, including when mounted

    // stop at solid objects (tombstones etc): slide along them if only one direction is blocked
    const moverRadius = mounted ? cyborgWidth / 2 : 1; // half the width of the moving body
    // (if already overlapping, e.g. after spawning or dismounting, let it walk out)
    // the cyborg is big enough to step over tombstones, so only mae is blocked
    if (!mounted && isBlocked(mover.position.x, mover.position.z, moverRadius) && !isBlocked(previousX, previousZ, moverRadius)) {
      const newX = mover.position.x, newZ = mover.position.z;
      if (!isBlocked(newX, previousZ, moverRadius)) mover.position.z = previousZ;      // keep the x move only
      else if (!isBlocked(previousX, newZ, moverRadius)) mover.position.x = previousX; // keep the z move only
      else { mover.position.x = previousX; mover.position.z = previousZ; }             // fully blocked
      mover.position.y = (onWalkway ? groundAt : heightAt)(mover.position.x, mover.position.z) + (mounted ? cyborgGroundOffset : 1);
      player.getWorldPosition(playerWorld);
    }

    if (!map.canOccupy(playerWorld.x, playerWorld.z)) { // detects movement outside all footprints
      mover.position.x = previousX; // restores the previous horizontal position
      mover.position.z = previousZ; // restores the previous depth position
      mover.position.y = mounted // selects the correct ground height for the active body
        ? groundAt(previousX, previousZ) + cyborgGroundOffset // restores the mounted cyborg's riding height
        : (onWalkway ? groundAt : heightAt)(previousX, previousZ) + 1; // places the body back on the terrain (or walkway)
    } // finishes the movement rollback

    // play mae's walk animation only while she is actually moving on foot
    const playerMoving = !mounted && (player.position.x !== previousX || player.position.z !== previousZ);
    animatePlayer(dt, playerMoving);
   
    player.getWorldPosition(playerWorld);
    const zone = map.getZoneAt(playerWorld.x, playerWorld.z);
    if (zone !== currentZone) {
      currentZone = zone;
      //map.setZoneFog(zone);
      console.log(zone ? `Player entered ${zone.type} zone` : 'Player left all zones');
    }
    //updatePlayer(player, clock.getDelta(), PLAYER_SPEED);
    //const t = clock.getElapsedTime();
    //botanical.update(t);

    const playerInAcid = isPlayerInAcid();
    checkFlowerCollection(player, flowers, playerInAcid); 
    const collectedCount = flowers.filter((flower) => flower.collected).length;
    if (collectedCount >= FLOWERS_NEEDED) showFlowerRewardDialogue?.();
    loc.textContent = `x: ${playerWorld.x.toFixed(1)}\nz: ${playerWorld.z.toFixed(1)}\ny: ${playerWorld.y.toFixed(1)}\nflowers: ${collectedCount}`;
    map.update(clock.getElapsedTime(), collectedFlowerCount);
    birds.update(playerWorld); // birds take off when mae gets close
  }

  //zones.update(clock.getElapsedTime());
  
  //checkFlowerCollection(player, flowers); 

  requestAnimationFrame(animate);

  renderer.render(scene, camera);

//composer.render(); 
  // Conditional rendering switch
    if (the_fog) {
        //composer.render();
        //scene.background = new THREE.Color(COLORS.backgroundFog)
        //scene.fog = new THREE.Fog(0x000000, 0, 700); // new fog, darker, shorter range
    } else {
        //renderer.render(scene, camera);
       // scene.background = new THREE.Color(COLORS.backgroundFog)
        //scene.fog = new THREE.Fog(lavender, 0, 300); // new fog, darker, shorter range
    }
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}










/* Archive of functions */ 

function loadArchitecture() {
  //scene.add(createBase()); // create the home base at 0,0
//  scene.add(loadBuilding(bando1)); 
  scene.add(loadBuilding(base)); 
  scene.add(loadBuilding(parking_garage));
  scene.add(loadBuilding(dumpster)); 

}

function loadAnimals() {
  // 100 white points, size 2, centered at (0, 50, 0) with radius 100
 flock = renderParticles(100, 0x000000, 2, 0, heightAt(0,0)+200, 0, 500);
scene.add(flock.points);
}

function loadPlants() {
  generatePlants(scene, 500, 1000, trees, 50, 1); // generate trees
  generatePlants(scene, 500, 1000, dead_trees, 10, 1.3);
}


/* Loads in GLTF building */ 
 function loadBuilding(building) {

  const loader = new GLTFLoader();
  const group = new THREE.Group(); // makes it a 3d object somehow 
  let modelHeight = 0; 

  loader.load(building.model, (gltf) => {
    const b = gltf.scene;
    b.scale.set(building.scale, building.scale, building.scale);

    // get it to absorb light 
    b.traverse((child) => {
  if (child.isMesh) child.material = new THREE.MeshLambertMaterial({ map: child.material.map, color: child.material.color });
  
  /// 1. Create an empty Box3 bounding box
    const box = new THREE.Box3();

    // 2. Compute the bounding box of the glTF scene
    box.setFromObject(b);
    const boxH = new THREE.BoxHelper( b, 0xffff00 );


    // 3. Extract the size dimensions into a Vector3 target
    const size = new THREE.Vector3();
    box.getSize(size);

    // 4. Access the height via the 'y' property
     modelHeight = size.y;

    group.add(boxH);  
    boxH.visible = false; // hides bounding box 
    group.add(b); // appears in the scene once loaded

    const x = building.x;
    const z = building.z;
    group.position.set(x, heightAt(x, z)+modelHeight/2-30, z);
    console.log("2nd pass model height" + modelHeight)

  });    
});

   

  return group;
}






window.addEventListener('keydown', (e) => {
  if (birdsEyeView || e.code !== 'Space' || e.repeat) return;  // only allow mounting in player view

  if (!mounted) {
    const collectedFlowerCount = flowers.filter((flower) => flower.collected).length;
    if (collectedFlowerCount < FLOWERS_NEEDED) return; // Mae must collect FLOWERS_NEEDED flowers before mounting the cyborg
    if (player.position.distanceTo(cyborg.position) > mount_rad) return;
    mount();
  } else {
    dismount();
  }
});

// where mae's feet go inside the cyborg's chamber, relative to the cyborg's centre
// (the cyborg's origin is its middle, cyborgHeight/2 above the ground). tweak to fit the model
const CHAMBER = { x: 0, y: -3, z: 0 };

// camera locked just behind mae inside the chamber. the mouse still turns the cyborg left/right
const CHAMBER_CAMERA = {
  pivotX: CHAMBER.x,
  pivotHeight: CHAMBER.y + 5, // around mae's head
  pivotZ: CHAMBER.z,
  radius: 4,          // how far behind her the camera sits (keep it inside the chamber)
  startPitch: -0.15,  // slightly above, looking down past her
  lockPitch: true,
};

function mount() {
  rig.detach();                          // camera + controls off the player
  cyborg.rotation.y = player.rotation.y; // so the view doesn't jump
  cyborg.add(player);                    // player rides as a child of the cyborg
  player.position.set(CHAMBER.x, CHAMBER.y + 1, CHAMBER.z); // stand her in the chamber (+1: player.y is feet + 1)
  // The player inherits the cyborg's world rotation as a child. Keep its
  // local rotation neutral so the rotation is not applied twice.
  player.rotation.set(0, 0, 0);
  cyborgGroundOffset = cyborg.position.y - groundAt(cyborg.position.x, cyborg.position.z);
  rig = attachCamera(mounted, camera, cyborg, document.body, CHAMBER_CAMERA);
  mounted = true;
}
 
function dismount() {
  rig.detach();
  scene.attach(player); // keeps the player's world position
  // Place the player just to the cyborg's right in world space.
  const dismountOffset = new THREE.Vector3(cyborgWidth / 2 + 2, 0, 0)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), cyborg.rotation.y);
  player.position.x = cyborg.position.x + dismountOffset.x;
  player.position.z = cyborg.position.z + dismountOffset.z;
  // land on top of the walkway if she gets off there, otherwise on the terrain
  const ground = groundAt(player.position.x, player.position.z);
  onWalkway = ground > heightAt(player.position.x, player.position.z);
  player.position.y = ground + 1;
  player.rotation.copy(cyborg.rotation)
  rig = attachCamera(mounted,camera, player, document.body, {
    pivotHeight: 7,
    //radius: cyborgHeight * 1.5,
  });
  mounted = false;
}

