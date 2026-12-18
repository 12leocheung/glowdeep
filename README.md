# GLOWDEEP

**Wake the deep.** A deep-sea light-routing puzzle roguelite. One sitting takes about fifteen minutes.

You keep the last lamp on the seabed. Light crystals sit in your kit. Place them on the 7×7 floor, fire the lamp, and watch the beam run in straight lines. The beam wakes every sleeping glowling it reaches. Wake them all before your crystals run out.

## Play

- Live build: https://ebbkeeper-dxcnig.freebuff.site/
- Local: run `npm start`, then open http://localhost:3000

The game has no dependencies and no build step. It needs Node.js 18 or newer. `npm start` runs `server.mjs`, a small static file server.

## The game

- **3 Nights, 12 visitors each.** Each visitor brings one puzzle. Every Night has 4 tides of 3 visitors.
- **4 critics.** The third visitor of each tide brings a critic who adds a rule: one shot only, a smaller kit, a shorter beam, or extra rocks.
- **11 charms.** After each served visitor, pick one tide gift from three. Charms add crystals or change how beams, kits and score work.
- **6 stamps.** Clear Nights and hit feats to fill the stamp shelf.
- **Scores and progress** stay in your browser (local storage). Settings cover juice, animation speed, reduce motion, screen flash, board shake, hit-stop, four volume sliders (music, effects, ambience, interface) and mute.

## Crystals

| Crystal | Effect |
| --- | --- |
| Mirror | Bends the beam 90°. Tap or click a placed Mirror to flip it. |
| Splitter | The beam goes straight and a branch turns right. |
| Prism | White light splits into Rose (left) and Aqua (right). Colored light passes straight. |
| Trident | The beam goes straight and branches left and right. |
| Kaleido | White light goes straight and splits into Rose (left) and Aqua (right). |

Mirror, Splitter and Prism are in the base kit. Trident and Kaleido join the kit through charms. A pearl glowling wakes to white light. Rose and Aqua glowlings wake only to light of their own color. Veiled buds hide their color.

## Controls

- **Click or tap** a cell to place the selected crystal. Click a placed Mirror to flip it.
- **Drag** a placed crystal to move it. **Right-click** or **long-press** to remove it.
- **1–5** select a crystal. **Arrow keys** move the cell cursor. **Enter** places a crystal. **Backspace** or **Delete** removes one.
- **F** fires the lamp. **C** clears the board. **Esc** deselects, or opens the leave prompt.
- **Space**, **Enter** or **Esc** skips the beam animation. Click **Skip** to skip it too.
- In the tide gift, press **Enter** or **1–3** to pick a charm.

## Project layout

- `index.html`, `styles.css`: the single page app (title screen, game screen, overlays).
- `src/engine.js`: rules, beam trace, shot preview, visitor plan generator and the guarantee that each puzzle can be solved.
- `src/data.js`: crystals, visitors, critics, charms, stamps and scoring.
- `src/main.js`: screen rendering, save data, settings, input and the presentation timeline.
- `src/art.js`: SVG art for glowlings, crystals, visitors and stamps, plus the title screen scene.
- `src/fx.js`, `src/audio.js`: particle effects and Web Audio music and sound.
- `server.mjs`: local static server.
- `assets/fonts/`: Fraunces and Outfit (SIL Open Font License 1.1), with their license texts.
