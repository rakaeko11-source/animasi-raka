/**
 * Lightweight procedural motion layer for the browser auto-rig studio.
 * In-place skeletal motion with continuous phase, rest-pose offsets and
 * exponential pose blending. It is a preview controller, not a mocap/IK solver.
 */
const ACTIONS = Object.freeze({
  humanoid: ["idle","walk","run","jump","wave"],
  quadruped: ["idle","walk","trot","gallop","run","jump"],
  avian: ["idle","walk","hop","flap","glide","takeoff","land","fly"],
  serpentine: ["idle","slither","swim","coil","strike"],
  insectoid: ["idle","crawl","walk","run","climb","fly"]
});
const MOTION_BONES = Object.freeze({
  humanoid: ["hips","spine","chest","head","leftUpperLeg","rightUpperLeg","leftLowerLeg","rightLowerLeg","leftFoot","rightFoot","leftUpperArm","rightUpperArm","leftLowerArm","rightLowerArm","leftHand","rightHand"],
  quadruped: ["root","spine","head","frontLeftUpper","frontRightUpper","rearLeftUpper","rearRightUpper","frontLeftLower","frontRightLower","rearLeftLower","rearRightLower","tail"],
  avian: ["root","head","leftWing","rightWing","leftWingTip","rightWingTip","leftLeg","rightLeg","tail"],
  serpentine: ["root","bodyFront","bodyMid","bodyRear","neck","head","tail"],
  insectoid: ["root","thorax","head","abdomen","frontLeftLeg","frontRightLeg","middleLeftLeg","middleRightLeg","rearLeftLeg","rearRightLeg","leftWing","rightWing","leftAntenna","rightAntenna"]
});
export function getAutoRigMotionBoneNames(type){ return [...(MOTION_BONES[type]||[])]; }

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const finite=(v,fallback)=>Number.isFinite(Number(v))?Number(v):fallback;
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

export function getAutoRigActions(type){
  return [...(ACTIONS[type]||[])];
}

export class AutoRigMotionController {
  constructor(skeleton,type,{blendSpeed=7.5,frequency=1.8}={}){
    if(!skeleton?.bones?.length) throw new Error("AutoRigMotionController requires a skeleton with bones.");
    if(!ACTIONS[type]) throw new Error("Unsupported motion anatomy: "+type);
    this.type=type;
    this.bones=new Map(skeleton.bones.map(b=>[b.name,b]));
    this.rest=new Map();
    for(const bone of skeleton.bones){
      this.rest.set(bone.name,{
        rotation:{x:bone.rotation.x,y:bone.rotation.y,z:bone.rotation.z},
        position:bone.position?{x:bone.position.x,y:bone.position.y,z:bone.position.z}:null
      });
    }
    this.blendSpeed=clamp(finite(blendSpeed,7.5),1,20);
    this.frequency=clamp(finite(frequency,1.8),0.2,5);
    this.phase=0;
    this.action="idle";
    this.blend=1;
    this.lastOffsets=new Map();
  }
  supports(action){return (ACTIONS[this.type]||[]).includes(action);}
  setAction(action){
    if(!this.supports(action)) return false;
    this.action=action;
    return true;
  }
  update(deltaSeconds,environment={}){
    const dt=clamp(finite(deltaSeconds,0),0,0.05);
    const action=environment.action??this.action;
    if(!this.supports(action)) return {ok:false,reason:"unsupported-action",action};
    this.action=action;
    const speed=clamp(finite(environment.speed,1),0,2.5);
    const energy=clamp(finite(environment.energy,1),0,1);
    const intensity=clamp(finite(environment.intensity,1),0,1);
    const slope=clamp(finite(environment.slope,0),-1,1);
    const wind=clamp(finite(environment.wind,0),0,1);
    const mood=environment.mood||"calm";
    const moving=!["idle","glide"].includes(action);
    const pace=speed*(0.45+energy*0.55);
    this.phase+=dt*this.frequency*pace*Math.PI*2;
    const p=this.phase, offsets=new Map(), positionOffsets=new Map();
    const put=(name,axis,value)=>{
      if(!this.bones.has(name)) return;
      const current=offsets.get(name)||{x:0,y:0,z:0};
      current[axis]=value*intensity;
      offsets.set(name,current);
    };
    const add=(name,axis,value)=>{
      if(!this.bones.has(name)) return;
      const current=offsets.get(name)||{x:0,y:0,z:0};
      current[axis]+=value*intensity;
      offsets.set(name,current);
    };
    const sin=(phase,amp)=>Math.sin(phase)*amp;
    const move=(name,axis,value)=>{if(!this.bones.has(name))return;const current=positionOffsets.get(name)||{x:0,y:0,z:0};current[axis]=value*intensity;positionOffsets.set(name,current)};
    const walk=["walk","run","trot","gallop","crawl","climb","slither","swim","hop"].includes(action);
    const fast=["run","gallop"].includes(action);
    const moodStrideScale=this.type==="humanoid"
      ? (mood==="alert"?1.08:mood==="tired"?0.68:mood==="playful"?1.12:1)
      : 1;
    const stride=(fast?0.82:0.52)*(0.5+energy*0.5)*moodStrideScale;
    const idleScale=mood==="alert"?1.7:mood==="tired"?0.45:mood==="playful"?1.3:1;

    if(this.type==="humanoid"){
      if(walk){
        // A human gait is asymmetric: stance occupies about 62% of the cycle,
        // while the shorter swing phase includes knee flexion and foot recovery.
        const gaitPhase=p*(fast?0.82:0.52); // ~0.94 Hz walk, ~1.48 Hz run at default controller rate
        const sample=(phase)=>{
          const t=((phase%(Math.PI*2))+Math.PI*2)%(Math.PI*2)/(Math.PI*2);
          const stance=0.62, swing=(t-stance)/(1-stance);
          const smooth=v=>v*v*(3-2*v);
          let hip,knee,ankle;
          if(t<stance){
            const q=t/stance;
            hip=0.22-0.58*smooth(q); // controlled extension through stance
            knee=0.10+0.18*Math.sin(Math.PI*q); // loading response then extension
            ankle=-0.08+0.22*smooth(q); // roll from heel toward toe
          }else{
            const q=clamp(swing,0,1);
            hip=-0.36+0.78*smooth(q); // swing leg advances
            knee=0.12+0.78*Math.sin(Math.PI*q); // flex for clearance, extend before contact
            ankle=0.14-0.28*smooth(q);
          }
          return {hip,knee,ankle,stance:t<stance?1:0};
        };
        const left=sample(gaitPhase),right=sample(gaitPhase+Math.PI);
        put("leftUpperLeg","x",left.hip*stride/0.52);
        put("rightUpperLeg","x",right.hip*stride/0.52);
        put("leftLowerLeg","x",left.knee*(fast?1.08:1));
        put("rightLowerLeg","x",right.knee*(fast?1.08:1));
        put("leftFoot","x",left.ankle);
        put("rightFoot","x",right.ankle);
        // Arms counter-swing against the legs; elbows remain softly flexed.
        put("leftUpperArm","x",-left.hip*0.62);
        put("rightUpperArm","x",-right.hip*0.62);
        put("leftLowerArm","x",-0.18+Math.max(0,left.hip)*0.18);
        put("rightLowerArm","x",-0.18+Math.max(0,right.hip)*0.18);
        // Pelvis counter-rotation and small lateral weight transfer.
        put("hips","y",sin(p,0.035));
        put("hips","z",sin(p,0.045));
        put("spine","z",fast?-0.065:-0.018);
        move("hips","y",Math.abs(sin(p*2,fast?0.055:0.025)));
        // Chest and head stabilize against lower-body motion.
        put("chest","z",-sin(p,0.018));
        put("head","z",-sin(p,0.012));
      }
      if(action==="jump"){
        const legSpan=(this.bones.get("leftUpperLeg")?.position?.length?.()||0.25)+(this.bones.get("leftLowerLeg")?.position?.length?.()||0.25);
        move("hips","y",Math.max(0,Math.sin(p))*legSpan*0.7);
        put("leftUpperLeg","x",-0.48);put("rightUpperLeg","x",-0.48);
        put("leftLowerLeg","x",0.82);put("rightLowerLeg","x",0.82);
        put("leftUpperArm","x",0.55);put("rightUpperArm","x",0.55);put("spine","x",-0.10);
      }
      if(action==="wave"){put("rightUpperArm","z",0.92+sin(p*2,0.12));put("rightLowerArm","z",-0.48+sin(p*2,0.42));put("rightHand","z",sin(p*2,0.38));put("head","y",sin(p*0.5,0.05));}
      put("head","y",sin(p*0.45,action==="idle"?0.025*idleScale:0.012));
      put("chest","x",sin(p*2,action==="idle"?0.045:0.018));
      if(action==="idle"){move("chest","y",sin(p*2,0.006*idleScale));put("spine","x",sin(p*2,0.012*idleScale));}
    }else if(this.type==="quadruped"){
      if(walk){
        const phases=action==="trot"?[p,p+Math.PI,p+Math.PI,p]:[p,p+Math.PI,p+Math.PI*0.72,p+Math.PI*1.72];
        ["frontLeftUpper","frontRightUpper","rearLeftUpper","rearRightUpper"].forEach((n,i)=>put(n,"x",sin(phases[i],stride)));
        ["frontLeftLower","frontRightLower","rearLeftLower","rearRightLower"].forEach((n,i)=>put(n,"x",Math.max(0,-sin(phases[i],0.42))));
        put("spine","z",sin(p*2,fast?0.075:0.025));put("head","x",sin(p*2,0.035));
      }
      if(action==="jump") for(const n of ["frontLeftUpper","frontRightUpper","rearLeftUpper","rearRightUpper"])put(n,"x",-0.42);
      put("tail","y",sin(p*0.55,0.18)+wind*0.12);put("tail","z",sin(p*0.8,0.06));
    }else if(this.type==="avian"){
      const flap=["flap","takeoff","fly"].includes(action);
      if(flap){put("leftWing","z",sin(p,0.85));put("rightWing","z",-sin(p,0.85));put("leftWingTip","z",sin(p+0.4,0.5));put("rightWingTip","z",-sin(p+0.4,0.5));}
      if(action==="glide"){put("leftWing","z",0.08);put("rightWing","z",-0.08);put("leftWingTip","z",0.04);put("rightWingTip","z",-0.04);}
      if(action==="walk"||action==="hop"){put("leftLeg","x",sin(p,0.4));put("rightLeg","x",sin(p+Math.PI,0.4));}
      if(action==="hop"){put("leftLeg","x",-0.5);put("rightLeg","x",-0.5);}
      if(action==="land"){put("leftWing","z",-0.3);put("rightWing","z",0.3);put("leftLeg","x",0.55);put("rightLeg","x",0.55);}
      put("tail","x",sin(p*2,0.06)+wind*0.08);put("head","y",sin(p*0.4,0.025));
    }else if(this.type==="serpentine"){
      const active=["slither","swim","strike","coil"].includes(action);
      const amp=action==="strike"?0.08:action==="coil"?0.14:action==="swim"?0.32:0.25;
      if(active){put("bodyFront","y",sin(p,amp));put("bodyMid","y",sin(p-0.8,amp*1.2));put("bodyRear","y",sin(p-1.6,amp*1.45));put("tail","y",sin(p-2.4,amp*1.7));}
      if(action==="coil"){put("bodyFront","z",0.22);put("bodyMid","z",-0.32);put("bodyRear","z",0.38);}
      if(action==="strike"){put("neck","x",-0.38);put("head","x",-0.24);}
      put("head","y",sin(p*0.35,0.035));
    }else if(this.type==="insectoid"){
      if(walk){
        const tripods=[["frontLeftLeg","middleRightLeg","rearLeftLeg"],["frontRightLeg","middleLeftLeg","rearRightLeg"]];
        tripods[0].forEach(n=>put(n,"x",sin(p,stride*0.8)));
        tripods[1].forEach(n=>put(n,"x",sin(p+Math.PI,stride*0.8)));
      }
      if(action==="fly"){put("leftWing","z",sin(p,0.9));put("rightWing","z",-sin(p,0.9));}
      put("abdomen","y",sin(p*2,0.035));put("head","y",sin(p*0.4,0.02));
      put("leftAntenna","z",sin(p*1.4,0.13));put("rightAntenna","z",-sin(p*1.4,0.13));
    }
    // Small natural idle motion is retained while transitioning between actions.
    if(action==="idle"){
      put(this.type==="humanoid"?"chest":this.type==="serpentine"?"bodyMid":"spine","x",sin(p*0.7,0.012*idleScale));
    }
    // Wind adds a small, counterbalanced torso sway to humanoids. Hair and loose
    // clothing still need dedicated secondary-motion bones or simulation.
    if(this.type==="humanoid"&&wind>0){
      const sway=sin(p*0.55+0.4,wind*0.05);
      add("spine","z",sway);
      add("chest","z",-sway*0.52);
      add("head","z",-sway*0.28);
    }
    // Environment response: slope lean, wind response and fatigue-scaled motion.
    const rootName=this.type==="humanoid"?"hips":"root";
    if(this.bones.has(rootName)){put(rootName,"x",slope*0.12);put(rootName,"z",-slope*0.045);}
    if(this.type==="avian"&&wind>0) {put("leftWing","x",wind*0.12);put("rightWing","x",wind*0.12);}
    const blend=1-Math.exp(-this.blendSpeed*dt);
    let changed=0;
    for(const [name,bone] of this.bones){
      const rest=this.rest.get(name),target=offsets.get(name)||{x:0,y:0,z:0};
      const positionTarget=positionOffsets.get(name)||{x:0,y:0,z:0};
      if(rest.position&&bone.position){for(const axis of ["x","y","z"]){const desired=rest.position[axis]+positionTarget[axis];bone.position[axis]+= (desired-bone.position[axis])*blend;}}
      for(const axis of ["x","y","z"]){
        const desired=rest.rotation[axis]+target[axis];
        bone.rotation[axis]+=angleDelta(bone.rotation[axis],desired)*blend;
      }
      if(Math.abs(target.x)+Math.abs(target.y)+Math.abs(target.z)>1e-5)changed++;
    }
    this.lastOffsets=offsets;
    for(const [name,offset] of positionOffsets)this.lastOffsets.set(name,offset);
    return {ok:true,action,rigType:this.type,phase:p,blend,animatedBones:changed,environment:{speed,energy,slope,wind,mood}};
  }
  reset(){
    for(const [name,bone] of this.bones){
      const rest=this.rest.get(name);
      for(const axis of ["x","y","z"])bone.rotation[axis]=rest.rotation[axis];
      if(rest.position&&bone.position)bone.position.set(rest.position.x,rest.position.y,rest.position.z);
    }
    this.action="idle";this.phase=0;this.lastOffsets.clear();
    return true;
  }
}
