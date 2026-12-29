# Round 3: ten prompts, run blind again

Same ten prompts as [round 1](../README.md) and the same rating scale (good / ok / weak) and 6-round cap. Each prompt went to one fresh agent, once. The agent saw only the prompt text and a copy of `skills/claymation` in its own folder: no repo, no old scenes, no old results. Nobody reran a prompt to get a better score, and the bad results are in here.

**We graded these ourselves.** There is no outside judge. The rating is one person's look at the final image plus what the agent itself reported as still wrong, using the same scale as the earlier rounds. Read the pictures and decide for yourself.

- Tested commit: `c514a0f` (main on 30 December 2026), skill copied from `skills/claymation` before any run.
- Machine: Apple silicon Mac, Node 26.15, ffmpeg installed, ImageMagick not.
- Order run: robot, ramen, cake, penguin, cat, bread, lighthouse, balloons, fox, snail.
- Round 1 and round 2 results are untouched.

## Scores

Time is wall-clock minutes from sending the prompt to the agent until it came back, so it includes writing the scene. Build seconds and triangles come from `--stats` on the final scene.

| # | Prompt | Round 1 | Round 2 (blind) | **Round 3** | Rounds | Time | Build s | Triangles |
|---|---|---|---|---|---|---|---|---|
| 5 | [Robot watering a plant](robot/) | good | not rerun | **ok** | 6 (cap) | 2.2 min | 0.1 | 0.08 M |
| 7 | [Ramen with steam](ramen/) | good | not rerun | **good** | 5 | 2.3 min | 0.1 | 0.32 M |
| 9 | [Birthday cake](cake/) | good | not rerun | **good** | 3 | 1.3 min | 0.1 | 0.52 M |
| 3 | [Penguin slide game](penguin/) | weak | ok | **ok** | 6 (cap) | 6.5 min | 0.1 | 1.53 M |
| 1 | [Cat on a windowsill](cat/) | ok | ok | **ok** | 5 | 1.8 min | 0.1 | 0.19 M |
| 2 | [Bread in the oven](bread/) | ok | ok | **ok** | 6 (cap) | 2.6 min | 0.1 | 0.29 M |
| 6 | [Lighthouse at night](lighthouse/) | weak | good | **ok** | 4 | 2.0 min | 0.2 | 0.51 M |
| 10 | [Balloon festival](balloons/) | ok, over budget | good | **ok** | 5 | 2.2 min | 0.1 | 1.39 M |
| 4 | [Fox under a tree](fox/) | ok | good | **ok** | 4 | 1.5 min | 0.1 | 0.34 M |
| 8 | [Snail and turtle race](snail/) | ok | good | **weak** | 5 | 3.2 min | 0.1 | 1.24 M |

Round 3: 2 good, 7 ok, 1 weak. Round 1 was 3 good, 5 ok, 2 weak. Round 2 reran seven prompts and got 4 good, 3 ok, 0 weak, which put all ten at 7 good, 3 ok, 0 weak.

So this round is not better than round 2. Four prompts that round 2 rated good came back ok or weak (lighthouse, balloons, fox, snail). Each is one run by a different agent, so some of that is the spread between runs, not a change in the skill. We did not look into which.

## Why each rating

- **Robot, ok.** Likeable and it reads, but the bottom third of the square is empty floor and the water drops are tiny. The agent ran out of rounds before fixing the framing. Round 1 had better motion.
- **Ramen, good.** Reads at once and looks appetising. The steam is flat grey discs and the noodles are stiff. The agent stopped at 5 rounds with the checklist not fully passed.
- **Cake, good.** Clean and cheerful, done in 3 rounds. Flames are blobby, the cherries have a dark band at the base, and nothing sits in front of or behind the cake.
- **Penguin, ok.** Plays, 17 of 17 logic tests pass, and the phone view sees 3.6 s ahead at the start. But the camera is behind the penguin, the snow spray clumps into a white blob, the hill barely reads as a slope and the lower left is empty shadowed snow.
- **Cat, ok.** A clay tabby on a sill in rainy light, loop closes. The eyes are tiny slits so it looks drowsy, not asleep, the trees outside are flat discs and the rain is a few runners.
- **Bread, ok.** A teal toy oven with three golden loaves. They look baked, not rising. The tall shape has empty bands and the hero page was never opened in a browser, so it is untested.
- **Lighthouse, ok.** The sea and the rock read as clay and the lamp glows. The beams are faint smears, the whole picture is dark with low contrast and the foreground rocks are blurred blobs. Round 2 got this prompt to good.
- **Balloons, ok.** Reads as a balloon festival and is inside the budget. The hills are smooth blobs, the sky is a flat blue wall and a bare hill fills the left third.
- **Fox, ok.** A good fox face and tail, but the tree is two plain trunks with no canopy, and the fox is awake, not asleep. Round 2 got this to good.
- **Snail, weak.** It does not feel like a race: the two bob and swap places a little. The snail's shell covers part of the turtle, `kit.overlap` was never run, the turtle's legs look like stumps and half the frame is empty sand. This one is borderline ok. We gave it weak because the main thing in the brief, the race, does not come across.

## Differences from round 1 you should know about

- **Build time is not comparable.** Every final scene reports 0.1 to 0.2 s here, against 1.4 to 20 s in round 1. Different machine and a newer kit. Agents also noted the number looks too low to trust. A plain `--still` render of the snail takes about 1 to 3 s end to end.
- **Wall-clock time is not comparable either.** These agents worked on their own with no waiting on a person, so 1 to 7 minutes is not the same measure as 3 to 21 in round 1.
- **JPEG quality.** The final stills were made with ffmpeg `-q:v 3`, not quality 88 as before.
- **Some agents stopped early.** Ramen, cat and snail stopped at round 5 on their own call. Cake stopped at 3, lighthouse at 4, balloons at 5 and fox at 4 with checklist items still open. None of them ran the fresh-eyes review step.
- **The agents graded their own faults** in their reports. The ratings above are ours.

## Skill problems the agents hit

Most often: nothing in SKILL.md says that raising the camera `target` moves the subject down in the frame; `--size fullhd` is 16:9, so a square or tall brief needs an explicit size; `--crop` and `--sheet` write files with `-crop` and `-sheet` added to the name; there is no recipe for steam, rain on glass, flames, a rising loaf or a walking turtle; `kit.frame` with the tall options still left empty bands in the bread run; and `eyes: 'closed'` in `kit.critter` came out as dark pits, not lids. Each folder's `NOTES.md` has the rest.

## Files

Each folder has the scene the agent wrote, `final.jpg` (the final still), `final.webp` (the loop, where the brief is a loop), every round's still as `round1.jpg` onwards, and `NOTES.md` with the numbers and the agent's own list of faults. The penguin folder is the whole game (`scene.js`, `logic.js`, `index.html`, `tests/`) with `final-wide.jpg` and `final-phone.jpg`. The bread folder has the hero `index.html`.
