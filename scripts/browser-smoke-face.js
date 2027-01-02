import { createServer } from "node:http";
import { mkdir, readFile, copyFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const mime = { ".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8", ".css":"text/css; charset=utf-8" };
const server = createServer(async (req,res) => {
  try {
    const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
    const file=resolve(root,"."+pathname);
    if(file!==root&&!file.startsWith(root+sep))throw new Error("Invalid path");
    const data=await readFile(file);
    res.writeHead(200,{"content-type":mime[extname(file)]||"application/octet-stream"});res.end(data);
  } catch {res.writeHead(404);res.end("Not found");}
});
await mkdir("artifacts",{recursive:true});
await new Promise(resolveListen=>server.listen(4174,"127.0.0.1",resolveListen));
let browser;
try {
  browser=await chromium.launch({headless:true,args:["--enable-webgl","--ignore-gpu-blocklist","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const page=await browser.newPage({viewport:{width:1000,height:1000},deviceScaleFactor:1});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.stack||error.message));
  page.on("console",message=>{if(message.type()==="error")errors.push(message.text());});
  await page.goto("http://127.0.0.1:4174/arka-face-rig-review.html",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForFunction(()=>window.__ARKA_FACE_RIG__?.ready===true,null,{timeout:60000});
  const meta=await page.evaluate(()=>({vertices:window.__ARKA_FACE_RIG__.vertexCount,quads:window.__ARKA_FACE_RIG__.quadCount,morphs:window.__ARKA_FACE_RIG__.morphs,dict:window.__ARKA_FACE_RIG__.mesh.morphTargetDictionary,jawBone:window.__ARKA_FACE_RIG__.jawBone?.name,jawWeightedVertices:window.__ARKA_FACE_RIG__.jawWeightedVertices,count:window.__ARKA_FACE_RIG__.mesh.geometry.morphAttributes.position.length,normals:window.__ARKA_FACE_RIG__.mesh.geometry.morphAttributes.normal.length,cavity:window.__ARKA_FACE_RIG__.mouthCavity?.name,cavityTargets:window.__ARKA_FACE_RIG__.mouthCavity?.children?.find(x=>x.name==="Arka_RecessedOralVolume")?.geometry.morphAttributes.position?.length}));
  if(meta.vertices!==13380||meta.quads!==13378||meta.count!==4||meta.normals!==4||meta.cavity!=="Arka_MouthInterior_FittedGeometry"||meta.cavityTargets!==1||meta.jawBone!=="Arka_Mandible"||meta.jawWeightedVertices<200)throw new Error("Face morph geometry mismatch: "+JSON.stringify(meta));
  for(const name of ["blinkLeft","blinkRight","jawOpen","inhale"])if(meta.dict[name]===undefined)throw new Error("Missing named morph: "+name);
  await page.addStyleTag({content:"header,#panel,#status{display:none!important}#view{height:100vh!important;min-height:100vh!important}body{margin:0;background:#27364b!important}"});
  await page.evaluate(()=>window.dispatchEvent(new Event("resize")));
  for(const [name,value] of [["neutral",0],["blinkLeft",1],["blinkRight",1],["jawOpen",1],["inhale",1]]) {
    await page.evaluate(({name,value})=>{
      const m=window.__ARKA_FACE_RIG__.mesh;
      for(const k of ["blinkLeft","blinkRight","jawOpen","inhale"])window.__ARKA_FACE_RIG__.setValue(k,0);
      if(name!=="neutral")window.__ARKA_FACE_RIG__.setValue(name,value);
      m.updateMatrixWorld(true);
    },{name,value});
    await page.waitForTimeout(250);
    await page.screenshot({path:"artifacts/arka-face-"+name+".png",fullPage:false});
    if(name==="jawOpen"){
      for(const [view,offset] of [["side",[1.25,0,0]],["threeQuarter",[0.9,0,0.9]]]){
        await page.evaluate(({offset})=>{
          const {camera,controls}=window.__ARKA_FACE_RIG__;
          const target=controls.target.clone();
          camera.position.set(target.x+offset[0],target.y+offset[1],target.z+offset[2]);
          camera.lookAt(target);controls.update();
        },{offset});
        await page.waitForTimeout(200);
        await page.screenshot({path:"artifacts/arka-face-jawOpen-"+view+".png",fullPage:false});
      }
      await page.evaluate(()=>{
        const {camera,controls}=window.__ARKA_FACE_RIG__;
        const target=controls.target.clone();
        camera.position.set(target.x,target.y+.02,target.z+1.25);
        camera.lookAt(target);controls.update();
      });
    }
  }
  const [download]=await Promise.all([page.waitForEvent("download",{timeout:30000}),page.evaluate(()=>document.querySelector("#export").click())]);
  if(download.suggestedFilename()!=="Arka_CHAR-MC-001_FaceBreathingRig.glb")throw new Error("Unexpected face rig GLB filename");
  const file=await download.path(),bytes=await readFile(file);
  if(bytes.toString("ascii",0,4)!=="glTF"||bytes.length<100000)throw new Error("Invalid or unexpectedly small face rig GLB");
  const jsonLength=bytes.readUInt32LE(12);
  const json=JSON.parse(bytes.toString("utf8",20,20+jsonLength).trim());
  const targetCount=json.meshes?.[0]?.primitives?.[0]?.targets?.length??0;
  const skinnedMesh=json.meshes?.find(mesh=>mesh.primitives?.[0]?.attributes?.JOINTS_0!==undefined);
  const jawNode=json.nodes?.find(node=>node.name==="Arka_Mandible");
  if(targetCount!==4)throw new Error("GLB did not preserve all four face morph targets: "+targetCount);
  if(!skinnedMesh||!jawNode)throw new Error("GLB did not preserve mandibular skinning and jaw bone");
  const cavityNode=json.nodes?.find(node=>node.name==="Arka_RecessedOralVolume");
  const cavityMesh=cavityNode?.mesh===undefined?null:json.meshes?.[cavityNode.mesh];
  await copyFile(file,"artifacts/Arka_CHAR-MC-001_FaceBreathingRig.glb");
  if(!cavityMesh||cavityMesh.primitives?.[0]?.targets?.length!==1)throw new Error("GLB did not preserve the animated mouth cavity morph target; node="+JSON.stringify(cavityNode)+" mesh="+JSON.stringify(cavityMesh));
  const lowerLipNode=json.nodes?.find(node=>node.name==="Arka_LowerLipContour");
  const lowerLipMesh=lowerLipNode?.mesh===undefined?null:json.meshes?.[lowerLipNode.mesh];
  if(!lowerLipMesh||lowerLipMesh.primitives?.[0]?.targets?.length!==1)throw new Error("GLB did not preserve the lower-lip open morph target");
  if(errors.length)throw new Error("Browser errors: "+errors.join(" | "));
  console.log("ARKA FACE/BREATHING BROWSER PASS "+JSON.stringify({meta,glbBytes:bytes.length,targetCount}));
} finally {
  await browser?.close();
  await new Promise(resolveClose=>server.close(resolveClose));
}
