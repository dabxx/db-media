import * as THREE from "three";

// A photographic studio, baked into a reflection map: long softboxes in a dark room.
export const createStudio = (renderer) => {
  const studio = new THREE.Scene();
  const disposables = [];
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(12, 32, 16),
    new THREE.MeshBasicMaterial({ color: 0x15151a, side: THREE.BackSide }),
  );
  studio.add(room);
  disposables.push(room.geometry, room.material);

  const softbox = (color, intensity, width, height, position) => {
    const geometry = new THREE.PlaneGeometry(width, height);
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
    disposables.push(geometry, material);
  };
  softbox(0xfff4e8, 3.4, 2.6, 11, [-6, 2, 5]);
  softbox(0xe6eeff, 2.2, 1.2, 10, [2.4, 3, 8]);
  softbox(0xffffff, 0.8, 6, 3, [0, -1, 9]);
  softbox(0xff2436, 7, 1.8, 9, [8, 0, 1.5]);
  softbox(0xdfe8ff, 5, 2, 9, [-5, 1, -7]);
  softbox(0xff3040, 3, 3, 7, [6, -2, -6]);
  softbox(0xffffff, 4, 7, 2, [0, 9, 1]);

  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(studio, 0.015);
  generator.dispose();
  disposables.forEach((item) => item.dispose());
  return target;
};
