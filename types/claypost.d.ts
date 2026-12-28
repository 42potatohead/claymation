// Types for claypost.js: the macro lens.
import type * as THREE from 'three';
import type { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';

export interface LensOptions {
  /** Screen height of the sharp band, 0 bottom to 1 top. */
  focus?: number;
  band?: number;
  /** 0 off, 2.5 a believable macro lens, 5 a strong toy-model look. */
  blur?: number;
  vignette?: number;
  grain?: number;
  /** Leave the backdrop transparent with alpha-preserving tone mapping. */
  clear?: boolean;
  /** MSAA sample count for the WebGL2 scene target (default 4, 0 to disable). */
  samples?: number;
}
export interface ClayLens {
  composer: EffectComposer;
  set(options?: Omit<LensOptions, 'clear' | 'samples'>): void;
  /** Call after renderer.setSize or setPixelRatio. */
  setSize(): void;
  render(frame?: number): void;
}
export declare function clayLens(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, options?: LensOptions): ClayLens;
