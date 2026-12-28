import * as THREE from 'three';
import type { ShoeProduct } from '../data/types';

/** Name given to the (single, shared) upper material so the 3D viewer's
 *  local image experiment can find — and only touch — the upper leather. */
export const UPPER_MATERIAL_NAME = 'khutwa-upper';

function createFootOutlineShape(length = 2.2, width = 0.84): THREE.Shape {
  const s = new THREE.Shape();
  const hl = length * 0.5;
  const hw = width * 0.5;

  // Anatomical shoe footprint (toe at -X, heel at +X)
  s.moveTo(-hl, 0);
  s.bezierCurveTo(-hl, hw * 0.72, -hl * 0.55, hw, -hl * 0.1, hw * 0.96);
  s.bezierCurveTo(hl * 0.18, hw * 0.92, hl * 0.36, hw * 0.68, hl * 0.56, hw * 0.72);
  s.bezierCurveTo(hl * 0.86, hw * 0.75, hl, hw * 0.48, hl, 0);
  s.bezierCurveTo(hl, -hw * 0.48, hl * 0.86, -hw * 0.72, hl * 0.56, -hw * 0.68);
  s.bezierCurveTo(hl * 0.34, -hw * 0.64, hl * 0.16, -hw * 0.78, -hl * 0.14, -hw * 0.86);
  s.bezierCurveTo(-hl * 0.58, -hw * 0.94, -hl, -hw * 0.68, -hl, 0);
  return s;
}

function createWeltCurve(length = 2.22, width = 0.86, y = 0.09): THREE.CatmullRomCurve3 {
  const shape = createFootOutlineShape(length, width);
  const pts2d = shape.getSpacedPoints(48);
  return new THREE.CatmullRomCurve3(
    pts2d.map((p) => new THREE.Vector3(p.x, y, p.y)),
    true,
  );
}

function getUpperRoughness(shoe: ShoeProduct): number {
  if (shoe.id.includes('loafer') || shoe.id.includes('derby')) return 0.84;
  if (shoe.category === 'sport') return 0.9;
  if (shoe.id.includes('oxford')) return 0.34;
  return 0.52;
}

function buildSoleAndWelt(
  group: THREE.Group,
  shoe: ShoeProduct,
  primaryColor: THREE.Color,
): void {
  const isSport = shoe.category === 'sport';
  const isSneaker = shoe.id === 'sneaker-minimal';
  const isCrepe = shoe.id === 'derby-cognac';
  const isSandal = shoe.category === 'eastern';

  const soleColor = isSport
    ? shoe.id === 'trainer-stride'
      ? 0x3b3a37
      : 0xedeae2
    : isSneaker
      ? 0xede9df
      : isCrepe
        ? 0xb89c6a
        : 0x3a2820;

  const soleMat = new THREE.MeshStandardMaterial({
    color: soleColor,
    roughness: isSport || isSneaker ? 0.72 : 0.52,
    metalness: 0.04,
  });

  const treadMat = new THREE.MeshStandardMaterial({
    color: isSport ? 0x262523 : 0x241914,
    roughness: 0.82,
    metalness: 0.02,
  });

  // Main outsole plate
  const soleDepth = isSport ? 0.22 : isSneaker ? 0.16 : isSandal ? 0.08 : 0.11;
  const soleShape = createFootOutlineShape(2.24, 0.86);
  const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: soleDepth,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 28,
  });
  soleGeo.rotateX(Math.PI / 2);
  const soleMesh = new THREE.Mesh(soleGeo, soleMat);
  soleMesh.position.y = soleDepth;
  soleMesh.castShadow = true;
  soleMesh.receiveShadow = true;
  group.add(soleMesh);

  // Stacked heel for formal, eastern, derby silhouettes
  if (!isSneaker && !isSport) {
    const heelShape = new THREE.Shape();
    heelShape.moveTo(0.42, -0.3);
    heelShape.lineTo(1.06, -0.25);
    heelShape.bezierCurveTo(1.12, -0.14, 1.12, 0.14, 1.06, 0.25);
    heelShape.lineTo(0.42, 0.31);
    heelShape.closePath();

    const heelHeight = shoe.category === 'formal' ? 0.14 : 0.1;
    const heelGeo = new THREE.ExtrudeGeometry(heelShape, {
      depth: heelHeight,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.014,
      bevelSegments: 2,
    });
    heelGeo.rotateX(Math.PI / 2);
    const heelMesh = new THREE.Mesh(heelGeo, treadMat);
    heelMesh.position.y = 0.01;
    heelMesh.castShadow = true;
    group.add(heelMesh);
  }

  // Outsole traction ribs & waist detail (visible when tilted underneath)
  const treadCount = 7;
  for (let i = 0; i < treadCount; i += 1) {
    const x = -0.82 + i * 0.19;
    const widthFactor = 1 - Math.abs(x) * 0.28;
    const barGeo = new THREE.BoxGeometry(0.055, 0.024, 0.56 * widthFactor);
    const bar = new THREE.Mesh(barGeo, treadMat);
    bar.position.set(x, -0.015, 0);
    group.add(bar);
  }

  // Stitched welt / midsole accent ring
  const stitchMat = new THREE.MeshStandardMaterial({
    color: primaryColor.clone().lerp(new THREE.Color(0xd8cbb8), 0.55),
    roughness: 0.6,
  });
  const weltY = isSport ? 0.23 : isSneaker ? 0.17 : soleDepth + 0.01;
  const weltCurve = createWeltCurve(2.26, 0.87, weltY);
  const weltGeo = new THREE.TubeGeometry(weltCurve, 72, 0.012, 8, true);
  const weltMesh = new THREE.Mesh(weltGeo, stitchMat);
  group.add(weltMesh);
}

function buildSandalUpper(
  group: THREE.Group,
  upperMat: THREE.MeshStandardMaterial,
  liningMat: THREE.MeshStandardMaterial,
  stitchMat: THREE.MeshStandardMaterial,
): void {
  // Cushioned leather footbed
  const bedShape = createFootOutlineShape(2.12, 0.79);
  const bedGeo = new THREE.ExtrudeGeometry(bedShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  bedGeo.rotateX(Math.PI / 2);
  const bedMesh = new THREE.Mesh(bedGeo, liningMat);
  bedMesh.position.y = 0.125;
  group.add(bedMesh);

  // Arching instep leather strap
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.12, -0.4),
    new THREE.Vector3(-0.04, 0.42, -0.26),
    new THREE.Vector3(0.04, 0.5, 0),
    new THREE.Vector3(-0.02, 0.42, 0.28),
    new THREE.Vector3(-0.05, 0.12, 0.4),
  ]);
  const strapGeo = new THREE.TubeGeometry(strapCurve, 32, 0.14, 14, false);
  strapGeo.scale(1.65, 0.42, 1);
  const strapMesh = new THREE.Mesh(strapGeo, upperMat);
  strapMesh.position.y = 0.05;
  strapMesh.castShadow = true;
  group.add(strapMesh);

  // Decorative top stitch seam on strap
  const seamGeo = new THREE.TubeGeometry(strapCurve, 32, 0.014, 8, false);
  seamGeo.scale(1.68, 0.46, 1);
  const seamMesh = new THREE.Mesh(seamGeo, stitchMat);
  seamMesh.position.set(-0.08, 0.06, 0);
  group.add(seamMesh);

  // Forefoot toe loop
  const toeLoopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.74, 0.13, -0.24),
    new THREE.Vector3(-0.72, 0.3, -0.14),
    new THREE.Vector3(-0.74, 0.32, 0.0),
    new THREE.Vector3(-0.75, 0.13, 0.12),
  ]);
  const toeLoopGeo = new THREE.TubeGeometry(toeLoopCurve, 22, 0.055, 10, false);
  toeLoopGeo.scale(1.3, 0.55, 1);
  const toeLoop = new THREE.Mesh(toeLoopGeo, upperMat);
  toeLoop.position.y = 0.04;
  toeLoop.castShadow = true;
  group.add(toeLoop);
}

function buildClosedShoeUpper(
  group: THREE.Group,
  shoe: ShoeProduct,
  upperMat: THREE.MeshStandardMaterial,
  liningMat: THREE.MeshStandardMaterial,
  stitchMat: THREE.MeshStandardMaterial,
): void {
  const baseElevation = shoe.category === 'sport' ? 0.22 : shoe.id === 'sneaker-minimal' ? 0.16 : 0.11;
  const isLoafer = shoe.id.includes('loafer');
  const isOxford = shoe.id.includes('oxford');
  const isSport = shoe.category === 'sport';

  // Sculpted shoe last body (forefoot + vamp)
  const vampShape = createFootOutlineShape(2.14, 0.8);
  const vampHeight = isLoafer ? 0.28 : isSport ? 0.34 : 0.32;
  const vampGeo = new THREE.ExtrudeGeometry(vampShape, {
    depth: vampHeight,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.06,
    bevelSegments: 5,
    curveSegments: 32,
  });
  vampGeo.rotateX(Math.PI / 2);
  const vampMesh = new THREE.Mesh(vampGeo, upperMat);
  vampMesh.position.y = baseElevation + vampHeight;
  vampMesh.castShadow = true;
  group.add(vampMesh);

  // Heel quarter collar rising around the ankle
  const collarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.1, 0.15, -0.34),
    new THREE.Vector3(0.48, 0.34, -0.32),
    new THREE.Vector3(0.98, 0.44, -0.2),
    new THREE.Vector3(1.04, 0.48, 0),
    new THREE.Vector3(0.98, 0.44, 0.2),
    new THREE.Vector3(0.48, 0.34, 0.32),
    new THREE.Vector3(0.1, 0.15, 0.34),
  ]);
  const collarHeight = isLoafer ? 0.18 : isSport ? 0.34 : 0.3;
  const collarGeo = new THREE.TubeGeometry(collarCurve, 44, collarHeight * 0.42, 14, false);
  collarGeo.scale(1, 1.35, 0.88);
  const collarMesh = new THREE.Mesh(collarGeo, upperMat);
  collarMesh.position.y = baseElevation + 0.18;
  collarMesh.castShadow = true;
  group.add(collarMesh);

  // Foot opening / interior lining pad
  const openingGeo = new THREE.CylinderGeometry(0.24, 0.22, 0.16, 24);
  openingGeo.scale(1.85, 1, 0.92);
  const openingMesh = new THREE.Mesh(openingGeo, liningMat);
  openingMesh.position.set(0.54, baseElevation + 0.34, 0);
  group.add(openingMesh);

  // Silhouette-defining craftsmanship details
  if (isLoafer) {
    // Hand-stitched moccasin apron ridge + penny strap
    const apronCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, baseElevation + 0.39, -0.26),
      new THREE.Vector3(-0.62, baseElevation + 0.33, -0.22),
      new THREE.Vector3(-0.82, baseElevation + 0.28, 0),
      new THREE.Vector3(-0.62, baseElevation + 0.33, 0.22),
      new THREE.Vector3(-0.22, baseElevation + 0.39, 0.26),
    ]);
    const apronGeo = new THREE.TubeGeometry(apronCurve, 32, 0.015, 8, false);
    group.add(new THREE.Mesh(apronGeo, stitchMat));

    const strapGeo = new THREE.BoxGeometry(0.22, 0.05, 0.56);
    const strap = new THREE.Mesh(strapGeo, upperMat);
    strap.position.set(-0.08, baseElevation + 0.41, 0);
    strap.rotation.z = 0.22;
    group.add(strap);
  } else {
    // Tongue + subtle horizontal lace bars
    const tongueGeo = new THREE.BoxGeometry(0.48, 0.06, 0.32);
    const tongue = new THREE.Mesh(tongueGeo, upperMat);
    tongue.position.set(-0.06, baseElevation + 0.44, 0);
    tongue.rotation.z = 0.36;
    group.add(tongue);

    const laceCount = isOxford ? 5 : 4;
    for (let i = 0; i < laceCount; i += 1) {
      const t = i / (laceCount - 1);
      const lx = -0.34 + t * 0.38;
      const ly = baseElevation + 0.38 + t * 0.14;
      const laceGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.28 - t * 0.04, 8);
      laceGeo.rotateX(Math.PI / 2);
      const lace = new THREE.Mesh(laceGeo, stitchMat);
      lace.position.set(lx, ly, 0);
      group.add(lace);
    }

    if (isOxford) {
      // Cap-toe stitch seam
      const capCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.56, baseElevation + 0.16, -0.34),
        new THREE.Vector3(-0.58, baseElevation + 0.32, 0),
        new THREE.Vector3(-0.56, baseElevation + 0.16, 0.34),
      ]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(capCurve, 20, 0.01, 6, false), stitchMat));
    }
  }
}

export function buildShoeMesh(shoe: ShoeProduct, colourHex: string): THREE.Group {
  const group = new THREE.Group();
  const primaryColor = new THREE.Color(colourHex);

  const upperRoughness = getUpperRoughness(shoe);
  const upperMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: upperRoughness,
    metalness: 0.06,
  });
  upperMat.name = UPPER_MATERIAL_NAME;
  // Remember the untouched state so a texture experiment can be undone exactly.
  upperMat.userData.baseColor = colourHex;
  upperMat.userData.baseRoughness = upperRoughness;

  const liningMat = new THREE.MeshStandardMaterial({
    color: primaryColor.clone().lerp(new THREE.Color(0xcab59c), 0.45),
    roughness: 0.78,
  });

  const stitchMat = new THREE.MeshStandardMaterial({
    color: primaryColor.clone().lerp(new THREE.Color(0xe5ddd0), 0.48),
    roughness: 0.55,
  });

  buildSoleAndWelt(group, shoe, primaryColor);

  if (shoe.category === 'eastern') {
    buildSandalUpper(group, upperMat, liningMat, stitchMat);
  } else {
    buildClosedShoeUpper(group, shoe, upperMat, liningMat, stitchMat);
  }

  // Center vertically for balanced orbital pivot
  const box = new THREE.Box3().setFromObject(group);
  const center = box.getCenter(new THREE.Vector3());
  group.position.sub(center);

  return group;
}

/**
 * Apply (or clear) a locally-picked image texture on the upper material only.
 * With a texture: white base colour (so the image shows untinted), a light
 * bump from the same image, and a high roughness suited to nubuck leather.
 * With null: the original colour / roughness captured at build time is
 * restored exactly, leaving sole, lining and stitching untouched.
 */
export function applyUpperTexture(
  group: THREE.Group,
  map: THREE.Texture | null,
  bumpMap: THREE.Texture | null,
): void {
  const upperMaterials = new Set<THREE.MeshStandardMaterial>();
  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of materials) {
      if (mat instanceof THREE.MeshStandardMaterial && mat.name === UPPER_MATERIAL_NAME) {
        upperMaterials.add(mat);
      }
    }
  });

  for (const mat of upperMaterials) {
    mat.map = map;
    mat.bumpMap = bumpMap;
    if (map) {
      mat.color.set(0xffffff);
      mat.roughness = 0.88; // nubuck: matte, softly textured
      mat.bumpScale = 0.3; // light bump only — the image stays the colour map
    } else {
      mat.color.set(typeof mat.userData.baseColor === 'string' ? mat.userData.baseColor : 0xffffff);
      mat.roughness = typeof mat.userData.baseRoughness === 'number' ? mat.userData.baseRoughness : 0.7;
      mat.bumpScale = 0;
    }
    mat.needsUpdate = true;
  }
}
