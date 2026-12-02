// TypeScript definitions for Vessel.js

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface WeightResult {
  mass: number;
  cg: Point3D;
}

export interface StabilityResult {
  w: WeightResult;
  T: number;
  GMt: number;
  GMl: number;
  KB: number;
  BMt: number;
  BMl: number;
  KG: number;
  trim: number;
  draftfp: number | null;
  draftap: number | null;
  trimd: number | null;
  heel: number;
}

export class Ship {
  constructor(specification: any);
  attributes: any;
  structure: any;
  baseObjects: Record<string, any>;
  derivedObjects: Record<string, any>;
  designState: any;

  calculateDraft(shipState?: any, epsilon?: number, rho?: number): number;
  calculateStability(shipState?: any): StabilityResult;
  getWeight(shipState?: any): WeightResult;
  getSpecification(): any;
}

export class WaveCreator {
  constructor(definition?: any);
}

export class WaveMotion {
  constructor(ship: Ship, states?: any, wave?: any);
}

export class ShipState {
  constructor(specification?: any);
}

export class StateModule {
  constructor(ship?: Ship, state?: any);
}

export class HullResistance {
  constructor(ship: Ship, state?: any);
}

export class PropellerInteraction {
  constructor(ship: Ship, state?: any);
}

export class FuelConsumption {
  constructor(ship: Ship, state?: any);
}

export class Positioning {
  constructor(ship: Ship, state?: any);
}

export class Manoeuver {
  constructor(ship: Ship, state?: any);
}

export class BaseObject {
  constructor(specification?: any);
}

export class DerivedObject {
  constructor(specification?: any, baseObjects?: any);
}

export const f: {
  linearFromArrays: (xx: number[], yy: number[], x: number) => number;
  bilinear: (x1: number, x2: number, y1: number, y2: number, z11: number, z12: number, z21: number, z22: number, x: number, y: number) => number;
  bisectionSearch: (array: number[], value: number) => { index: number | undefined; mu: number | undefined };
};

export function loadShip(path: string, callback?: (ship: Ship) => void): Promise<Ship>;
export function downloadShip(ship: Ship, filename?: string): void;
