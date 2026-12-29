/**
 * NeerVahak - Component Barrel Exports
 * Centralized exports for all UI components
 */

export { AppShell, ENGINEER_MODE_KEY } from './layout/AppShell';
export type { AppShellProps, AppRoute } from './layout/AppShell';
export { SurfaceCard } from './ui/SurfaceCard';
export { ActionButton } from './ui/ActionButton';
export { StabilityGauge, VerdictIcon, getVerdictSymbol } from './ui/StabilityGauge';
export { DottedWaveBackground } from './ui/DottedWaveBackground';
export { BoatLoadingSkeleton, BoatSilhouetteSVG } from './ui/BoatLoadingSkeleton';
export { ResilientBoatImage } from './ui/ResilientBoatImage';
export { InstallPWAPrompt } from './ui/InstallPWAPrompt';
export { VoiceActionBar } from './ui/VoiceActionBar';
export type { VoiceActionBarProps, VoiceCommand } from './ui/VoiceActionBar';
export type { BoatLoadingSkeletonProps } from './ui/BoatLoadingSkeleton';
export type { ResilientBoatImageProps } from './ui/ResilientBoatImage';
export type { InstallPWAPromptProps } from './ui/InstallPWAPrompt';
export type { SurfaceCardProps } from './ui/SurfaceCard';
export type { ActionButtonProps } from './ui/ActionButton';
export type { StabilityGaugeProps } from './ui/StabilityGauge';
export type { DottedWaveBackgroundProps } from './ui/DottedWaveBackground';
export { WaterButton } from './WaterButton';
export { WaterCard } from './WaterCard';
export { WaveDivider, LiquidWave } from './WaveDivider';
export { GooeyGauge } from './GooeyGauge';
export { LiquidWaterBackground, SimpleWaveBackground } from './LiquidWaterBackground';
export {
  LiquidWaterLayout,
  HeroSection,
  PageContent,
  FooterLayout,
  WaveAccent,
} from './LiquidWaterLayout';
// Note: Heavy Three.js viewers (AnimatedBoat3D, OceanView) are intentionally excluded
// from this barrel so initial page loads never eagerly pull Three.js into the main bundle.
// Import them via React.lazy(() => import('../components/AnimatedBoat3D')) or './water'.
export { BoatBalanceVisual } from './BoatBalanceVisual';
export { LiveBoatSensorVisual } from './LiveBoatSensorVisual';
export type { LiveBoatSensorVisualProps } from './LiveBoatSensorVisual';
export {
  MarineCompass,
  HARBOR_BEARING_KEY,
  normalizeDeg,
  smoothHeadingCircular,
  computeRelativeAngle,
  isBeamSeaAngle,
} from './MarineCompass';
export type { MarineCompassProps } from './MarineCompass';
export { VesselDeckSection } from './VesselDeckSection';
export { MotionWave } from './MotionWave';
export { GlassCard } from './GlassCard';
export { StabilityNoticeCard } from './StabilityNoticeCard';
export { MorphButton } from './MorphButton';
export { ShowMathAccordion } from './ShowMathAccordion';
export { NeerVahakFlow } from './NeerVahakFlow';
export { HullPaintMarkCard } from './HullPaintMarkCard';
export { BoatSelector } from './BoatSelector';
export { LoadInput } from './LoadInput';
export { LanguageSelector } from './LanguageSelector';
export { PermissionsSetupCard } from './PermissionsSetupCard';
export type { PermissionsSetupCardProps } from './PermissionsSetupCard';
export { WeatherWidget } from './WeatherWidget';
export type { WeatherWidgetProps } from './WeatherWidget';
export { NeerAssistant } from './NeerAssistant';
export type { NeerAssistantProps } from './NeerAssistant';
export {
  VoiceOnboardingGuide,
  HIDE_VOICE_GUIDE_KEY,
  shouldAutoOpenVoiceGuide,
} from './VoiceOnboardingGuide';
export type { VoiceOnboardingGuideProps } from './VoiceOnboardingGuide';
export type { WaterButtonProps } from './WaterButton';
export type { WaterCardProps } from './WaterCard';
export type { WaveDividerProps } from './WaveDivider';
export type { GooeyGaugeProps } from './GooeyGauge';
export type { LiquidWaterBackgroundProps } from './LiquidWaterBackground';
export type { LiquidWaterLayoutProps } from './LiquidWaterLayout';
export type { AnimatedBoat3DProps } from './AnimatedBoat3D';
