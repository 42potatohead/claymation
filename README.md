<h1 align="center">claymation</h1>

<p align="center"><b>Draw something. It comes alive in clay.</b></p>

<p align="center"><a href="https://fournarin.github.io/claymation/"><img src="gallery/draw.webp" width="960" alt="A red clay cat stands on paper. A finger draws a blue circle beside it, which swells into clay and opens its eyes, then gets two legs and two arms pulled out of it. The pair turn up in a clay pond and on a floating island"></a></p>

<p align="center"><a href="https://fournarin.github.io/claymation/"><b>Draw your own in the browser</b></a><br>Nothing to install, nothing uploaded. Put your creature in a clay pond, on a floating island or beside a word, and keep the film.</p>

claymation is a clay kit for three.js, with a skill that teaches your coding agent to use it. Describe a scene, and the agent sculpts it, lights it, animates it twelve poses a second and renders the video. Every shape is made in code, with no downloaded models and no video AI.

Good for launch loops, page heroes, greetings, title letters and small games.

```bash
npx skills add fournarin/claymation
```

It works in Claude Code, Codex, Cursor and [many others](https://github.com/vercel-labs/skills). You need Node 22.20 or newer, and ffmpeg for video. Then ask for something:

> A clay cat asleep on a windowsill while rain runs down the glass, as a 6 second loop.

In our [test runs](evals/README.md) a scene took an agent 3 to 21 minutes. Those runs are all published, misses included.

## Four scenes that ship with it

| | |
| --- | --- |
| <img src="gallery/breakfast.webp" width="420" alt="A clay breakfast: fried egg on toast, strawberries, a steaming mug, jam and daisies"><br>*"A clay breakfast on a wooden table: fried egg on toast, strawberries, a mug of coffee with steam, jam and daisies."* | <img src="gallery/balloon-hill.webp" width="420" alt="A red and cream hot-air balloon beside a floating island with a cottage"><br>*"A hot-air balloon bobbing beside a little floating clay island with a cottage and a tree, birds and clouds drifting by. Loops."* |
| <img src="gallery/pad-hop.webp" width="420" alt="A clay frog hopping across drifting lily pads"><br>[Play it](https://fournarin.github.io/claymation/games/pad-hop/): *"A frog crosses an endless pond by hopping onto drifting lily pads."* | <img src="gallery/clay-letters.webp" width="420" alt="Clay letters spelling HELLO hop one after another beside a beating clay heart"><br>*"Rolled clay letters spelling HELLO hop one after another on a craft table, then the clay heart cut from a sheet beside them beats twice. Loops."* |

We polished these by hand over many rounds. The [films page](https://fournarin.github.io/claymation/showcase/) also has the ones made from a single sentence, labelled with how long each took.

## Without an agent

Edit a scene in the [playground](https://fournarin.github.io/claymation/playground/), or use the kit from npm:

```bash
npm install claymation three@0.162.0
```

```js
// ball.js
export const meta = { seconds: 1, light: 'golden' };

export function build({ kit, scene, camera, aspect }) {
  kit.frame(camera, aspect, { target: [0, 0.5, 0], width: 3, height: 2 });
  const ball = kit.piece(kit.sd.sphere(0, 0.3, 0, 0.3), [-0.4, 0, -0.4, 0.4, 0.7, 0.4], 0xdb3f28);
  scene.add(ball);
  return { update(t) { const h = kit.hop(t, 1, 0.6); ball.position.y = h.y; kit.squash(ball, h.s); } };
}
```

```bash
npx claymation ball.js --mp4      # or --webp, --gif, --still 0.5 --size 4k, --glb for Blender
```

The same file plays live on a web page. [Using the kit in your own code](docs/library.md) covers that, clay letters and logos, drawings, and exporting.

## What makes it look like clay

<p align="center"><img src="gallery/breakdown.jpg" width="960" alt="One frog three times: plain smooth shapes, then with lumps and dents, then with the clay surface, light and lens"></p>

Smooth shapes come first. Then they are pressed: lumps, thumb dents, joins that melt together. Then come the waxy surface with its finger marks, a warm lamp over a paper backdrop, and a macro lens that makes it all look a hand's width tall. Poses change twelve times a second, and the surface shifts a little each time, as if somebody had touched it.

## Why not a video model?

| | claymation | AI video |
| --- | --- | --- |
| Change one thing | Edit a line. The rest stays put. | Prompt again. |
| Loop | The first and last pose are the same. | Often jumps. |
| On a web page | Runs live and reacts. | A video file. |

A video model is still the better choice for a crowd, a real face or a camera flying through a city. This is for small sets and a few characters, seen close.

## Limits

three.js is pinned to 0.162, the last release that renders without a browser or a screen, which is how your agent makes its films. Detailed scenes take a few seconds to sculpt before the first frame. Hands and human faces are hard to do well.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) has the setup, and there are [good first issues](https://github.com/fournarin/claymation/labels/good%20first%20issue). MIT licence.
