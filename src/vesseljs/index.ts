/**
 * Vessel.js Integration - TypeScript-friendly exports
 * Re-exporting main classes and utilities from vessel.js
 */

// Main Ship class
export { Ship } from './ship/Ship.js';

// Wave & Motion
export { WaveCreator } from './ship/WaveCreator.js';
export { WaveMotion } from './ship/WaveMotion.js';

// State Management
export { ShipState } from './ship/ShipState.js';
export { StateModule } from './ship/StateModule.js';

// Physics Calculations
export { HullResistance } from './ship/HullResistance.js';
export { PropellerInteraction } from './ship/PropellerInteraction.js';
export { FuelConsumption } from './ship/FuelConsumption.js';
export { Positioning } from './ship/Positioning.js';
export { Manoeuver } from './ship/Manoeuver.js';

// Structural Components
export { BaseObject } from './ship/BaseObject.js';
export { DerivedObject } from './ship/DerivedObject.js';
export { Structure } from './ship/Structure.js';
export { Hull } from './ship/Hull.js';

// File I/O
export { loadShip } from './fileIO/loadShip.js';
export { downloadShip } from './fileIO/dowloadShip.js';
export { browseShip } from './fileIO/browseShip.js';

// Math Utilities
export { Vectors } from './math/Vectors.js';
export { linearFromArrays, bilinear, bisectionSearch, bilinearCoeffs, lerp } from './math/interpolation.js';
export { trapezoidCalculation, combineAreas, sectionCalculation, elementArea } from './math/areaCalculations.js';
export { steiner } from './math/areaCalculations.js';

import {
  linearFromArrays,
  bilinear,
  bisectionSearch
} from './math/interpolation.js';
import { Ship } from './ship/Ship.js';
import { WaveCreator } from './ship/WaveCreator.js';
import { WaveMotion } from './ship/WaveMotion.js';
import { ShipState } from './ship/ShipState.js';
import { StateModule } from './ship/StateModule.js';
import { HullResistance } from './ship/HullResistance.js';
import { PropellerInteraction } from './ship/PropellerInteraction.js';
import { FuelConsumption } from './ship/FuelConsumption.js';
import { Positioning } from './ship/Positioning.js';
import { Manoeuver } from './ship/Manoeuver.js';
import { BaseObject } from './ship/BaseObject.js';
import { DerivedObject } from './ship/DerivedObject.js';
import { Structure } from './ship/Structure.js';
import { Hull } from './ship/Hull.js';
import { loadShip } from './fileIO/loadShip.js';
import { downloadShip } from './fileIO/dowloadShip.js';
import { browseShip } from './fileIO/browseShip.js';
import { REVISION } from './constants.js';

/**
 * Math utility functions namespace
 */
export const f = {
  linearFromArrays,
  bilinear,
  bisectionSearch
};

/**
 * Revision constant
 */
export { REVISION } from './constants.js';

/**
 * Default export for convenience
 */
export default {
  Ship,
  WaveCreator,
  WaveMotion,
  ShipState,
  StateModule,
  HullResistance,
  PropellerInteraction,
  FuelConsumption,
  Positioning,
  Manoeuver,
  BaseObject,
  DerivedObject,
  Structure,
  Hull,
  loadShip,
  downloadShip,
  browseShip,
  f,
  REVISION
};