/* ZONES OF THE MAP */ 

import * as WORLD from './world.js';
import { spawnFlowers } from './items/flowers.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as ASSETS from './assets.js';
import * as COLORS from './style/colors.js';

/* Visible wireframe bounds for debugging zone footprints.*/
function showZoneBounds(scene, x, z, width, depth, color) {
    const box = new THREE.Box3(
        new THREE.Vector3(x - width / 2, 0, z - depth / 2),
        new THREE.Vector3(x + width / 2, 60, z + depth / 2)
    );
    const helper = new THREE.Box3Helper(box, color);
    helper.userData.collisionBox = true; // shown/hidden by the collision toggle
    helper.visible = WORLD.showCollision;
    scene.add(helper);
    return helper;
}



/* Cemetery Zone (spawn point) */ 
export function cemeteryZone(scene,x,z,width,length) {
   // WORLD.createGround(scene,x,z,width,length,COLORS.baseFloor)
    //WORLD.cemetaryFloor(scene, x, z)
   // ASSETS.createLamppost(scene,x,z)
    showZoneBounds(scene, x, z, width, length, 0xffffff);

    const size = width; // zone size comes from SIZES.base in genMap.js
    const acid = WORLD.createAcid(scene, x, z, size / 2); // { mesh, update }
    //const walls = createBotanicalWalls(scene,x,z,size / 2) // add to genMap so it accounts for entrance 
     spawnFlowers(scene, x, z, size, size, 300); 
    // hills and tombstones reach 100 further back (+z), so the centre moves back 50
    const extra = 100;
    const backZ = z + extra / 2;
    const depth = length + extra;

    // large hills (height, radius, flat top radius)
    WORLD.addBigHill(x - size / 2, z + length / 2 + extra, 20, 90, 10); // back left corner
    WORLD.addBigHill(x + size / 2, z + length / 2 + extra, 20, 90, 10); // back right corner
    WORLD.addBigHill(x - size / 2, backZ, 20, 90, 10); // middle of the left side
    WORLD.addBigHill(x + size / 2, backZ, 20, 90, 10); // middle of the right side

    WORLD.createHills(scene, x, backZ, size, 250, depth);
    WORLD.generateTombstones(scene, x, backZ, size, depth); // grid of tombstones over the hills

    return {
        acid, // { mesh, radius } so the map can check if mae is standing in it
        update: (t) => acid.update(t), // runs every frame
    };

}


/* Fun Zone */
export function funZone(scene,x,z, width, length) {
    WORLD.createGround(scene,x,z,width,length,COLORS.funFloor)
    showZoneBounds(scene, x, z, width, length, 0xff8800);

    const loader = new GLTFLoader();
    loader.load(
        new URL('./media/church.gltf', import.meta.url).href,
        (gltf) => {
            const church = gltf.scene;
            church.position.set(x - 60, 0, z + 150); // 60 left, 150 forward (towards the camera)
            church.scale.set(11, 11, 11); // 10 * 1.1 (10% bigger)
            church.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
            scene.add(church);

            // the walkway: solid for mae on foot, but the cyborg can drive up onto it
            const walkway = church.getObjectByName('church-walkway');
            if (walkway) {
                WORLD.addCollider(scene, walkway); // blocks mae (only checked when she's on foot)
                WORLD.addWalkable(walkway);        // the cyborg follows its surface height
            } else {
                console.warn('church walkway not found');
            }
        },
        undefined,
        (error) => console.error('Failed to load church model:', error)
    );
}

/* Botanical Zone */
export function botanicalZone(scene, x, z) {
    const size = 500;
    // Botanical terrain and bounds share the same square footprint.
    showZoneBounds(scene, x, z, size, size, 0x04D9FF);
    const hills = WORLD.createHills(scene, x, z, size);
    // const acid = WORLD.createAcid(scene, x, z, size / 2); // { mesh, update }
    // //const walls = createBotanicalWalls(scene,x,z,size / 2) // add to genMap so it accounts for entrance 
    // spawnFlowers(scene, x, z, size, size, 300);


    // return {
    //     update: (t) => acid.update(t), // runs every frame
    // };
}

/* Final Zone */
export function finalZone(scene, x, z, width, length) {
    WORLD.createGround(scene, x, z, width, length, COLORS.finalFloor);
    showZoneBounds(scene, x, z, width, length, 0x00ff00);
}

// /* Danger Zone */
// export function dangerZone(scene, x, z, width, length) {
//     WORLD.createGround(scene, x, z, width, length, COLORS.dangerFloor);
//     showZoneBounds(scene, x, z, width, length, 0xff0000);
// }
