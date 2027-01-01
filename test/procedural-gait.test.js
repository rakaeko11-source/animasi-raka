import test from "node:test";
import assert from "node:assert/strict";
import { ProceduralGaitController } from "../src/characters/procedural-gait.js";

function joint(x=0,y=0,z=0) {
  return { rotation: { x, y, z, set(a,b,c){this.x=a;this.y=b;this.z=c;} } };
}
function root(y=0,x=0,z=0) {
  return { position:{y}, rotation:joint(x,0,z).rotation };
}

test("gait preserves non-zero rest height and restores original pose", () => {
  const r=root(1.25,.12,-.08);
  const legs=[joint(.1,.02,0),joint(-.1,-.02,0)];
  const arms=[joint(.2,0,.03),joint(-.2,0,-.03)];
  const torso=joint(.03,.04,.02), head=joint(-.02,0,.01);
  const gait=new ProceduralGaitController({root:r,legs,arms,torso,head});
  for(let i=0;i<60;i++) gait.update(1/60,{walking:true,speed:1});
  assert.ok(r.position.y>1.20 && r.position.y<1.35);
  gait.reset();
  assert.equal(r.position.y,1.25);
  assert.equal(r.rotation.x,.12);
  assert.equal(r.rotation.z,-.08);
  assert.equal(legs[0].rotation.x,.1);
  assert.equal(arms[0].rotation.z,.03);
  assert.equal(torso.rotation.y,.04);
  assert.equal(head.rotation.x,-.02);
});
