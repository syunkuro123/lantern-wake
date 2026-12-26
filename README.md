# Lantern Wake

[**Play for one minute**](https://syunkuro123.github.io/lantern-wake/) · [How it was made and the prompt](PROMPT.md)

![A folded boat carrying a lantern through a town at sunset](cover.jpg)

Every gold lantern you catch lights a stretch of river. At the end of the run, each one becomes a paper crane. Can you send up all 72?

| Input | Steer | Turn into a crane |
| --- | --- | --- |
| Keyboard | ← → or A and D | Hold Space or ↑ |
| Mouse | Move across the river | Hold the mouse button |
| Touch | Drag a finger sideways | Hold Fly with a second finger |

Release to turn back into a boat. Use P or Escape to pause. Watch a run lets you see a perfect route using the same steering, timing and collision rules as a human player. Tap the river to take over with a fresh run. A demo never changes your personal best.

English and Japanese are included. WebGL 2 is required. You can also save [index.html](index.html) and open it offline. The game loads its own geometry, shaders, and stereo audio from that one file. The only saved game data is your best score in your browser.

## Inside the river

- [run.js](run.js) defines 24 groups of three lights. The flight coach reads the route and steers through it. It cannot award itself a point.
- [fold.js](fold.js) moves the creases of a single triangle mesh through a changing wing angle. Its particle pool handles trails, embers and fireworks.
- [town.js](town.js) builds the town in seeded 28-metre sections. The renderer drops distant geometry as the boat travels. [paint.js](paint.js) batches the surfaces and lights. A wave of illumination travels along the windows after a pickup.
- [tide.js](tide.js) renders the riverbank again from a camera beneath the water. A fragment shader distorts that reflection with wave noise, the turning wake and expanding splash rings.
- [koi.js](koi.js) bends fish along a travelling wave as they jump. [flight.js](flight.js) gives the cranes in the final shot their own phase, height and wingspan.
- [world.js](world.js) steers the camera beneath gates and bridges, and [main.js](main.js) handles input, sound, language and playback.

## Build and test

Use Node.js 22 or newer. Run these commands from this directory.

```sh
npm ci
npm run build
npm test
```

Open the resulting index.html directly. The tests check the entire run at eight simulation rates, including deliberate misses, plus the generated geometry and fold poses.

Made by Sun with GPT-6.3 Astra in Codex. Original game art is generated in real time. The score, glass bell and paper sound were generated locally with Stable Audio 3. The renderer uses [Three.js](THREE-LICENSE.txt). BudouX helps segment the Japanese UI at build time.
