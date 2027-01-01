/**
 * Weather and time-of-day controller for lightweight mobile scenes.
 * Presets are intentionally inexpensive: no volumetric clouds or real cloth simulation.
 */
export class EnvironmentSystem {
  constructor({ THREE, scene, sunlight, ambientLight = null, lampHeads = [], clouds = [], trees = [], ground = null }) {
    if (!THREE || !scene || !sunlight) throw new Error("EnvironmentSystem requires THREE, scene and sunlight.");
    this.THREE = THREE;
    this.scene = scene;
    this.sunlight = sunlight;
    this.ambientLight = ambientLight;
    this.lampHeads = lampHeads;
    this.clouds = clouds;
    this.trees = trees;
    this.ground = ground;
    this.time = 0;
    this.mode = "sunny";
    this.wind = 1;
    this.rain = null;
    this.timeOfDay = "day";
    this.autoCycle = false;
    this.dayCycleSeconds = 150;
    this.dayPresets = {
      dawn: { sky: 0xf0ad88, fog: 0xf0ad88, sun: 1.15, ambient: 1.0, sunY: 7, lamp: 0.25 },
      day: { sky: 0x87ceeb, fog: 0x87ceeb, sun: 2.2, ambient: 1.8, sunY: 15, lamp: 0.0 },
      sunset: { sky: 0xe99a70, fog: 0xe99a70, sun: 1.45, ambient: 1.05, sunY: 5, lamp: 0.45 },
      night: { sky: 0x101b35, fog: 0x18243b, sun: 0.18, ambient: 0.38, sunY: -3, lamp: 1.8 }
    };
    this.presets = {
      sunny:  { sky: 0x87ceeb, fog: 0x87ceeb, light: 2.2, wind: 0.7, rain: 0, ground: 0x55964a },
      cloudy: { sky: 0x8798a5, fog: 0x8798a5, light: 1.25, wind: 1.1, rain: 0, ground: 0x507b4a },
      sunset: { sky: 0xe99a70, fog: 0xe99a70, light: 1.55, wind: 0.55, rain: 0, ground: 0x647b42 },
      rainy:  { sky: 0x536477, fog: 0x536477, light: 0.72, wind: 1.8, rain: 1, ground: 0x3f6747 }
    };
    this.applyMode("sunny");
    this.setTimeOfDay("day");
  }

  applyMode(mode) {
    const preset = this.presets[mode];
    if (!preset) return { ok: false, error: "unknown-mode" };
    this.mode = mode;
    this.wind = preset.wind;
    this.scene.background?.setHex(preset.sky);
    if (this.scene.fog) this.scene.fog.color.setHex(preset.fog);
    this.sunlight.intensity = preset.light;
    if (this.ground?.material?.color) this.ground.material.color.setHex(preset.ground);
    if (preset.rain && !this.rain) this.createRain();
    if (!preset.rain && this.rain) this.clearRain();
    return { ok: true, mode };
  }

  setTimeOfDay(value) {
    const preset = this.dayPresets[value];
    if (!preset) return { ok: false, error: "unknown-time-of-day" };
    this.timeOfDay = value;
    this.applyDayPreset(preset);
    return { ok: true, timeOfDay: value };
  }

  setAutoCycle(enabled) {
    this.autoCycle = Boolean(enabled);
    return this.autoCycle;
  }

  applyDayPreset(preset) {
    this.scene.background?.setHex(preset.sky);
    if (this.scene.fog) this.scene.fog.color.setHex(preset.fog);
    this.sunlight.intensity = preset.sun * (this.mode === "rainy" ? 0.48 : this.mode === "cloudy" ? 0.72 : 1);
    if (this.sunlight.position) this.sunlight.position.y = preset.sunY;
    if (this.ambientLight) this.ambientLight.intensity = preset.ambient;
    for (const head of this.lampHeads) {
      if (head.material && "emissiveIntensity" in head.material) head.material.emissiveIntensity = preset.lamp;
    }
  }

  updateDayCycle() {
    const phase = (this.time % this.dayCycleSeconds) / this.dayCycleSeconds;
    const index = Math.floor(phase * 4);
    const names = ["dawn", "day", "sunset", "night"];
    const name = names[index];
    if (name !== this.timeOfDay) {
      this.timeOfDay = name;
      this.applyDayPreset(this.dayPresets[name]);
    }
  }

  createRain() {
    const count = 520;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 34;
      positions[i * 3 + 1] = Math.random() * 16;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 42;
    }
    const geometry = new this.THREE.BufferGeometry();
    geometry.setAttribute("position", new this.THREE.BufferAttribute(positions, 3));
    const material = new this.THREE.PointsMaterial({ color: 0xb9d9ee, size: 0.075, transparent: true, opacity: 0.72 });
    this.rain = new this.THREE.Points(geometry, material);
    this.scene.add(this.rain);
  }

  clearRain() {
    if (!this.rain) return;
    this.scene.remove(this.rain);
    this.rain.geometry.dispose();
    this.rain.material.dispose();
    this.rain = null;
  }

  update(delta) {
    const dt = Math.min(Math.max(delta || 0, 0), 0.05);
    this.time += dt;
    if (this.autoCycle) this.updateDayCycle();
    this.clouds.forEach((cloud, i) => {
      cloud.position.x += dt * (0.12 + i * 0.025) * this.wind;
      if (cloud.position.x > 15) cloud.position.x = -15;
      cloud.position.y += Math.sin(this.time * 0.35 + i) * 0.0008;
    });
    this.trees.forEach((tree, i) => {
      tree.rotation.z = Math.sin(this.time * 1.25 + i * 0.7) * 0.012 * this.wind;
      tree.rotation.x = Math.cos(this.time * 0.9 + i) * 0.006 * this.wind;
    });
    if (this.rain) {
      const positions = this.rain.geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        let y = positions.getY(i) - dt * 11;
        let x = positions.getX(i) + dt * this.wind * 1.4;
        if (y < 0) {
          y = 13 + Math.random() * 4;
          x = (Math.random() - 0.5) * 34;
          positions.setZ(i, (Math.random() - 0.5) * 42);
        }
        if (x > 17) x = -17;
        positions.setXYZ(i, x, y, positions.getZ(i));
      }
      positions.needsUpdate = true;
    }
  }

  getState() {
    return { mode: this.mode, wind: this.wind, raining: Boolean(this.rain), timeOfDay: this.timeOfDay, autoCycle: this.autoCycle };
  }

  dispose() { this.clearRain(); }
}
