import test from "node:test";
import assert from "node:assert/strict";
import {
  getAutoRigProfileNames, buildAutoRigDefinition, computeAutoSkinWeights
} from "../src/characters/procedural-auto-rig.js";
import { getAutoRigActions, getAutoRigMotionBoneNames } from "../src/animation/auto-rig-motion.js";
import { analyzeMeshTopology } from "../src/characters/procedural-auto-rig.js";

const bounds={min:{x:-1,y:0,z:-0.5},max:{x:1,y:2,z:0.5}};

test("offers universal anatomical templates, not a character-locked rig",()=>{
  assert.deepEqual(getAutoRigProfileNames(),["humanoid","quadruped","avian","serpentine","insectoid"]);
  for(const type of getAutoRigProfileNames()){
    const rig=buildAutoRigDefinition(bounds,type);
    assert.ok(rig.joints.length>=5,type);
    assert.ok(rig.joints.some(j=>j.name==="head") || type==="serpentine");
    assert.ok(rig.segments.length>0,type);
  }
});

test("builds parented humanoid skeleton points inside mesh bounds",()=>{
  const rig=buildAutoRigDefinition(bounds,"humanoid");
  assert.equal(rig.joints[0].name,"hips");
  assert.equal(rig.joints.find(j=>j.name==="head").parent,"neck");
  for(const joint of rig.joints){
    assert.ok(joint.position.every(Number.isFinite));
    assert.ok(joint.position[1]>=0 && joint.position[1]<=2);
  }
});

test("computes four normalized skin influences for every vertex",()=>{
  const rig=buildAutoRigDefinition(bounds,"humanoid");
  const weights=computeAutoSkinWeights(new Float32Array([0,0.1,0, 0,1,0, 0,1.9,0]),rig);
  assert.equal(weights.skinIndex.length,12);
  assert.equal(weights.skinWeight.length,12);
  for(let i=0;i<weights.skinWeight.length;i+=4){
    const sum=weights.skinWeight[i]+weights.skinWeight[i+1]+weights.skinWeight[i+2]+weights.skinWeight[i+3];
    assert.ok(Math.abs(sum-1)<1e-5);
  }
  assert.ok([...weights.skinIndex].every(i=>i>=0 && i<rig.segments.length));
  assert.ok(rig.segments.some(segment=>segment.name==="hips"),"root hips must be a skin influence");
  const hipsIndex=rig.segments.findIndex(segment=>segment.name==="hips");
  const hipsVertex=computeAutoSkinWeights([0,0.96,0],rig,4);
  assert.ok([...hipsVertex.skinIndex.slice(0,4)].includes(hipsIndex),"vertices near hips should be influenced by root");
});

test("rejects unsupported anatomy and invalid geometry",()=>{
  assert.throws(()=>buildAutoRigDefinition(bounds,"dragon"),/Unsupported/);
  assert.throws(()=>buildAutoRigDefinition({min:{x:0,y:0,z:0},max:{x:0,y:1,z:1}}),/degenerate/);
  assert.throws(()=>computeAutoSkinWeights([0,1],buildAutoRigDefinition(bounds)),/flat xyz/);
});


test("rejects non-finite vertex coordinates and malformed rig definitions",()=>{
  const rig=buildAutoRigDefinition(bounds,"humanoid");
  assert.throws(()=>computeAutoSkinWeights([0,NaN,0],rig),/finite numbers/);
  assert.throws(()=>computeAutoSkinWeights([0,Infinity,0],rig),/finite numbers/);
  assert.throws(()=>computeAutoSkinWeights([0,0,0],{segments:[]}),/at least one bone segment/);
});

test("supports one through four influences and clamps invalid counts",()=>{
  const rig=buildAutoRigDefinition(bounds,"humanoid");
  for(const count of [1,2,3,4,0,99,NaN]){
    const result=computeAutoSkinWeights([0,1,0],rig,count);
    const weights=[...result.skinWeight];
    assert.equal(weights.length,4);
    assert.ok(Math.abs(weights.reduce((a,b)=>a+b,0)-1)<1e-5);
    assert.equal(weights.filter(v=>v>0).length,Number.isFinite(count)?Math.max(1,Math.min(4,Math.trunc(count))):4);
  }
});


test("adds missing anatomical controls for strike, flight and insectoid motion",()=>{
  const serpentine=buildAutoRigDefinition(bounds,"serpentine");
  assert.ok(serpentine.joints.some(j=>j.name==="neck"));
  const insectoid=buildAutoRigDefinition(bounds,"insectoid");
  for(const name of ["leftWing","rightWing","leftAntenna","rightAntenna"]) assert.ok(insectoid.joints.some(j=>j.name===name),name);
});


test("every procedural motion control resolves to a real bone in its anatomy profile",()=>{
  for(const type of getAutoRigProfileNames()){
    const rig=buildAutoRigDefinition(bounds,type);
    const names=new Set(rig.joints.map(j=>j.name));
    for(const name of getAutoRigMotionBoneNames(type)) assert.ok(names.has(name),type+" missing motion bone "+name);
    assert.ok(getAutoRigActions(type).length>=5,type+" has too few actions");
  }
  assert.ok(getAutoRigActions("avian").includes("fly"));
});


test("analyzes disconnected mesh islands and rejects invalid triangle indices",()=>{
  const geometry={attributes:{position:{count:6}},index:{array:new Uint16Array([0,1,2,3,4,5])}};
  const result=analyzeMeshTopology(geometry);
  assert.equal(result.available,true);
  assert.equal(result.componentCount,2);
  assert.equal(result.triangleCount,2);
  assert.equal(result.largestComponentVertexCount,3);
  assert.equal(result.isolatedVertexCount,0);
  assert.throws(()=>analyzeMeshTopology({attributes:{position:{count:3}},index:{array:new Uint16Array([0,1,4])}}),/missing vertex/);
});
test("reports topology unavailable rather than inventing components for non-indexed geometry",()=>{
  const result=analyzeMeshTopology({attributes:{position:{count:9}}});
  assert.equal(result.available,false);
  assert.equal(result.componentCount,null);
});
