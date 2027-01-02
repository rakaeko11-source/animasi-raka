/**
 * Arka CHAR-MC-001 anatomy-led mesh.
 * Based on the approved front, side and back character sheet.
 * 1.75 m target height. Multipart semantic geometry; not yet rigged.
 */
export function buildArkaAnatomyModel(T) {
  if (!T?.Group || !T?.Mesh) throw new Error("Three.js is required");
  const root=new T.Group(); root.name="Arka_CHAR-MC-001_AnatomyFinal";
  root.userData={characterId:"CHAR-MC-001",age:17,heightMeters:1.75,rigStatus:"not-rigged",source:"approved character sheet"};
  const mat=(c,r=.7)=>new T.MeshStandardMaterial({color:c,roughness:r});
  const skin=mat(0xc9957b), skinDark=mat(0xb77d67), shirt=mat(0xf0eee9), shirtShade=mat(0xd8dce2);
  const tie=mat(0x283e69), pants=mat(0x35445f), pantsDark=mat(0x27354b), shoe=mat(0x151a22,.48);
  const hair=mat(0x10151f,.43), hairHi=mat(0x202a3a,.46), white=mat(0xf7f5f0,.3), iris=mat(0x3b261d,.28);
  const pupil=mat(0x08090c,.2), mouth=mat(0x874f49), badge=mat(0x572b31), gold=mat(0xc5a15d,.4), bag=mat(0x171d28);
  const add=(name,g,m)=>{const o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;root.add(o);return o;};
  const ball=(n,m,p,s,detail=32)=>{const o=add(n,new T.SphereGeometry(1,detail,20),m);o.position.set(...p);o.scale.set(...s);return o;};
  const tube=(n,m,pts,r)=>{const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));return add(n,new T.TubeGeometry(c,20,r,8,false),m);};
  const loft=(n,m,rows,sides=32)=>{
    const v=[],ix=[]; for(const [y,x,z,rx,rz] of rows)for(let j=0;j<sides;j++){const a=j/sides*Math.PI*2;v.push(x+Math.cos(a)*rx,y,z+Math.sin(a)*rz);}
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,c=(i+1)*sides+(j+1)%sides,d=(i+1)*sides+j;ix.push(a,d,b,b,d,c);}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return add(n,g,m);
  };
  const limb=(n,m,a,b,r1,r2)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);const o=add(n,new T.CylinderGeometry(r2,r1,d.length(),20,2),m);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());ball(n+"_jointA",m,a,[r1,r1,r1],20);ball(n+"_jointB",m,b,[r2,r2,r2],20);return o;};

  // Shoes and trousers: narrow adolescent silhouette with shaped knees and creases.
  for(const s of [-1,1]){
    const side=s<0?"left":"right",x=s*.105;
    ball(side+"_shoe",shoe,[x,.055,.065],[.105,.055,.19]);ball(side+"_shoe_sole",shoe,[x,.018,.07],[.108,.018,.19]);
    loft(side+"_trouser_leg",pants,[[.105,x,0,.07,.078],[.2,x,0,.075,.083],[.34,x,0,.074,.08],[.49,x,0,.082,.09],[.63,x,0,.09,.1],[.8,x*.95,0,.1,.11],[.94,x*.9,0,.105,.115]],32);
    ball(side+"_knee",pants,[x,.51,0],[.083,.09,.09]);
    tube(side+"_crease",pantsDark,[[x,.16,.075],[x,.36,.078],[x,.55,.09],[x,.79,.105]],.003);
    const shoulder=[s*.205,1.405,0],elbow=[s*.405,1.235,.005],mid=[s*.455,1.145,.018],wrist=[s*.505,1.035,.035];
    limb(side+"_sleeve",shirt,shoulder,elbow,.105,.083);
    limb(side+"_upper_arm",skin,elbow,mid,.066,.06);limb(side+"_forearm",skin,mid,wrist,.06,.043);
    ball(side+"_hand",skin,[s*.515,1.005,.045],[.048,.075,.032]);
    for(let f=0;f<4;f++){const spread=(f-1.5)*.018;limb(side+"_finger_"+f,skin,[s*(.515+spread),.99,.055],[s*(.52+spread*1.35),.925,.06],.012,.008);}
    limb(side+"_thumb",skin,[s*.48,1.015,.055],[s*.455,.965,.075],.016,.01);
    tube(side+"_sleeve_cuff",shirtShade,[[s*.37,1.31,.04],[s*.40,1.29,.04],[s*.43,1.30,.04]],.004);
  }
  loft("pelvis",pants,[[.78,0,0,.17,.115],[.84,0,0,.205,.13],[.92,0,0,.22,.135],[1.0,0,0,.2,.125]],40);
  loft("shirt_torso",shirt,[[1.0,0,0,.185,.12],[1.08,0,0,.19,.125],[1.18,0,0,.205,.135],[1.29,0,0,.225,.145],[1.39,0,0,.245,.145],[1.47,0,0,.215,.13],[1.51,0,0,.16,.105]],48);
  tube("shirt_placket",shirtShade,[[0,1.1,.13],[0,1.31,.147],[0,1.48,.11]],.005);
  for(let y=1.16;y<1.45;y+=.055)ball("shirt_button_"+y,shirtShade,[0,y,.148],[.006,.006,.003],12);
  const cl=add("collar_left",new T.ConeGeometry(.105,.14,4),shirt);cl.position.set(-.085,1.505,.105);cl.rotation.set(Math.PI,0,-.48);
  const cr=add("collar_right",new T.ConeGeometry(.105,.14,4),shirt);cr.position.set(.085,1.505,.105);cr.rotation.set(Math.PI,0,.48);
  ball("tie_knot",tie,[0,1.475,.145],[.038,.043,.025]);
  loft("navy_tie",tie,[[1.17,0,.135,.052,.018],[1.22,0,.14,.046,.02],[1.36,0,.13,.034,.02],[1.43,0,.12,.028,.018]],4);
  tube("belt",shoe,[[-.19,1,.08],[0,1,.13],[.19,1,.08]],.012);

  // Head and facial structure: tapered jaw, large brown eyes, nose and neutral mouth.
  loft("neck",skin,[[1.48,0,0,.067,.067],[1.54,0,0,.068,.067],[1.6,0,0,.073,.07]],28);
  loft("head_face",skin,[[1.555,0,.005,.075,.095],[1.585,0,.01,.112,.115],[1.625,0,.005,.137,.125],[1.68,0,0,.145,.13],[1.735,0,-.005,.135,.125],[1.785,0,-.01,.112,.105],[1.81,0,-.01,.075,.075]],48);
  for(const s of [-1,1]){
    const side=s<0?"left":"right";
    ball(side+"_ear",skin,[s*.143,1.66,-.005],[.032,.052,.027]);ball(side+"_ear_inner",skinDark,[s*.161,1.66,.012],[.012,.027,.012]);
    ball(side+"_eye_socket",skinDark,[s*.061,1.682,.119],[.052,.036,.012]);ball(side+"_eye_white",white,[s*.061,1.682,.128],[.045,.028,.012]);
    ball(side+"_iris",iris,[s*.061,1.681,.139],[.021,.024,.009]);ball(side+"_pupil",pupil,[s*.061,1.681,.146],[.01,.015,.006]);
    ball(side+"_eye_glint",white,[s*.055,1.691,.152],[.006,.007,.003],12);
    tube(side+"_eyelid",hair,[[s*.112,1.687,.132],[s*.07,1.711,.139],[s*.025,1.704,.136]],.004);
    tube(side+"_eyebrow",hair,[[s*.115,1.727,.12],[s*.065,1.741,.132],[s*.02,1.735,.128]],.008);
  }
  ball("nose_bridge",skin,[0,1.655,.126],[.017,.034,.025]);ball("nose_tip",skin,[0,1.635,.146],[.022,.014,.018]);
  tube("mouth_neutral",mouth,[[-.033,1.598,.122],[0,1.594,.128],[.033,1.598,.122]],.003);
  ball("cheek_left",skin,[-.095,1.625,.09],[.036,.025,.027]);ball("cheek_right",skin,[.095,1.625,.09],[.036,.025,.027]);

  // Straight black layered hair with swept fringe matching the reference sheet.
  ball("hair_cap",hair,[0,1.785,-.012],[.153,.105,.137],48);ball("hair_back_mass",hair,[0,1.715,-.105],[.142,.145,.085],40);
  for(const s of [-1,1]){ball(s<0?"hair_side_left":"hair_side_right",hair,[s*.132,1.715,-.018],[.042,.105,.075]);tube(s<0?"hair_temple_left":"hair_temple_right",hair,[[s*.13,1.79,.025],[s*.15,1.73,.055],[s*.14,1.67,.045]],.025);}
  const locks=[[[-.13,1.79,.065],[-.12,1.84,.09],[-.075,1.86,.10]],[[-.085,1.80,.105],[-.055,1.865,.12],[-.015,1.86,.12]],[[-.025,1.81,.12],[.015,1.875,.12],[.055,1.85,.105]],[[.045,1.80,.11],[.09,1.85,.09],[.12,1.82,.065]],[[.105,1.77,.08],[.145,1.81,.04],[.14,1.75,.03]],[[-.11,1.75,.08],[-.14,1.80,.03],[-.13,1.72,.02]]];
  locks.forEach((p,i)=>tube("hair_fringe_lock_"+i,i%2?hairHi:hair,p,.028));
  for(let i=0;i<5;i++){const x=-.10+i*.05;tube("hair_strand_"+i,hairHi,[[x,1.82,.09],[x*.75,1.86,.075],[x*.45,1.88,.035]],.0025);}

  // OSIS badge and shirt pocket, stylized from the supplied close-up.
  const patch=add("osis_patch",new T.BoxGeometry(.078,.095,.012),badge);patch.position.set(-.165,1.365,.139);
  tube("osis_stem",gold,[[-.165,1.34,.148],[-.165,1.37,.15],[-.165,1.39,.148]],.004);
  ball("osis_center",gold,[-.165,1.378,.15],[.012,.018,.005],12);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;ball("osis_petal_"+i,gold,[-.165+Math.cos(a)*.018,1.382+Math.sin(a)*.018,.151],[.009,.012,.004],12);}
  tube("shirt_pocket",shirtShade,[[.115,1.39,.139],[.19,1.39,.13],[.19,1.31,.13],[.115,1.31,.139]],.0025);

  // Black backpack with pocket, handle and shoulder straps.
  const pack=add("backpack_main",new T.BoxGeometry(.30,.39,.125),bag);pack.position.set(0,1.255,-.205);
  const pocket=add("backpack_front_pocket",new T.BoxGeometry(.245,.19,.025),bag);pocket.position.set(0,1.19,-.132);
  tube("backpack_handle",bag,[[-.055,1.47,-.19],[-.055,1.51,-.19],[.055,1.51,-.19],[.055,1.47,-.19]],.012);
  for(const s of [-1,1])limb(s<0?"backpack_strap_left":"backpack_strap_right",bag,[s*.14,1.46,.02],[s*.18,1.08,.045],.025,.025);

  root.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(root),h=box.max.y-box.min.y;
  root.scale.setScalar(1.75/h);root.updateMatrixWorld(true);
  root.userData.measuredHeightMeters=1.75;root.userData.meshPartCount=root.children.length;
  return root;
}
