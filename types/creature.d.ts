// Types for assets/scenes/creature.js: one clay creature out of many, described by a recipe.
import type { SceneMeta, SceneModule } from './claystage.js';

export interface FingerPress { p: { x: number; y: number; z: number }; n: { x: number; y: number; z: number }; r: number; d: number }
export interface Recipe {
  body: 'pear' | 'egg' | 'bean' | 'gumdrop' | 'loaf';
  eyes: 'big' | 'beads' | 'one' | 'three';
  top: 'sprout' | 'round' | 'floppy' | 'horns' | 'stalks' | 'none';
  mouth: 'smile' | 'oh' | 'tooth' | 'wobble';
  legs: 'feet' | 'arms' | 'none';
  pattern: 'plain' | 'belly' | 'spots';
  colors: 'tomato' | 'apricot' | 'mustard' | 'pea' | 'bottle' | 'sky' | 'ultramarine' | 'plum' | 'bubblegum' | 'bone' | 'liquorice' | 'clay';
  seed: number;
  presses: FingerPress[];
}
export declare const PARTS: { [K in 'body' | 'eyes' | 'top' | 'mouth' | 'legs' | 'pattern']: Recipe[K][] };
/** Body, accent, paper and ink for each set of colours. */
export declare const COLORS: Record<Recipe['colors'], [number, number, number, number]>;
export declare const DEFAULT: Recipe;
/** The most finger presses one creature carries. */
export declare const PRESSES: number;
/** Fill in what is missing, and swap parts that crowd each other. */
export declare function settle(recipe: Partial<Recipe>): Recipe;
/** A scene module for one creature: export its meta and build, or hand it to mountStage or createStage. */
export declare function creature(recipe?: Partial<Recipe>): SceneModule;
export declare const meta: SceneMeta;
export declare const build: SceneModule['build'];
