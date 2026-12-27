// Words printed on the paper behind the set. They are laid on in screen space, so they stay square to the page
// whatever the paper's curve does, but they take the paper's light, its shadows and the lens, and anything
// standing on the set covers them.
import * as THREE from 'three';

export function printOnPaper(stage) {
  const mat = stage.set.backdrop.material, sheet = document.createElement('canvas');
  const tex = new THREE.CanvasTexture(sheet); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const u = { uWord: { value: tex }, uWordRes: { value: new THREE.Vector2(1, 1) }, uInk: { value: new THREE.Color(0) } };
  const before = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    before(s, r); Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uWord; uniform vec2 uWordRes; uniform vec3 uInk;')
      .replace('#include <roughnessmap_fragment>', '{ vec2 w = gl_FragCoord.xy / uWordRes; diffuseColor.rgb = mix(diffuseColor.rgb, uInk, texture2D(uWord, w).a * 0.96); }\n#include <roughnessmap_fragment>');
  };
  mat.customProgramCacheKey = () => 'clay-paper';
  mat.needsUpdate = true;
  return {
    ink: u.uInk.value,
    // width and height are the drawing buffer's size; paint(ctx) draws in those pixels.
    draw(width, height, paint) {
      sheet.width = width; sheet.height = height;
      const c = sheet.getContext('2d'); c.clearRect(0, 0, width, height); c.fillStyle = '#fff'; paint(c);
      u.uWordRes.value.set(width, height); tex.dispose(); tex.needsUpdate = true;
    },
    dispose() { tex.dispose(); sheet.width = sheet.height = 0; },
  };
}
