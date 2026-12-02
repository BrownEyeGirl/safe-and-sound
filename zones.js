/* ZONES OF THE MAP */ 

import * as WORLD from './world.js';
import { spawnFlowers } from './items/flowers.js'
import * as THREE from 'three';
import * as ASSETS from './assets.js';
import * as COLORS from './style/colors.js';

/* Visible wireframe bounds for debugging zone footprints.*/
function showZoneBounds(scene, x, z, width, depth, color) {
    const box = new THREE.Box3(
        new THREE.Vector3(x - width / 2, 0, z - depth / 2),
        new THREE.Vector3(x + width / 2, 60, z + depth / 2)
    );
    const helper = new THREE.Box3Helper(box, color);
    scene.add(helper);
    return helper;
}



/* Cemetery Zone (spawn point) */ 
export function cemeteryZone(scene,x,z,width,length) {
   // WORLD.createGround(scene,x,z,width,length,COLORS.baseFloor)
    WORLD.cemetaryFloor(scene, x, z)
   // ASSETS.createLamppost(scene,x,z)
    showZoneBounds(scene, x, z, width, length, 0xffffff);

    const size = 500;
    const acid = WORLD.createAcid(scene, x, z, size / 2); // { mesh, update }
    //const walls = createBotanicalWalls(scene,x,z,size / 2) // add to genMap so it accounts for entrance 
    spawnFlowers(scene, x, z, size, size, 300);
     WORLD.createHills(scene, x, z, size);
    WORLD.loadTrees(scene, x, z, width, length, 100);
    WORLD.generateTombstones(scene, x, z, 'media/tombstone_cross.gltf', 25, 1, width, length);

    return {
        acid,
        update: (t) => acid.update(t), // runs every frame
    };

}


/* Fun Zone */
export function funZone(scene,x,z, width, length) {
    WORLD.createGround(scene,x,z,width,length,COLORS.funFloor)
    ASSETS.generateStreetLights(scene, x, z, width, length);
    showZoneBounds(scene, x, z, width, length, 0xff8800);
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
