import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

/** Export one or more hill meshes returned by createHills() as a binary GLB download. */
export function exportHillsToGLB(meshes, filename = 'perlin-hills.glb') {
  const exporter = new GLTFExporter();
  const meshList = Array.isArray(meshes) ? meshes : [meshes];
  const group = new THREE.Group();

  for (const mesh of meshList) group.add(mesh.clone());

  exporter.parse(
    group,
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
