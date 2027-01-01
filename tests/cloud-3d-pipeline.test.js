import test from "node:test";
import assert from "node:assert/strict";
import {
  CLOUD_3D_PROVIDERS,
  Cloud3DPipelineClient,
  getCloud3DReadiness,
  validateCloud3DJob
} from "../src/integrations/cloud-3d-pipeline.js";

test("declares all five external technologies without claiming they are connected", () => {
  assert.equal(Object.keys(CLOUD_3D_PROVIDERS).length, 5);
  assert.equal(getCloud3DReadiness().connected, false);
  assert.equal(getCloud3DReadiness().configured, false);
  assert.equal(CLOUD_3D_PROVIDERS.hunyuan3d.execution, "free-self-hosted-compute-only");
  assert.equal(CLOUD_3D_PROVIDERS.mapAnything.execution, "free-compute-only");
  assert.equal(CLOUD_3D_PROVIDERS.blenderMcp.execution, "existing-free-blender-runtime-only");
});

test("only accepts secure cloud endpoints", () => {
  assert.equal(getCloud3DReadiness({apiBaseUrl:"https://worker.example/api"}).configured, true);
  assert.equal(getCloud3DReadiness({apiBaseUrl:"http://worker.example"}).configured, false);
  assert.throws(() => new Cloud3DPipelineClient({apiBaseUrl:"http://worker.example"}).assertReady(), /HTTPS/);
});

test("validates job task, provider and bounded metadata", () => {
  const job = validateCloud3DJob({
    task:"generate-model", provider:"hunyuan3d",
    inputs:{prompt:"anime school bag"}, options:{quality:"draft"}
  });
  assert.equal(job.projectId, "animasi-raka");
  assert.throws(() => validateCloud3DJob({task:"make-movie",provider:"hunyuan3d",inputs:{}}), /Unsupported cloud 3D task/);
  assert.throws(() => validateCloud3DJob({task:"generate-model",provider:"unknown",inputs:{}}), /Unsupported cloud 3D provider/);
  assert.throws(() => validateCloud3DJob({task:"generate-model",provider:"hunyuan3d",inputs:"bad"}), /must be an object/);
  assert.throws(() => validateCloud3DJob({task:"generate-model",provider:"hunyuan3d",inputs:{payload:"x".repeat(250001)}}), /250 KB/);
});

test("submits jobs through backend and requires a returned job ID", async () => {
  const calls = [];
  const client = new Cloud3DPipelineClient({
    apiBaseUrl:"https://worker.example",
    fetchImpl: async (url, init) => {
      calls.push({url,init});
      return {ok:true,status:200,json:async()=>({job:{id:"job-123",status:"queued"}})};
    }
  });
  const job = await client.submitJob({task:"generate-model",provider:"hunyuan3d",inputs:{prompt:"low poly prop"}});
  assert.equal(job.id,"job-123");
  assert.equal(calls[0].url,"https://worker.example/api/3d/jobs");
  assert.equal(calls[0].init.credentials,"omit");
  assert.equal(JSON.parse(calls[0].init.body).provider,"hunyuan3d");
});

test("rejects backend responses without job ID and health not ready", async () => {
  const client = new Cloud3DPipelineClient({
    apiBaseUrl:"https://worker.example",
    fetchImpl: async () => ({ok:true,status:200,json:async()=>({})})
  });
  await assert.rejects(client.submitJob({task:"generate-model",provider:"hunyuan3d",inputs:{}}), /job ID/);
  await assert.rejects(client.health(), /health response is not ready/);
});

test("supports health and job polling endpoints", async () => {
  const urls = [];
  const client = new Cloud3DPipelineClient({
    apiBaseUrl:"https://worker.example/",
    fetchImpl: async url => {
      urls.push(url);
      return {ok:true,status:200,json:async()=> url.endsWith("/health") ? {status:"ok"} : {job:{id:"job-1",status:"done"}}};
    }
  });
  assert.equal((await client.health()).status,"ok");
  assert.equal((await client.getJob("job-1")).job.status,"done");
  assert.deepEqual(urls,["https://worker.example/health","https://worker.example/api/3d/jobs/job-1"]);
});
