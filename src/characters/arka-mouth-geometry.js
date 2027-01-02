/**
 * Procedural oral cavity for Arka's HM08-derived head mesh.
 * The source head has no native mouth opening. This fitted insert therefore
 * carries its own exported open/closed morphs; it is not a substitute for
 * retopologized anatomical lips and oral topology.
 */
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

export function createArkaMouthGeometry(THREE, options = {}) {
  if (!THREE?.BufferGeometry || !THREE?.Mesh || !THREE?.TubeGeometry) {
    throw new Error("Three.js geometry, mesh and tube support are required.");
  }
  const cx=options.x??0, cy=options.y??6.645, cz=options.z??1.222;
  const halfWidth=options.halfWidth??0.145, upperHeight=options.upperHeight??0.027;
  const lowerHeight=options.lowerHeight??0.027, depth=options.depth??0.052;
  const segments=48, dropMax=0.072;
  const group=new THREE.Group(); group.name="Arka_OralCavityAssembly";
  const vertices=[], openVertices=[], indices=[];
  for(let ring=0;ring<2;ring++){
    const inset=ring===0?1:0.72, z=ring===0?cz:cz-depth;
    for(let i=0;i<segments;i++){
      const a=i/segments*Math.PI*2, s=Math.sin(a), h=s>=0?upperHeight:lowerHeight;
      const x=cx+Math.cos(a)*halfWidth*inset, y=cy+s*h*inset;
      vertices.push(x,y,z);
      const drop=s<0?dropMax*Math.pow(Math.abs(s),0.7)*(ring===0?1:0.72):0;
      openVertices.push(x,y-drop,z);
    }
  }
  for(let i=0;i<segments;i++){const n=(i+1)%segments;indices.push(i,n,segments+n,i,segments+n,segments+i);}
  const backCenter=vertices.length/3; vertices.push(cx,cy,cz-depth*1.015);openVertices.push(cx,cy,cz-depth*1.015);
  for(let i=0;i<segments;i++)indices.push(segments+i,segments+(i+1)%segments,backCenter);
  const cavityGeometry=new THREE.BufferGeometry();
  cavityGeometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  cavityGeometry.setIndex(indices); cavityGeometry.computeVertexNormals();
  cavityGeometry.morphAttributes.position=[new THREE.Float32BufferAttribute(openVertices,3)];
  cavityGeometry.morphTargetsRelative=false;
  const cavity=new THREE.Mesh(cavityGeometry,new THREE.MeshStandardMaterial({color:0x241018,roughness:1,metalness:0,side:THREE.DoubleSide}));
  cavity.name="Arka_RecessedOralVolume"; cavity.updateMorphTargets(); group.add(cavity);

  const makeLip=(upper)=>{
    const points=[];
    for(let i=0;i<=24;i++){const u=i/24,x=-halfWidth+2*halfWidth*u,arch=Math.sin(Math.PI*u);
      const y=upper?cy+upperHeight*arch*.92:cy-lowerHeight*arch*.92;
      points.push(new THREE.Vector3(x+cx,y,cz+.004));}
    const curve=new THREE.CatmullRomCurve3(points);
    const lip=new THREE.Mesh(new THREE.TubeGeometry(curve,48,upper?.010:.012,8,false),new THREE.MeshStandardMaterial({color:upper?0x98615d:0xa66a68,roughness:.82}));
    lip.name=upper?"Arka_UpperLipContour":"Arka_LowerLipContour";
    if(!upper){
      const base=lip.geometry.attributes.position.array;
      const opened=base.slice();
      for(let i=0;i<lip.geometry.attributes.position.count;i++){
        const arch=Math.sin(Math.PI*(i/(lip.geometry.attributes.position.count-1)));
        opened[i*3+1]-=dropMax*arch;
      }
      lip.geometry.morphAttributes.position=[new THREE.Float32BufferAttribute(opened,3)];
      lip.geometry.morphTargetsRelative=false; lip.updateMorphTargets();
    }
    group.add(lip); return lip;
  };
  makeLip(true); const lowerLip=makeLip(false);
  function setOpen(amount){
    const value=clamp(Number(amount)||0);
    cavity.morphTargetInfluences[0]=value;
    lowerLip.morphTargetInfluences[0]=value;
    return value;
  }
  group.userData.setOpen=setOpen;
  group.userData.mouthGeometry={type:"fitted-recessed-oral-volume-with-exported-open-morph",segments,halfWidth,upperHeight,lowerHeight,depth,sourceMeshHasNativeOralCavity:false};
  return group;
}
