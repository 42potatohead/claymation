// A red clay ball hops on the spot. The shortest whole scene: change a number and see what happens.
export const meta = { seconds: 1, light: 'golden' };

export function build({ kit, scene, camera, aspect }) {
  kit.frame(camera, aspect, { target: [0, 0.5, 0], width: 3, height: 2 });

  // kit.sd has the shapes. A piece is a shape, the box it fits in (two corners) and a colour.
  const ball = kit.piece(kit.sd.sphere(0, 0.3, 0, 0.3), [-0.4, 0, -0.4, 0.4, 0.7, 0.4], 0xdb3f28);
  scene.add(ball);

  // Called twelve times a second with the time in seconds.
  return {
    update(t) {
      const h = kit.hop(t, 1, 0.6);        // one hop a second, 0.6 high
      ball.position.y = h.y; kit.squash(ball, h.s);
    },
  };
}
