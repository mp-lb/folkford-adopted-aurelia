# Aurelia · Isle of Light

Explore a windswept island at sunset. Walk or glide through seven sun shards in any order to restore the lighthouse. After the beacon lights, you can keep exploring or take a flight from the newly opened lookout.

## Folkford edition

Adapted from [ammosu’s original game](https://github.com/ammosu/aurelia-isle-of-light/tree/fe24eacd37dca054957f7e5ba35b9ccb099b0da5). This solo edition uses the Folkford canvas, loading indicator and request context. Right-drag requests mouse capture. Progress lasts for the current session. Fullscreen and saved preferences depend on browser permissions.

The Folkford builder bundles `web/main.ts` directly. No installation or network access is needed by the game. The frame reads `folkford.yaml` for mouse capture and `folkford.json` for registration. The standalone build below uses the same entry point.

Three.js 0.180.0 lives in `web/vendor` with its [MIT license](web/vendor/LICENSE). The two minified modules come from the npm package’s build directory. Water, RoundedBoxGeometry and BufferGeometryUtils come from examples/jsm with local import paths. Keep the notices in `web/notices.ts` and `folkford.json` in sync with both licenses. Players can read them under **How to play → Credits and licenses**.

![Sunset over Aurelia](out/Aurelia.png)

Build it yourself (see *Development*) and open **dist/index.html** in a WebGL 2 browser. The production build is one self-contained file and works offline. Sound begins with your first interaction.

## Getting around

| Action | Keyboard and mouse |
| --- | --- |
| Begin or continue | Enter |
| Move | WASD or arrow keys |
| Sprint | Hold Shift |
| Jump | Tap Space |
| Glide | Hold Space through a jump or while falling. Release to fold the sail. |
| Steer in flight | Look where you want to fly, bank with A and D, brake with S, or hold Shift for speed |
| Look around | Hold the **right mouse button** and move the mouse, or turn with Q and E |
| Tilt and recenter | Z and X to tilt, R to face the traveler's heading |
| Face the marked shard | G or click the compass label |
| Zoom | Mouse wheel |
| Map | Tab to open or close. Click a diamond or select one with ← and →. Enter to face it. Backspace to clear the pin. |
| Change time of day | T |
| Hide or show the interface | P |
| Sound and fullscreen | M and F |
| Help and pause | H and Esc |

On a touchscreen, move with the left stick and drag the world to look around. Push the stick to its edge to sprint. Tap the arrow to jump or hold it to glide. Swimming starts automatically in deep water.

Right-button look locks the pointer while held when the browser allows it. Moving right turns right and moving down looks down. If the browser declines pointer lock, right-drag still works. The pause menu lets you adjust mouse sensitivity, invert vertical look, toggle music separately from effects, and return to Sunward Hill with your shards intact.

For smoother play on slower graphics hardware, choose **Graphics · Performance** in the pause menu. This lowers the render resolution and skips the bloom pass. Browsers without support for the cinematic effects use direct rendering automatically. The game remembers your graphics, music and look preferences when local storage is available.

The gold diamond suggests a route around the island. A map pin takes priority until you reach it or clear it. The chart's dotted trails show paths on land. For a shortcut across the bay, face Shell Beach from North Pass and hold Shift, W and Space together.

After the seventh pickup, Enter or Esc skips to your journey recap. **Keep exploring** returns to the last shard. **Visit the lighthouse lookout** takes you to the high deck, where holding Space launches the glider. Revisit it from the pause menu or by pressing Enter on the lighthouse steps.

**Continue journey** preserves progress in the current tab. Reloading or closing the page ends that session.

## Development

With Node.js and npm installed, run these commands from the project folder.

```sh
npm ci --ignore-scripts
npm run dev
npm test
npm run build
```

The development server prints its URL. The tests use the actual island and motion code without drawing frames. They exercise simulated pointer events, camera clearance, two continuous routes through all seven shards, jumping, gliding, swimming, chart pins, time presets, the finale and the lookout.

Three.js generates the meshes, terrain, flowers, character, glider and wildlife. The water uses a reflected camera and a shoreline depth texture generated from the island's height field. Canvas draws the chart from that same surface. The soundtrack and effects use generated Web Audio buffers, oscillators and filters. No external art, fonts or sound files are required.

## Render previews

[Sunset](out/Aurelia.png) · [Gliding](out/Gliding.png) · [Moonlight](out/Moonlight.png) · [Lighthouse lookout](out/Lookout.png)

These are HUD-free renders from the game. The production file uses no preview images.

## How this was made

Aurelia was written by an AI coding agent as an experiment: **GPT-6.3 Astra** (ultra reasoning effort) running headless in the Codex CLI, starting from an empty folder. The original brief is in [docs/PROMPT.md](docs/PROMPT.md) and the agent's own progress log is in [docs/DEVLOG.md](docs/DEVLOG.md).

- **Session 1 (≈ 9 min):** island, traveler, beacon, sea and first build — stopped when the usage quota ran out.
- **Session 2 (30 min):** first playable version, gliding, swimming, map, finale and tests.
- **Human playtest:** the mouse camera turned the opposite way to most third-person games. The fix (right-button look in standard direction, pointer lock, equal axis sensitivity, invert-Y option) was made by hand with Claude Code.
- **Session 3 (60 min):** a keyboard-and-mouse polish pass driven by that playtest — sensitivity slider, camera collision, route guidance, audio, lookout ending; tests grew from 9 to 38.

All meshes, textures, music and sound are generated in code; no external assets or AI-generated images were used.

## License

[MIT](LICENSE)

