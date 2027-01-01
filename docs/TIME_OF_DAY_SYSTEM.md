# Time of day and lighting cycle

The environment controller now supports four lighting presets: dawn, day, sunset and night. The mobile HUD exposes a time selector and an automatic-cycle toggle.

API:
- `setTimeOfDay("dawn" | "day" | "sunset" | "night")`
- `setAutoCycle(true | false)`
- `getState()` includes `timeOfDay` and `autoCycle`

The automatic cycle uses a 150-second loop split into four equal phases. It changes sky and fog colors, directional-light intensity and height, hemisphere-light intensity, and the emissive intensity of the school lamps.

Weather remains separately selectable. Rain and cloud presets can reduce sunlight intensity; the time-of-day preset controls the overall ambient lighting and sky. The system uses discrete phase changes rather than physically accurate atmospheric scattering.

## Limitations

This is a stylized lighting cycle for a mobile browser demo. It does not yet calculate physically accurate sun angles, soft moving shadows, stars, moon phases, animated water ripples, refraction, lightning or sound. Puddle reflections and shadow maps are documented separately in `REFLECTIONS_AND_SHADOWS.md`. Weather and time-of-day are separate controls and their visual combinations are intentionally simplified.
