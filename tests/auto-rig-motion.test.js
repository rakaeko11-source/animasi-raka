import test from "node:test";
import assert from "node:assert/strict";
import { AutoRigMotionController, getAutoRigActions } from "../src/animation/auto-rig-motion.js";

function makeSkeleton(names){
  return {bones:names.map(name=>({name,rotation:{x:0,y:0,z:0},position:{x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z}}}))};
}
const profiles={
 humanoid:["hips","spine","chest","head","leftUpperLeg","rightUpperLeg","leftLowerLeg","rightLowerLeg","leftUpperArm","rightUpperArm","rightLowerArm"],
 quadruped:["root","spine","head","tail","frontLeftUpper","frontRightUpper","rearLeftUpper","rearRightUpper","frontLeftLower","frontRightLower","rearLeftLower","rearRightLower"],
 avian:["root","head","tail","leftWing","rightWing","leftWingTip","rightWingTip","leftLeg","rightLeg"],
 serpentine:["root","bodyFront","bodyMid","bodyRear","head","tail","neck"],
 insectoid:["root","head","abdomen","leftAntenna","rightAntenna","frontLeftLeg","middleRightLeg","rearLeftLeg","frontRightLeg","middleLeftLeg","rearRightLeg","leftWing","rightWing"]
};

test("exposes species-appropriate actions for all universal profiles",()=>{
 for(const [type,names] of Object.entries(profiles)){
  const actions=getAutoRigActions(type);
  assert.ok(actions.includes("idle"));
  const controller=new AutoRigMotionController(makeSkeleton(names),type);
  assert.equal(controller.supports(actions.at(-1)),true);
 }
 assert.deepEqual(getAutoRigActions("unknown"),[]);
});

test("blends action changes continuously rather than snapping poses",()=>{
 const controller=new AutoRigMotionController(makeSkeleton(profiles.humanoid),"humanoid");
 controller.setAction("wave");
 const first=controller.update(1/60,{action:"wave"});
 const arm=controller.bones.get("rightUpperArm").rotation.z;
 assert.ok(first.ok);
 assert.ok(arm>0&&arm<0.72,"first frame should ease toward target");
 for(let i=0;i<120;i++)controller.update(1/60,{action:"wave"});
 assert.ok(controller.bones.get("rightUpperArm").rotation.z>0.65);
 const beforeReturn=controller.bones.get("rightUpperArm").rotation.z;
 controller.update(1/60,{action:"idle"});
 assert.ok(controller.bones.get("rightUpperArm").rotation.z<beforeReturn,"switching to idle should blend the arm back toward rest pose");
});

test("walk cycle changes opposing limbs and energy changes phase and stride",()=>{
 const highEnergy=new AutoRigMotionController(makeSkeleton(profiles.humanoid),"humanoid");
 const lowEnergy=new AutoRigMotionController(makeSkeleton(profiles.humanoid),"humanoid");
 for(let i=0;i<30;i++){
  highEnergy.update(1/60,{action:"walk",speed:1,energy:1});
  lowEnergy.update(1/60,{action:"walk",speed:1,energy:0.2});
 }
 const left=highEnergy.bones.get("leftUpperLeg").rotation.x;
 const right=highEnergy.bones.get("rightUpperLeg").rotation.x;
 assert.notEqual(left,right,"opposing legs must occupy different phases");
 assert.ok(highEnergy.phase>lowEnergy.phase,"lower energy must reduce gait phase progression");
 assert.ok(Math.abs(left-lowEnergy.bones.get("leftUpperLeg").rotation.x)>0.01,"energy must measurably change leg stride");
});

test("humanoid wind and mood produce measurable pose changes",()=>{
 const calmWind=new AutoRigMotionController(makeSkeleton(profiles.humanoid),"humanoid");
 const windy=new AutoRigMotionController(makeSkeleton(profiles.humanoid),"humanoid");
 const alert=new AutoRigMotionController(makeSkeleton(profiles.humanoid),"humanoid");
 const tired=new AutoRigMotionController(makeSkeleton(profiles.humanoid),"humanoid");
 const playful=new AutoRigMotionController(makeSkeleton(profiles.humanoid),"humanoid");
 const tiredWalk=new AutoRigMotionController(makeSkeleton(profiles.humanoid),"humanoid");
 for(let i=0;i<30;i++){
  calmWind.update(1/60,{action:"idle",wind:0,mood:"calm"});
  windy.update(1/60,{action:"idle",wind:0.8,mood:"calm"});
  alert.update(1/60,{action:"idle",mood:"alert"});
  tired.update(1/60,{action:"idle",mood:"tired"});
  playful.update(1/60,{action:"walk",mood:"playful"});
  tiredWalk.update(1/60,{action:"walk",mood:"tired"});
 }
 assert.ok(Math.abs(windy.bones.get("spine").rotation.z-calmWind.bones.get("spine").rotation.z)>0.001,
  "wind must sway the humanoid spine");
 assert.ok(Math.abs(alert.bones.get("chest").rotation.x-tired.bones.get("chest").rotation.x)>0.001,
  "alert and tired moods must change breathing/posture amplitude");
 assert.ok(Math.abs(playful.bones.get("leftUpperLeg").rotation.x-tiredWalk.bones.get("leftUpperLeg").rotation.x)>0.001,
  "playful and tired moods must change gait stride");
});

test("supports environment and mood values without non-finite transforms",()=>{
 for(const [type,names] of Object.entries(profiles)){
  const controller=new AutoRigMotionController(makeSkeleton(names),type);
  for(const action of getAutoRigActions(type)){
   const result=controller.update(1/30,{action,speed:1.2,energy:0.65,intensity:0.8,slope:-0.6,wind:0.7,mood:"alert"});
   assert.equal(result.ok,true,type+":"+action);
   for(const bone of controller.bones.values())for(const axis of ["x","y","z"])assert.ok(Number.isFinite(bone.rotation[axis]));
  }
 }
});

test("rejects unsupported actions and restores captured rest pose",()=>{
 const skeleton=makeSkeleton(profiles.humanoid);
 const controller=new AutoRigMotionController(skeleton,"humanoid");
 assert.equal(controller.setAction("gallop"),false);
 controller.update(0.05,{action:"run"});
 controller.reset();
 for(const bone of skeleton.bones)assert.deepEqual(bone.rotation,{x:0,y:0,z:0});
});

test("humanoid gait uses longer stance, swing knee flexion and opposing arm motion",()=>{
 const controller=new AutoRigMotionController(makeSkeleton(profiles.humanoid),"humanoid");
 controller.setAction("walk");
 for(let i=0;i<10;i++)controller.update(0.05,{action:"walk",speed:1,energy:1});
 const leftKnee=controller.bones.get("leftLowerLeg").rotation.x;
 const rightKnee=controller.bones.get("rightLowerLeg").rotation.x;
 const leftArm=controller.bones.get("leftUpperArm").rotation.x;
 const rightArm=controller.bones.get("rightUpperArm").rotation.x;
 assert.notEqual(leftKnee,rightKnee,"opposite legs should occupy different gait phases");
 assert.notEqual(leftArm,rightArm,"arms should counter-swing rather than mirror the legs");
 assert.ok(Math.abs(leftKnee)<1.1&&Math.abs(rightKnee)<1.1,"knee flexion should remain within a plausible walk range");
 assert.ok(Number.isFinite(controller.bones.get("hips").position.y));
});
