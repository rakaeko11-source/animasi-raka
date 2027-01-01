# Character Behavior System

Status: DRAFT

## Purpose
Behavior is the high-level intent layer. It decides *what a character is trying to do*; the character-specific handler decides *how its body performs it*. This prevents humanoids, quadrupeds, robots, and fantasy creatures from being forced into the same locomotion logic.

## Included runtime
- Behavior registry with named states and explicit allowed transitions.
- Per-instance behavior controller, elapsed time, context data, and traits.
- Event triggers and state enter/update/exit hooks.
- Optional bridge to UniversalAnimationSystem.
- Delta-time clamping for stable mobile updates.

## Register a behavior
```js
const behaviors = new BehaviorRegistry();
behaviors.register("follow", {
  animation: "walk",
  transitions: ["idle", "approach", "greet", "avoid"],
  enter: ({ data }) => { data.startedFollowing = true; },
  update: ({ root, data, traits, deltaSeconds }) => {
    // Supply character-specific movement/path-following here.
    // Example: data.movementHandler({ root, target: data.target, traits, deltaSeconds });
    data.movementHandler?.({ root, target: data.target, traits, deltaSeconds });
  }
});
const behaviorSystem = new CharacterBehaviorSystem(factory, animationSystem, behaviors);
behaviorSystem.attach("dog#1", {
  initial: "idle",
  traits: { curiosity: 0.8, sociability: 0.4 },
  context: { target: playerObject }
});
behaviorSystem.transition("dog#1", "follow", "target-spotted");
```

## Built-in transition vocabulary
Default transition links are provided for idle, wander, follow, approach, greet, and avoid. These are transition names, not automatic AI implementations. Register each state with its own update handler. A missing handler is never replaced with invented movement.

## Personality / traits
Traits are immutable per controller and available to every behavior handler. Example dimensions can include curiosity, sociability, courage, energy, caution, or playfulness. They are numeric or descriptive inputs, not psychological diagnoses or guaranteed outcomes. Character-specific rules decide how traits affect choices.

## Integration
The system is deliberately separate from the renderer and the animation clips. It can be paired with the Universal Animation System; each behavior may request a semantic animation on entry. Movement, pathfinding, collision avoidance, facial acting, and dialogue remain character/scene-specific modules.

## Limitations
- This is a behavior state machine, not a machine-learning model or autonomous planner.
- No obstacle navigation, perception, dialogue generation, or emotion inference is included.
- Handlers must be supplied for actual movement and decision logic.
- No visual browser test is claimed by this implementation.
