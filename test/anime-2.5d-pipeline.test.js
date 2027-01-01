import test from "node:test";
import assert from "node:assert/strict";
import { approveVisualAsset, getAnimeQualityProfile, normalizeAnimeShot, validateShotAssetApproval, validateVisualAsset } from "../src/animation/anime-2.5d-pipeline.js";

test("validates reusable visual assets across all production categories", () => {
  for (const category of ["human","animal","creature","plant","world","prop","vehicle","effect"]) {
    const asset = validateVisualAsset({id:"asset-"+category,category,name:category,source:"./assets/"+category+".png"});
    assert.equal(asset.status,"DRAFT");
    assert.equal(asset.style,"anime-2.5d");
  }
});
test("rejects unsafe sources and invalid identities", () => {
  assert.throws(() => validateVisualAsset({id:"Bad ID",category:"human",name:"x",source:"x.png"}),/identifier/);
  assert.throws(() => validateVisualAsset({id:"valid-id",category:"human",name:"x",source:"javascript:alert(1)"}),/safe/);
  assert.throws(() => validateVisualAsset({id:"valid-id",category:"alien",name:"x",source:"x.png"}),/category/);
});
test("approval requires explicit identity and visual review", () => {
  const draft = {id:"arka-main",category:"human",name:"Arka",source:"./assets/arka.png",status:"REVIEW"};
  assert.throws(() => approveVisualAsset(draft,{}),/review/);
  assert.equal(approveVisualAsset(draft,{identityChecked:true,visualChecked:true}).status,"APPROVED");
});
test("normalizes anime shot depth, parallax, camera and audio cues", () => {
  const shot=normalizeAnimeShot({id:"school-arrival",duration:12,mood:"warm",camera:{move:"dolly",intensity:2},assets:[{assetId:"arka-main",category:"human",depth:2,parallax:4}],audio:[{id:"ambience",channel:"ambience",at:3,source:"./audio/school.mp3"}]});
  assert.equal(shot.camera.intensity,1);
  assert.equal(shot.assets[0].parallax,2);
  assert.equal(shot.audio[0].at,3);
  assert.throws(()=>normalizeAnimeShot({duration:3,assets:[{assetId:"arka-main",category:"human"},{assetId:"arka-main",category:"human"}]}),/unique/);
});
test("provides bounded mobile quality profiles", () => {
  assert.equal(getAnimeQualityProfile("low").shadows,false);
  assert.equal(getAnimeQualityProfile("high").textureLimit,4096);
  assert.equal(getAnimeQualityProfile("unknown").level,"medium");
});

test("final shot validation rejects missing, draft and mismatched assets", () => {
  const shot={duration:4,assets:[{assetId:"arka-main",category:"human"}]};
  assert.throws(()=>validateShotAssetApproval(shot,[]),/missing/);
  assert.throws(()=>validateShotAssetApproval(shot,[{id:"arka-main",category:"human",status:"DRAFT"}]),/not approved/);
  assert.throws(()=>validateShotAssetApproval(shot,[{id:"arka-main",category:"animal",status:"APPROVED"}]),/mismatch/);
  assert.equal(validateShotAssetApproval(shot,[{id:"arka-main",category:"human",status:"APPROVED"}]).assets.length,1);
});
