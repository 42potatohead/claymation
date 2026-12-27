// Types for assets/lib/claydoodle.js: a drawn line becomes clay.
import type * as THREE from 'three';

export type Point = [number, number];
export interface FingerMark { r: number; depth: number; path: { p: [number, number, number]; n: [number, number, number] }[] }
export interface PieceOfDoodle { kind: string; mesh: THREE.Mesh; /** How far it has swollen, 0 to 1. */ pop?: number; [key: string]: unknown }
export interface DoodlePose {
  /** Height against its own: 0.7 is squashed, 1.2 stretched. The clay keeps its volume. */
  squash: number; bend: number; twist: number; lean: number; turn: number; x: number; y: number;
  /** How far arms, tails and ears swing. */
  sway: number;
  /** 0 is a flat line on the paper, 1 is full clay. */
  swell: number; eyes: number;
  /** Legs apart (-1 to 1), and which of them is in the air. */
  step: number; lift: number;
  /** The height of a hump that travels along something long, and where it is. */
  ripple: number; phase: number;
  look: [number, number]; shut: number; mouth: 'smile' | 'laugh' | 'flat' | 'frown' | 'oh';
}
export interface Doodle {
  group: THREE.Group; hull: THREE.Group; pieces: PieceOfDoodle[]; eyes: { group: THREE.Group; r: number }[]; marks: FingerMark[];
  /** Where its own space starts on the paper, and its size. */
  origin: Point | null; foot: number; height: number; width: number; left: number; right: number;
  legs: unknown[]; arms: number;
  /** Stick another drawn line on. local: the points are in the creature's own space. */
  add(stroke: { points: Point[]; color?: number; local?: boolean }): PieceOfDoodle;
  /** Pull a limb out of the body along a path. done melts it in. */
  pull(path: Point[], done?: boolean): void;
  mark(m: FingerMark): FingerMark;
  /** Call after changing a mark that is already on it. */
  remark(): void;
  /** Take back the last thing done. False when only the body is left. */
  undo(): boolean;
  pose(p?: Partial<DoodlePose>): void;
  current(): DoodlePose;
  dispose(): void;
  [key: string]: unknown;
}
export declare const REST: DoodlePose;
/** Whether a line ends near enough to where it began to be a filled shape. */
export declare function isClosed(points: Point[]): boolean;
/** Even, smoothed points along a hand-drawn line, with its corners kept. */
export declare function tidy(points: Point[], step?: number): Point[];
export declare function doodle(strokes?: { points: Point[]; color?: number }[], options?: { seed?: number; line?: number; eyes?: boolean }): Doodle;
