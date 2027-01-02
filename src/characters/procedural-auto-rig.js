/**
 * Deterministic browser-side auto-rigging.
 *
 * This reproduces the useful pipeline stages (mesh bounds -> semantic joint
 * template -> parented skeleton -> per-vertex skin weights) without an AI model,
 * remote API, token, credit, GPU worker or external service. It is a template
 * fitter, NOT a learned UniRig replacement; unusual topology needs review.
 */
const PROFILES = Object.freeze({
  humanoid: [
    ["hips",null,0,0.48,0],["spine","hips",0,0.59,0],["chest","spine",0,0.73,0],
    ["neck","chest",0,0.86,0],["head","neck",0,0.95,0],
    ["leftClavicle","chest",-0.13,0.77,0],["leftUpperArm","leftClavicle",-0.25,0.74,0],
    ["leftLowerArm","leftUpperArm",-0.40,0.51,0],["leftHand","leftLowerArm",-0.46,0.30,0],
    ["rightClavicle","chest",0.13,0.77,0],["rightUpperArm","rightClavicle",0.25,0.74,0],
    ["rightLowerArm","rightUpperArm",0.40,0.51,0],["rightHand","rightLowerArm",0.46,0.30,0],
    ["leftThumbProximal","leftHand",-0.49,0.27,0.035],["leftThumbDistal","leftThumbProximal",-0.52,0.24,0.055],
    ["leftIndexProximal","leftHand",-0.485,0.23,0],["leftIndexDistal","leftIndexProximal",-0.49,0.17,0],
    ["leftMiddleProximal","leftHand",-0.46,0.22,0],["leftMiddleDistal","leftMiddleProximal",-0.46,0.15,0],
    ["leftRingProximal","leftHand",-0.435,0.23,0],["leftRingDistal","leftRingProximal",-0.43,0.17,0],
    ["leftLittleProximal","leftHand",-0.41,0.25,0],["leftLittleDistal","leftLittleProximal",-0.40,0.20,0],
    ["rightThumbProximal","rightHand",0.49,0.27,0.035],["rightThumbDistal","rightThumbProximal",0.52,0.24,0.055],
    ["rightIndexProximal","rightHand",0.485,0.23,0],["rightIndexDistal","rightIndexProximal",0.49,0.17,0],
    ["rightMiddleProximal","rightHand",0.46,0.22,0],["rightMiddleDistal","rightMiddleProximal",0.46,0.15,0],
    ["rightRingProximal","rightHand",0.435,0.23,0],["rightRingDistal","rightRingProximal",0.43,0.17,0],
    ["rightLittleProximal","rightHand",0.41,0.25,0],["rightLittleDistal","rightLittleProximal",0.40,0.20,0],
    ["leftUpperLeg","hips",-0.12,0.34,0],["leftLowerLeg","leftUpperLeg",-0.12,0.12,0],
    ["leftFoot","leftLowerLeg",-0.12,0.025,0.09],["leftToes","leftFoot",-0.12,0.015,0.19],
    ["rightUpperLeg","hips",0.12,0.34,0],["rightLowerLeg","rightUpperLeg",0.12,0.12,0],
    ["rightFoot","rightLowerLeg",0.12,0.025,0.09],["rightToes","rightFoot",0.12,0.015,0.19]
  ],
  quadruped: [
    ["root",null,0,0.48,0],["spine","root",0,0.58,0],["neck","spine",0,0.72,0],["head","neck",0,0.82,0],
    ["frontLeftUpper","spine",-0.25,0.55,0],["frontLeftLower","frontLeftUpper",-0.25,0.24,0],["frontLeftPaw","frontLeftLower",-0.25,0.04,0.08],
    ["frontRightUpper","spine",0.25,0.55,0],["frontRightLower","frontRightUpper",0.25,0.24,0],["frontRightPaw","frontRightLower",0.25,0.04,0.08],
    ["rearLeftUpper","root",-0.25,0.38,0.20],["rearLeftLower","rearLeftUpper",-0.25,0.18,0.20],["rearLeftPaw","rearLeftLower",-0.25,0.04,0.28],
    ["rearRightUpper","root",0.25,0.38,0.20],["rearRightLower","rearRightUpper",0.25,0.18,0.20],["rearRightPaw","rearRightLower",0.25,0.04,0.28],
    ["tail","root",0,0.52,0.42]
  ],
  avian: [
    ["root",null,0,0.46,0],["spine","root",0,0.58,0],["neck","spine",0,0.76,0],["head","neck",0,0.9,0],
    ["leftWing","spine",-0.48,0.68,0],["leftWingTip","leftWing",-0.95,0.66,0],["rightWing","spine",0.48,0.68,0],["rightWingTip","rightWing",0.95,0.66,0],
    ["leftLeg","root",-0.16,0.24,0],["rightLeg","root",0.16,0.24,0],["tail","root",0,0.46,0.42]
  ],
  serpentine: [
    ["root",null,0,0.5,0],["bodyFront","root",0,0.54,0.18],["bodyMid","bodyFront",0,0.52,0.48],["bodyRear","bodyMid",0,0.5,0.78],["neck","bodyFront",0,0.61,-0.02],["head","neck",0,0.68,-0.06],["tail","bodyRear",0,0.48,1]
  ],
  insectoid: [
    ["root",null,0,0.48,0],["thorax","root",0,0.62,0],["head","thorax",0,0.78,-0.08],["abdomen","thorax",0,0.58,0.24],
    ["frontLeftLeg","thorax",-0.32,0.56,-0.12],["frontRightLeg","thorax",0.32,0.56,-0.12],
    ["middleLeftLeg","thorax",-0.42,0.5,0.04],["middleRightLeg","thorax",0.42,0.5,0.04],
    ["rearLeftLeg","thorax",-0.32,0.44,0.24],["rearRightLeg","thorax",0.32,0.44,0.24],
    ["leftWing","thorax",-0.42,0.68,-0.02],["rightWing","thorax",0.42,0.68,-0.02],
    ["leftAntenna","head",-0.08,0.88,-0.10],["rightAntenna","head",0.08,0.88,-0.10]
  ]
});

const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const distanceToSegment = (p,a,b) => {
  const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
  const ap=[p[0]-a[0],p[1]-a[1],p[2]-a[2]];
  const den=ab[0]**2+ab[1]**2+ab[2]**2;
  const t=den ? clamp((ap[0]*ab[0]+ap[1]*ab[1]+ap[2]*ab[2])/den,0,1) : 0;
  return Math.hypot(p[0]-a[0]-t*ab[0],p[1]-a[1]-t*ab[1],p[2]-a[2]-t*ab[2]);
};

export function analyzeMeshTopology(geometry) {
  const position=geometry?.attributes?.position;
  const index=geometry?.index;
  if(!position?.count) throw new Error("Geometry position attribute is required for topology analysis.");
  if(!index?.array) return {available:false,vertexCount:position.count,triangleCount:null,componentCount:null,largestComponentVertexCount:null,isolatedVertexCount:null,reason:"non-indexed-geometry"};
  const vertexCount=position.count,indices=index.array;
  if(indices.length%3!==0) throw new Error("Triangle index count must be divisible by three.");
  const parent=new Int32Array(vertexCount),rank=new Uint8Array(vertexCount),used=new Uint8Array(vertexCount);
  for(let i=0;i<vertexCount;i++)parent[i]=i;
  const find=x=>{let root=x;while(parent[root]!==root)root=parent[root];while(parent[x]!==x){const next=parent[x];parent[x]=root;x=next;}return root;};
  const union=(a,b)=>{let ra=find(a),rb=find(b);if(ra===rb)return;if(rank[ra]<rank[rb])[ra,rb]=[rb,ra];parent[rb]=ra;if(rank[ra]===rank[rb])rank[ra]++;};
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    if(a>=vertexCount||b>=vertexCount||c>=vertexCount)throw new Error("Geometry index references a missing vertex.");
    used[a]=used[b]=used[c]=1;union(a,b);union(b,c);
  }
  const sizes=new Map();let isolatedVertexCount=0;
  for(let i=0;i<vertexCount;i++){if(!used[i])isolatedVertexCount++;const root=find(i);sizes.set(root,(sizes.get(root)||0)+1);}
  let largestComponentVertexCount=0;for(const size of sizes.values())largestComponentVertexCount=Math.max(largestComponentVertexCount,size);
  return {available:true,vertexCount,triangleCount:indices.length/3,componentCount:sizes.size,largestComponentVertexCount,isolatedVertexCount};
}

export function getAutoRigProfileNames() { return Object.keys(PROFILES); }

export function buildAutoRigDefinition(bounds, type="humanoid") {
  const template=PROFILES[type];
  if(!template) throw new Error("Unsupported auto-rig anatomy: "+type);
  const min=bounds?.min, max=bounds?.max;
  if(!min||!max) throw new Error("A geometry bounding box is required.");
  const size=[max.x-min.x,max.y-min.y,max.z-min.z];
  if(size.some(v=>!Number.isFinite(v)||v<=1e-5)) throw new Error("Mesh bounds are degenerate.");
  const center=[(min.x+max.x)/2,(min.y+max.y)/2,(min.z+max.z)/2];
  const joints=template.map(([name,parent,x,y,z])=>({
    name,parent,
    position:[center[0]+x*size[0],min.y+y*size[1],center[2]+z*size[2]]
  }));
  const byName=new Map(joints.map(j=>[j.name,j]));
  const segments=joints.filter(j=>j.parent).map(j=>({name:j.name,a:byName.get(j.parent).position,b:j.position}));
  // Root joints must also influence vertices near the body core; otherwise the root bone never skins any vertex.
  for(const joint of joints.filter(j=>!j.parent)) segments.unshift({name:joint.name,a:joint.position,b:joint.position});
  return {type,joints,segments,bounds:{min:[min.x,min.y,min.z],max:[max.x,max.y,max.z]}};
}

export function computeAutoSkinWeights(positions, definition, influenceCount=4) {
  if (!positions || typeof positions.length !== "number" || positions.length % 3) {
    throw new Error("Vertex positions must be a flat xyz array.");
  }
  if (!Array.from(positions).every(Number.isFinite)) {
    throw new Error("Vertex positions must contain only finite numbers.");
  }
  if (!Array.isArray(definition?.segments) || !definition.segments.length) {
    throw new Error("A rig definition with at least one bone segment is required.");
  }
  const requested = Number.isFinite(Number(influenceCount)) ? Math.trunc(Number(influenceCount)) : 4;
  const count = clamp(requested, 1, 4);
  const names=definition.segments.map(s=>s.name);
  const indices=[],weights=[];
  for(let i=0;i<positions.length;i+=3) {
    const p=[positions[i],positions[i+1],positions[i+2]];
    const nearest=definition.segments.map((s,index)=>({
      index,distance:distanceToSegment(p,s.a,s.b)
    })).sort((a,b)=>a.distance-b.distance).slice(0,count);
    const raw=nearest.map(v=>1/Math.max(v.distance,0.0001)**2);
    const total=raw.reduce((a,b)=>a+b,0)||1;
    for(let k=0;k<4;k++) {
      const item=nearest[k];
      indices.push(item?.index ?? nearest[0].index);
      weights.push(item ? raw[k]/total : 0);
    }
  }
  return {jointNames:names,skinIndex:new Uint16Array(indices),skinWeight:new Float32Array(weights)};
}

export function createAutoRiggedMesh(THREE, mesh, type="humanoid", options={}) {
  if(!THREE?.Bone||!THREE?.Skeleton||!THREE?.SkinnedMesh) throw new Error("Three.js skeletal classes are required.");
  if(!mesh?.isMesh||!mesh.geometry) throw new Error("A Three.js mesh with geometry is required.");
  const geometry=mesh.geometry.clone();
  geometry.computeBoundingBox();
  const definition=buildAutoRigDefinition(geometry.boundingBox,type);
  const position=geometry.getAttribute("position");
  if(!position) throw new Error("Mesh geometry has no position attribute.");
  const weighted=computeAutoSkinWeights(position.array,definition,options.influenceCount||4);
  const boneIndexByName=new Map(definition.joints.map((joint,index)=>[joint.name,index]));
  const skinIndices=Uint16Array.from(weighted.skinIndex,(segmentIndex)=>boneIndexByName.get(weighted.jointNames[segmentIndex]) ?? 0);
  geometry.setAttribute("skinIndex",new THREE.Uint16BufferAttribute(skinIndices,4));
  geometry.setAttribute("skinWeight",new THREE.Float32BufferAttribute(weighted.skinWeight,4));
  const bones=new Map();
  for(const joint of definition.joints) bones.set(joint.name,new THREE.Bone());
  for(const joint of definition.joints) {
    const bone=bones.get(joint.name); bone.name=joint.name;
    if(joint.parent) bones.get(joint.parent).add(bone);
    else bone.position.set(...joint.position);
    if(joint.parent) {
      const parent=definition.joints.find(j=>j.name===joint.parent);
      bone.position.set(joint.position[0]-parent.position[0],joint.position[1]-parent.position[1],joint.position[2]-parent.position[2]);
    }
  }
  const root=bones.get(definition.joints.find(j=>!j.parent).name);
  const skinned=new THREE.SkinnedMesh(geometry,mesh.material);
  skinned.name=mesh.name||"AutoRiggedMesh";
  skinned.position.copy(mesh.position); skinned.quaternion.copy(mesh.quaternion); skinned.scale.copy(mesh.scale);
  skinned.castShadow=mesh.castShadow; skinned.receiveShadow=mesh.receiveShadow;
  skinned.visible=mesh.visible; skinned.renderOrder=mesh.renderOrder;
  skinned.frustumCulled=mesh.frustumCulled; skinned.layers.mask=mesh.layers.mask;
  skinned.matrixAutoUpdate=mesh.matrixAutoUpdate; skinned.rotation.order=mesh.rotation.order;
  skinned.add(root);
  const skeleton=new THREE.Skeleton([...bones.values()]);
  skinned.bind(skeleton);
  skinned.userData={...mesh.userData,autoRig:{type,jointCount:bones.size,method:"procedural-template-distance-skinning",requiresReview:true}};
  return {mesh:skinned,skeleton,definition,report:{
    anatomy:type,jointCount:bones.size,vertexCount:position.count,
    skinWeightCount:weighted.skinWeight.length/4,normalized:true,
    method:"procedural-template-distance-skinning",requiresHumanReview:true
  }};
}


/**
 * Rig every mesh in a character as one coherent model.
 * All source mesh transforms are baked into model-local geometry so that
 * separate hair, clothing, body and accessory meshes share one skeleton.
 * This does not infer anatomy: the selected profile remains a template and
 * the resulting weights still require visual inspection.
 */
export function createAutoRiggedModel(THREE, model, type="humanoid", options={}) {
  if(!THREE?.Bone||!THREE?.Skeleton||!THREE?.SkinnedMesh||!THREE?.Matrix4) {
    throw new Error("Three.js skeletal and matrix classes are required.");
  }
  if(!model?.isObject3D) throw new Error("A Three.js character Group/Object3D is required.");
  model.updateMatrixWorld(true);
  const inverseRoot=model.matrixWorld.clone().invert();
  const sources=[];
  model.traverse(object=>{
    if(object===model||!object.isMesh)return;
    if(object.isSkinnedMesh) throw new Error("Model already contains a skinned mesh; remove or merge its existing rig first.");
    if(!object.geometry?.getAttribute("position")) throw new Error("Every character mesh must contain vertex positions.");
    const geometry=object.geometry.clone();
    const relative=inverseRoot.clone().multiply(object.matrixWorld);
    geometry.applyMatrix4(relative);
    geometry.computeBoundingBox();
    sources.push({source:object,geometry});
  });
  if(!sources.length) throw new Error("Character model contains no mesh objects.");
  const bounds=new THREE.Box3();
  for(const item of sources) bounds.union(item.geometry.boundingBox);
  const definition=buildAutoRigDefinition(bounds,type);
  const boneMap=new Map();
  for(const joint of definition.joints) {
    const bone=new THREE.Bone();
    bone.name=joint.name;
    boneMap.set(joint.name,bone);
  }
  for(const joint of definition.joints) {
    const bone=boneMap.get(joint.name);
    if(joint.parent) {
      const parentJoint=definition.joints.find(item=>item.name===joint.parent);
      boneMap.get(joint.parent).add(bone);
      bone.position.set(
        joint.position[0]-parentJoint.position[0],
        joint.position[1]-parentJoint.position[1],
        joint.position[2]-parentJoint.position[2]
      );
    } else {
      bone.position.set(...joint.position);
    }
  }
  const skeleton=new THREE.Skeleton([...boneMap.values()]);
  const rootBone=boneMap.get(definition.joints.find(joint=>!joint.parent).name);
  model.add(rootBone);
  // Skeleton was constructed before its root bone was attached to the model.
  // Recalculate inverse bind matrices only after the complete bone hierarchy
  // has valid world matrices; otherwise the bind pose can be offset or distorted.
  model.updateMatrixWorld(true);
  skeleton.calculateInverses();
  const riggedMeshes=[];
  for(const {source,geometry} of sources) {
    const position=geometry.getAttribute("position");
    const weighted=computeAutoSkinWeights(position.array,definition,options.influenceCount||4);
    const boneIndexByName=new Map(definition.joints.map((joint,index)=>[joint.name,index]));
    const skinIndices=Uint16Array.from(weighted.skinIndex,segmentIndex=>boneIndexByName.get(weighted.jointNames[segmentIndex])??0);
    geometry.setAttribute("skinIndex",new THREE.Uint16BufferAttribute(skinIndices,4));
    geometry.setAttribute("skinWeight",new THREE.Float32BufferAttribute(weighted.skinWeight,4));
    const skinned=new THREE.SkinnedMesh(geometry,source.material);
    skinned.name=source.name||"CharacterMesh";
    skinned.castShadow=source.castShadow;
    skinned.receiveShadow=source.receiveShadow;
    skinned.visible=source.visible;
    skinned.renderOrder=source.renderOrder;
    skinned.frustumCulled=source.frustumCulled;
    skinned.layers.mask=source.layers.mask;
    skinned.userData={...source.userData,autoRig:{type,method:"shared-template-distance-skinning",requiresReview:true}};
    if(source.morphTargetDictionary) skinned.morphTargetDictionary={...source.morphTargetDictionary};
    if(source.morphTargetInfluences) skinned.morphTargetInfluences=[...source.morphTargetInfluences];
    model.add(skinned);
    source.parent?.remove(source);
    riggedMeshes.push(skinned);
  }
  model.updateMatrixWorld(true);
  for(const mesh of riggedMeshes) mesh.bind(skeleton);
  const vertexCount=sources.reduce((sum,item)=>sum+item.geometry.getAttribute("position").count,0);
  return {
    model,meshes:riggedMeshes,skeleton,definition,
    report:{
      anatomy:type,jointCount:skeleton.bones.length,meshCount:riggedMeshes.length,
      vertexCount,skinWeightCount:vertexCount,sharedSkeleton:true,
      method:"shared-template-distance-skinning",requiresHumanReview:true
    }
  };
}
