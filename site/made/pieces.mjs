// Things other people made with claymation, the ones to open with first. Only work that really uses the kit or the skill goes here: open
// it, and find the kit in its code. Work that was only inspired by claymation, or is still a plan, stays out.
//   what:    one line on what it is, in our words
//   by, who: the maker's name and their page
//   see:     where the original is; the card opens it. `seeLabel` says what happens there
//   code:    the scene or the source, for people who want to learn from it
//   ask:     the sentence it was made from, when the maker has published it
//   colour:  the clay the title sits on while there is no picture
//   picture: { still, clip, aspect, alt }. Shown straight from the address where its maker published it, so it is never copied
//            into this MIT repository, and it is gone here when they take it down there. Only with a `yes`, the address where
//            the maker allows a copy (their licence, or their answer), may it be a file in site/made/media.
// When a maker wants theirs gone: take it out here, out of the row in site/index.html and out of the README, the same day.
// tests/made.test.mjs fails while one of the three still shows it.
// After a change here:  npm run made

export const PIECES = [
  {
    id: 'pelican', title: 'A pelican riding a bicycle', by: 'Matt Cruikshank', who: 'https://github.com/MattCruikshank',
    what: 'It pedals along a seaside boardwalk in a blue scarf, with two fish in the basket and a gull looking on.',
    ask: 'Generate a pelican riding a bicycle.',
    see: 'https://mattcruikshank.github.io/pelican-bicycle/', seeLabel: 'Watch it',
    code: 'https://github.com/MattCruikshank/pelican-bicycle/blob/main/scenes/pelican-bicycle.js', colour: 'sea',
    picture: { still: 'https://mattcruikshank.github.io/pelican-bicycle/pelican-bicycle-still.png', clip: 'https://mattcruikshank.github.io/pelican-bicycle/pelican-bicycle.mp4', aspect: '16 / 9', alt: 'A clay pelican in a blue scarf rides a red bicycle along a seaside boardwalk, two fish in the basket' },
  },
  {
    id: 'programmer', title: 'A programmer, late at night', by: 'Deepak Jois', who: 'https://github.com/deepakjois',
    what: 'He types in the glow of the monitor, reaches over and clicks the lamp on. It stutters, the desk goes warm, and he smiles.',
    see: 'https://github.com/cottongeeks/playground/tree/main/claymation-programmer', seeLabel: 'Watch it',
    code: 'https://github.com/cottongeeks/playground/blob/main/claymation-programmer/scenes/programmer.js', colour: 'night',
    picture: { still: 'https://raw.githubusercontent.com/cottongeeks/playground/main/claymation-programmer/out/programmer.webp', aspect: '16 / 9', alt: 'A clay programmer with a beard and round glasses types at night and clicks the desk lamp on' },
  },
  {
    id: 'doughnut-meadows', title: 'Doughnut Meadows', by: 'Harshit Bisht', who: 'https://github.com/Harshit17x',
    what: 'A racing circuit in the browser game Slop Drift: apple trees, windmills, sunflowers and a bakery with a doughnut on its roof. It opens at level 7.',
    see: 'https://slop-drift.vercel.app', seeLabel: 'Play it',
    code: 'https://github.com/Harshit17x/Slop-Drift/tree/main/src/render/clay', colour: 'leaf',
    picture: { still: 'https://raw.githubusercontent.com/Harshit17x/Slop-Drift/main/src/assets/maps/previews/clay.jpg', aspect: '16 / 9', alt: 'A racing car on a clay road between apple trees, flower beds, a cottage and a bakery with a doughnut on its roof' },
  },
  {
    id: 'clay-cat', title: 'A red cat in five moods', by: 'maxproske', who: 'https://github.com/maxproske',
    what: 'Focused, happy, asleep, winning and worried, with a little set of stickers to go with them.',
    see: 'https://github.com/maxproske/clay-stickers', seeLabel: 'See them all', colour: 'butter',
    picture: { still: 'clay-cat.jpg', aspect: '16 / 9', alt: 'A red clay cat with a crown on, both arms up, between four more of itself: in yellow glasses, waving, asleep and worried', yes: 'https://github.com/maxproske/clay-stickers/blob/main/LICENSE' },
  },
  {
    id: 'desk', title: 'A desk on a home page', by: 'Adam Stirtan', who: 'https://github.com/adamstirtan',
    what: 'A desk with a steaming mug, a busy monitor and a rack of home servers, sculpted live in the page. Scroll down a little.',
    see: 'https://www.adamstirtan.net/', seeLabel: 'Visit it',
    code: 'https://github.com/adamstirtan/adamstirtan.net/blob/main/src/app/src/components/clayDeskScene.ts', colour: 'lilac',
  },
];
