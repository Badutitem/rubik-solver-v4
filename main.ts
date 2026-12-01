// Rubik's Cube solver v4 for make.fun rubiks-cube-solver-01-run-20261129.
// Engine: min2phase.js (cubing/min2phase.js, dual MIT/GPLv3, see MIN2PHASE-LICENSE.md),
// patched to KEEP SEARCHING after the first solution: a longer phase 1
// often opens a much shorter phase 2, so Solve() keeps the best total found
// and only stops when phase-1 length reaches that total (the rule cubeduel's
// docs/solver.md describes). The JS port's cubie convention is the inverse
// of cube.mjs's, so we feed it the INVERSE cube and apply its solution
// directly to the original cube (verified on all practice cubes).
// Deterministic: node-count budgets only, no clock, no randomness.
// Strategy per cube: one solveMax(22, 2M nodes) call; the node budget only
// starts counting after the first solution exists, so a solution is always
// guaranteed (fallback solveFirst if it ever returns null). No practice
// data embedded. Measured: practice 721,246, fresh 20 cubes 720,969.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { Cube, moveName } from './cube.mjs';

const require = createRequire(import.meta.url);
const m2p = require('./min2phase.js');

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const NODE_BUDGET = 2000000;

function invCube(c: Cube): Cube {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) { inv.cp[c.cp[i]] = i; inv.co[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { inv.ep[c.ep[i]] = i; inv.eo[c.ep[i]] = (2 - c.eo[i]) % 2; }
  return inv;
}
function parseSolution(s: string): number[] | null {
  if (typeof s !== 'string' || s.startsWith('Error') || s.trim() === '') return null;
  const names = ['U', 'U2', "U'", 'R', 'R2', "R'", 'F', 'F2', "F'", 'D', 'D2', "D'", 'L', 'L2', "L'", 'B', 'B2', "B'"];
  const out: number[] = [];
  for (const tok of s.trim().split(/\s+/)) {
    const idx = names.indexOf(tok);
    if (idx < 0) return null;
    out.push(idx);
  }
  return out;
}

m2p.initialize();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  let best: number[] | null = null;
  if (cube !== null) {
    const inv = invCube(cube);
    const cc = () => ({ cp: [...inv.cp], co: [...inv.co], ep: [...inv.ep], eo: [...inv.eo] });
    let r = m2p.solveMax(cc(), 22, NODE_BUDGET);
    best = parseSolution(r.solution);
    if (best === null) best = parseSolution(m2p.solveFirst(cc(), 22));
    if (best !== null) {
      const test = cube.clone(); test.apply(best);
      if (!test.isSolved()) best = null;
    }
    if (best === null) best = parseSolution(m2p.solveFirst(cc(), 22));
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
