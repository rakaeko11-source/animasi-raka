import test from "node:test";
import assert from "node:assert/strict";
import {beatDuration,buildBeatGrid,snapToBeat,normalizeEditTimeline,transitionOpacity} from "../src/animation/rhythm-transition.js";
test("calculates beat and bar markers",()=>{assert.equal(beatDuration(120),.5);const g=buildBeatGrid({bpm:120,duration:2});assert.equal(g.length,5);assert.equal(g[0].downbeat,true);assert.equal(g[1].beat,2);assert.equal(g[4].bar,2)});
test("snaps to nearest, floor and ceil beat",()=>{assert.equal(snapToBeat(.62,120),.5);assert.equal(snapToBeat(.62,120,{mode:"floor"}),.5);assert.equal(snapToBeat(.62,120,{mode:"ceil"}),1)});
test("creates overlapping transition timeline",()=>{const p=normalizeEditTimeline({bpm:100,transition:"dissolve",transitionDuration:.8,clips:[{duration:4},{duration:3},{duration:2}]});assert.equal(p.clips[1].start,3.2);assert.equal(p.duration,8.4);assert.equal(p.clips[1].transition,"dissolve")});
test("cut has no overlap and transition types are validated",()=>{const p=normalizeEditTimeline({transition:"cut",clips:[{duration:2},{duration:2}]});assert.equal(p.clips[1].start,2);assert.throws(()=>normalizeEditTimeline({transition:"magic",clips:[{duration:2}]}),/Unsupported/)});
test("validates tempo and transition opacity",()=>{assert.throws(()=>beatDuration(0),/BPM/);assert.throws(()=>buildBeatGrid({duration:0}),/Duration/);assert.equal(transitionOpacity(.5,"fade"),.5);assert.equal(transitionOpacity(.2,"cut"),0);assert.equal(transitionOpacity(1,"cut"),1)});
