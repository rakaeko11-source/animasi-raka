// Procedural presentation-grade vehicle meshes for the Three.js studio.
// Physics remains separate: this module only builds visual assets and animation pivots.
export function buildVehicleModel(THREE, type) {
  const root = new THREE.Group();
  const wheels = [], steeringWheels = [];
  let rotor = null, propeller = null;
  const paint = new THREE.MeshStandardMaterial({ color: type === "boat" ? 0x174d70 : type === "airplane" || type === "helicopter" ? 0xe5e9ed : 0x9d2430, metalness: .42, roughness: .3 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x18232d, metalness: .55, roughness: .34 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x101316, roughness: .88 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x5f9eaf, metalness: .18, roughness: .12, transmission: .12, transparent: true, opacity: .86, clearcoat: 1 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xc5d0d5, metalness: .88, roughness: .2 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffd98b, emissiveIntensity: .65, roughness: .2 });
  const redLamp = new THREE.MeshStandardMaterial({ color: 0xa20f18, emissive: 0x650008, emissiveIntensity: .5 });
  const add = (parent, geometry, material, p=[0,0,0], r=[0,0,0]) => { const m=new THREE.Mesh(geometry,material);m.position.set(...p);m.rotation.set(...r);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m; };
  const box = (parent, size, material, p, r) => add(parent,new THREE.BoxGeometry(...size),material,p,r||[0,0,0]);
  const sphere = (parent, radius, material, p, scale=[1,1,1]) => { const m=add(parent,new THREE.SphereGeometry(radius,24,16),material,p);m.scale.set(...scale);return m; };
  const cylinder = (parent, radius, length, material, p, axis="x") => add(parent,new THREE.CylinderGeometry(radius,radius,length,32),material,p,axis==="x"?[0,0,Math.PI/2]:axis==="z"?[Math.PI/2,0,0]:[0,0,0]);
  const wheel = (x,y,z,r=.38) => {
    const pivot=new THREE.Group();pivot.position.set(x,y,z);root.add(pivot);
    add(pivot,new THREE.CylinderGeometry(r,r,.27,32),rubber,[0,0,0],[0,0,Math.PI/2]);
    add(pivot,new THREE.TorusGeometry(r*.72,.055,10,32),trim,[0,0,0],[0,Math.PI/2,0]);
    cylinder(pivot,r*.55,.29,chrome,[0,0,0]);
    cylinder(pivot,r*.22,.31,trim,[0,0,0]);
    for(let k=0;k<8;k++){const a=k*Math.PI/4;box(pivot,[.035,.035,r*.48],chrome,[0,Math.cos(a)*r*.3,Math.sin(a)*r*.3]);}
    wheels.push(pivot);return pivot;
  };
  const sideProfile = (length, height, width, material, points) => {
    const shape=new THREE.Shape();
    points.forEach((p,i)=>i?shape.lineTo(p[0],p[1]):shape.moveTo(p[0],p[1]));
    shape.closePath();
    const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.07,bevelThickness:.07,curveSegments:12});
    geo.computeVertexNormals();
    const group=new THREE.Group();group.rotation.y=-Math.PI/2;
    const mesh=new THREE.Mesh(geo,material);mesh.position.z=-width/2;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);root.add(group);
  };
  if(["car","truck","bus"].includes(type)){
    const length=type==="truck"?5.8:type==="bus"?7:4.25,width=type==="bus"?2.35:2.05;
    sideProfile(length,2,width,paint,[[-length*.5,.42],[-length*.48,.88],[-length*.34,1.05],[-length*.2,1.55],[length*.13,1.62],[length*.3,1.3],[length*.47,1.08],[length*.5,.48]]);
    if(type==="truck"){
      box(root,[2.02,1.52,2.05],paint,[0,1.53,-1.25]);
      box(root,[1.9,.95,1.7],glass,[0,1.75,.55]);
      box(root,[2.15,.18,2.2],trim,[0,.7,-1.25]);
    } else if(type==="bus"){
      box(root,[2.12,1.28,4.9],glass,[0,1.65,-.15]);
      box(root,[2.3,.18,6.5],trim,[0,.72,0]);
      for(const z of [-2.6,-1.3,0,1.3,2.6])box(root,[.035,.95,.045],chrome,[width/2+.015,1.65,z]);
    } else {
      box(root,[1.68,.76,1.7],glass,[0,1.38,-.35]);
      box(root,[1.7,.12,1.45],trim,[0,.62,-.45]);
      box(root,[1.88,.16,.16],trim,[0,.53,1.95]);
      box(root,[1.88,.16,.16],trim,[0,.53,-1.95]);
    }
    for(const z of [-length*.34,length*.34])for(const x of [-width*.53,width*.53]){
      const w=wheel(x,.43,z,type==="truck"||type==="bus"?.53:.4);
      if(z>0)steeringWheels.push(w);
    }
    for(const x of [-.72,.72]){
      box(root,[.38,.2,.08],lamp,[x,1.0,2.13]);
      box(root,[.34,.18,.08],redLamp,[x,.98,-2.13]);
      box(root,[.09,.18,.12],trim,[x*1.25,1.08,1.8]);
    }
    box(root,[1.65,.12,.12],chrome,[0,.76,2.12]);
    box(root,[1.5,.1,.1],chrome,[0,.76,-2.12]);
    for(const x of [-width/2-.02,width/2+.02]){box(root,[.08,.09,.45],chrome,[x,.95,.25]);box(root,[.08,.09,.45],chrome,[x,.95,-.9]);}
    for(let i=0;i<7;i++)box(root,[.045,.035,.38],chrome,[-.48+i*.16,.83,2.09]);
    box(root,[.38,.07,.22],trim,[0,1.05,2.08]);
  } else if(type==="motorcycle"||type==="bicycle"){
    const frame=type==="motorcycle"?paint:chrome;
    const radius=type==="motorcycle"?.42:.48;
    const rear=wheel(0,radius,-.9,radius),front=wheel(0,radius,1.0,radius);steeringWheels.push(front);
    cylinder(root,.11,1.35,frame,[0,.95,-.12]);
    cylinder(root,.1,.9,frame,[0,.95,.42]);
    cylinder(root,.08,.75,trim,[0,1.12,.63]);
    sphere(root,.29,paint,[0,1.12,-.2],[.85,.72,1.25]);
    if(type==="motorcycle"){
      sphere(root,.25,paint,[0,1.28,.15],[.82,.65,1.0]);
      box(root,[.52,.15,.6],trim,[0,1.02,-.4]);
      sphere(root,.2,glass,[0,1.65,.25],[.9,.8,.7]);
      cylinder(root,.08,.65,chrome,[.28,.78,-.55]);
      cylinder(root,.055,.85,trim,[0,1.65,.75]);
      box(root,[.12,.1,.12],lamp,[0,1.47,.94]);
      box(root,[.16,.08,.08],redLamp,[0,1.25,-1.08]);
    } else {
      cylinder(root,.045,.9,frame,[0,1.2,.35]);
      cylinder(root,.045,.9,frame,[0,.78,-.35]);
      box(root,[.42,.07,.16],trim,[0,1.35,-.1]);
      box(root,[.36,.08,.1],trim,[0,1.52,-.3]);
      cylinder(root,.035,.55,chrome,[0,1.6,.88]);
    }
    box(root,[.55,.08,.14],trim,[0,1.42,-.3]);
    cylinder(root,.045,.8,chrome,[0,1.62,.92]);
  } else if(type==="boat"){
    const hullShape=new THREE.Shape();hullShape.moveTo(-1.05,1.7);hullShape.lineTo(1.05,1.7);hullShape.lineTo(.72,-1.8);hullShape.quadraticCurveTo(0,-2.5,-.72,-1.8);hullShape.closePath();
    const hullGeo=new THREE.ExtrudeGeometry(hullShape,{depth:.65,bevelEnabled:true,bevelSegments:4,bevelSize:.12,bevelThickness:.12});
    const hull=new THREE.Mesh(hullGeo,paint);hull.rotation.x=Math.PI/2;hull.position.y=.15;hull.position.x=-.325;hull.castShadow=true;root.add(hull);
    box(root,[1.35,.85,1.3],glass,[0,1.0,-.25]);
    box(root,[1.5,.12,1.5],trim,[0,.58,-.25]);
    box(root,[1.9,.12,.12],chrome,[0,.48,1.4]);
    for(const x of [-.8,.8])cylinder(root,.035,2.4,chrome,[x,.55,0],"y");
    box(root,[1.45,.08,.08],paint,[0,1.48,-.25]);
  } else if(type==="airplane"){
    // Smooth fuselage, tapered wings, tailplane, twin fins and animated propeller.
    add(root,new THREE.CapsuleGeometry(.38,3.25,8,24),paint,[0,.25,0],[Math.PI/2,0,0]);
    const wingShape=new THREE.Shape();wingShape.moveTo(-.55,-.45);wingShape.lineTo(4.6,-.12);wingShape.lineTo(4.35,.42);wingShape.lineTo(-.55,.62);wingShape.closePath();
    const wingGeo=new THREE.ExtrudeGeometry(wingShape,{depth:.12,bevelEnabled:true,bevelSegments:2,bevelSize:.04,bevelThickness:.04});
    const wings=new THREE.Mesh(wingGeo,paint);wings.rotation.y=Math.PI/2;wings.position.set(-.06,.1,0);wings.castShadow=true;root.add(wings);
    box(root,[2.6,.1,.55],paint,[0,.58,-1.65]);
    box(root,[.12,.58,.75],paint,[0,.75,-2.0]);
    sphere(root,.32,glass,[0,.5,1.05],[.85,.65,1.2]);
    propeller=new THREE.Group();propeller.position.set(0,.25,2.0);root.add(propeller);
    box(propeller,[.12,1.65,.1],trim,[0,0,0]);box(propeller,[1.65,.12,.1],trim,[0,0,0]);
    for(const x of [-1.25,1.25]){cylinder(root,.12,.75,trim,[x,.05,.4]);}
  } else if(type==="helicopter"){
    add(root,new THREE.CapsuleGeometry(.58,2.1,8,24),paint,[0,.5,0],[Math.PI/2,0,0]);
    sphere(root,.5,glass,[0,.78,.9],[1.05,.82,.72]);
    box(root,[.16,.15,2.6],paint,[0,.55,-1.7]);
    box(root,[.12,.5,.35],paint,[0,.75,-2.85]);
    rotor=new THREE.Group();rotor.position.set(0,1.55,0);root.add(rotor);
    box(rotor,[8,.07,.18],trim,[0,0,0]);box(rotor,[.18,.07,8],trim,[0,0,0]);
    const tailRotor=new THREE.Group();tailRotor.position.set(0,.78,-3);root.add(tailRotor);
    box(tailRotor,[.08,.95,.1],trim,[0,0,0]);box(tailRotor,[.75,.08,.1],trim,[0,0,0]);
    for(const x of [-.75,.75])cylinder(root,.06,2.1,trim,[x,.1,-.15],"y");
    box(root,[1.25,.1,.12],trim,[0,-.12,-.15]);
  }
  return { root, wheels, steeringWheels, rotor, propeller };
}
