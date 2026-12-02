/**
 * NeerVahak - GlassCard Compatibility Wrapper
 * Delegates directly to WaterCard so all legacy GlassCard usages receive liquid glass UI.
 */

import type { ReactNode } from 'react';
import { WaterCard, type WaterCardProps } from './WaterCard';

export function GlassCard(props: WaterCardProps): ReactNode {
  return <WaterCard {...props} />;
}
