/**
 * Melo's arms, made movable. The model has no skeleton: each sleeve is part
 * of the robe and each hand part of the cream piece (with his face). Here the
 * triangles of each sleeve and hand (the parts that stick out sideways at
 * chest height) are lifted out into their own pieces, one per side, hung on
 * a pivot at the shoulder, so an arm can swing as a whole. Used for the
 * listening pose (a hand cupped to his ear) in melo.js.
 *
 * Call after everything that measures the robe or the face (his name, the
 * mouth, the eyes), since it takes triangles away from them.
 */
import * as THREE from 'three';

// In the model's own units (Melo is about 0.6 tall), measured from model.glb.
// Each sleeve is a tube: a ring at the cuff and a ring inside the shoulder.
const CUFF = new THREE.Vector3(0.218, 0.219, 0.016);
const INWARD = new THREE.Vector3(-0.791, 0.604, -0.091).normalize(); // cuff -> shoulder
const SLEEVE_LEN = 0.185;
const SLEEVE_R = 0.055;
const SHOULDER = new THREE.Vector3(0.095, 0.313, 0.002);
const ARM_Y = [0.13, 0.3]; // the hands' band
const HAND_X = 0.15; // the face is narrower than this; hands are further out

/** Whether `q` (model space) is inside the right sleeve's tube (mirrored for the left). */
function inSleeve(q) {
  const m = new THREE.Vector3(Math.abs(q.x), q.y, q.z).sub(CUFF);
  const t = m.dot(INWARD);
  if (t < -0.03 || t > SLEEVE_LEN) return false;
  return m.addScaledVector(INWARD, -t).length() < SLEEVE_R;
}

/**
 * Splits `mesh` (indexed or not): `pick(corners)` gets a triangle's three
 * corners in model space and says which arm it belongs to, if any.
 */
function splitMesh(mesh, root, pick) {
  const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  const pos = geometry.getAttribute('position');
  const nor = geometry.getAttribute('normal');
  mesh.updateMatrixWorld(true);
  // From the mesh's space into the model root's space.
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);
  const normalM = new THREE.Matrix3().getNormalMatrix(toRoot);
  const keep = { pos: [], nor: [] };
  const sides = { left: { pos: [], nor: [] }, right: { pos: [], nor: [] } };
  const a = new THREE.Vector3();
  const n = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    c.set(0, 0, 0);
    const pts = [];
    for (let k = 0; k < 3; k++) {
      a.fromBufferAttribute(pos, i + k).applyMatrix4(toRoot);
      pts.push(a.clone());
      c.add(a);
    }
    c.divideScalar(3);
    const side = pick(pts, c);
    for (let k = 0; k < 3; k++) {
      if (side) {
        const p = pts[k];
        sides[side].pos.push(p.x, p.y, p.z);
        if (nor) {
          n.fromBufferAttribute(nor, i + k).applyMatrix3(normalM).normalize();
          sides[side].nor.push(n.x, n.y, n.z);
        }
      } else {
        // The rest stays in the mesh's own space.
        a.fromBufferAttribute(pos, i + k);
        keep.pos.push(a.x, a.y, a.z);
        if (nor) {
          n.fromBufferAttribute(nor, i + k);
          keep.nor.push(n.x, n.y, n.z);
        }
      }
    }
  }
  const build = part => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(part.pos, 3));
    if (part.nor.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(part.nor, 3));
    else g.computeVertexNormals();
    return g;
  };
  if (!sides.left.pos.length && !sides.right.pos.length) return null;
  mesh.geometry = build(keep);
  return { left: build(sides.left), right: build(sides.right) };
}

/**
 * Lifts the arms out of `model` (the loaded glTF scene, already placed).
 * Returns { left, right } pivots (THREE.Group at each shoulder, children of
 * the model) to rotate, or null if the pieces can't be found.
 */
export function makeArms(model) {
  let robe = null;
  let cream = null;
  model.traverse(o => {
    if (!o.isMesh || !o.material) return;
    const name = o.material.name || '';
    if (/cream/i.test(name)) cream = o;
    if (/blue/i.test(name)) robe = o;
  });
  if (!robe || !cream) return null;
  model.updateMatrixWorld(true);
  const inBand = q => q.y > ARM_Y[0] && q.y < ARM_Y[1];
  const sideOf = c => (c.x < 0 ? 'left' : 'right');
  // A sleeve: every corner inside that side's tube.
  const sleeves = splitMesh(robe, model, (pts, c) => (pts.every(q => inSleeve(q) && Math.sign(q.x) === Math.sign(c.x)) ? sideOf(c) : null));
  const hands = splitMesh(cream, model, (pts, c) => (pts.every(q => inBand(q) && Math.abs(q.x) > HAND_X) ? sideOf(c) : null));
  if (!sleeves || !hands) return null;
  const arms = {};
  for (const side of ['left', 'right']) {
    const sign = side === 'left' ? -1 : 1;
    const pivot = new THREE.Group();
    pivot.position.set(sign * SHOULDER.x, SHOULDER.y, SHOULDER.z);
    for (const [geometry, from] of [
      [sleeves[side], robe],
      [hands[side], cream],
    ]) {
      geometry.translate(-pivot.position.x, -pivot.position.y, -pivot.position.z);
      const piece = new THREE.Mesh(geometry, from.material);
      piece.castShadow = true;
      piece.receiveShadow = true;
      pivot.add(piece);
    }
    model.add(pivot);
    arms[side] = pivot;
  }
  return arms;
}
