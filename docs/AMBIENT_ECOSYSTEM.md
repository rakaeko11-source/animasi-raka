# Ambient ecosystem animation

`EnvironmentLifeSystem` adds lightweight procedural life to the Three.js scene:

- five small birds with flapping wings and looping horizontal flight;
- four butterflies with wing flaps and drifting paths;
- twenty-four grass clumps reacting to wind;
- a simple red-and-white flag reacting to wind.

The system is created with `new EnvironmentLifeSystem({ THREE, scene })` and updated once per frame with `update(deltaSeconds)`. Call `setWind(value)` to set wind strength from 0 to 3. Call `dispose()` when removing the scene.

The main page connects wind strength to the active `EnvironmentSystem` weather preset. The ecosystem update is paused with the scene's pause control.

## Limitations

This is a low-poly procedural ambience layer designed for mobile browser performance. Birds and butterflies follow simple looping motion, not obstacle-aware paths or flocking simulation. Grass is represented by small clumps, and the flag uses a simple rotation rather than cloth simulation. There are no bird calls, insect sounds, collision responses, or environmental interactions with character rigs yet.
