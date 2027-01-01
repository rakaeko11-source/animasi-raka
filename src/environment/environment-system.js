/**
 * Living environment controller: atmosphere presets, wind, cloud drift and rain.
 * It animates existing scene elements and owns lightweight rain particles.
 */
export class EnvironmentSystem {
  constructor({ THREE, scene, sunlight, clouds = [], trees = [], ground = null }) {
    if (!THREE || !scene || !sunlight) throw new Error("EnvironmentSystem requires THREE, scene and sunlight.");
    this.THREE = THREE;
    this.scene = scene;
    this.sunlight = sunlight;
    this.clouds = clouds;
    this.trees = trees;
    this.ground = ground;
    this.time = 0;
    this.mode = "sunny";
    this.wind = 1;
    this.rain = null;
    this.presets = {
      sunny:  { sky: 0x87ceeb, fog: 0x87ceeb, light: 2.2, wind: 0.7, rain: 0, ground: 0x55964a },
      cloudy: { sky: 0x8798a5, fog: 0x8798a5, light: 1.25, wind: 1.1, rain: 0, ground: 0x507b4a },
      sunset: { sky: 0xe99a70, fog: 0xe99a70, light: 1.55, wind: 0.55, rain: 0, ground: 0x647b42 },
      rainy:  { sky: 0x536477, fog: 0x536477, light: 0.72, wind: 1.8, rain: 1, ground: 0x3f6747 }
    };
    this.applyMode("sunny");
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
    if (!preset.rain && this.rain) {
      this.scene.remove(this.rain);
      this.rain.geometry.dispose();
      this.rain.material.dispose();
      this.rain = null;
    }
    return { ok: true, mode };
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

  update(delta) {
    const dt = Math.min(Math.max(delta || 0, 0), 0.05);
    this.time += dt;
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

  getState() { return { mode: this.mode, wind: this.wind, raining: Boolean(this.rain) }; }

  dispose() {
    if (!this.rain) return;
    this.scene.remove(this.rain);
    this.rain.geometry.dispose();
    this.rain.material.dispose();
    this.rain = null;
  }
}
