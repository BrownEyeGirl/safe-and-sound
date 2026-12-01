import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

/** Export tagged map ground and hallway surfaces as a binary GLB download. */
export function exportMapBlueprintToGLB(scene, filename = 'map-blueprint.glb') {
  const exporter = new GLTFExporter();
  const surfaces = new THREE.Group();
  scene.updateMatrixWorld(true);

  scene.traverse((object) => {
    if (!object.isMesh || !object.userData.mapBlueprintSurface) return;

    const surface = object.clone();
    object.matrixWorld.decompose(surface.position, surface.quaternion, surface.scale);
    surfaces.add(surface);
  });

  if (surfaces.children.length === 0) {
    console.warn('No map surfaces are available to export.');
    return;
  }

  exporter.parse(
    surfaces,
    (result) => {
      if (!(result instanceof ArrayBuffer)) {
        console.error('GLB export did not return binary data.');
        return;
      }

      const blob = new Blob([result], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    (error) => {
      console.error('GLB export error:', error);
    },
    { binary: true }
  );
}
