/**
 * NeerVahak - Animated Background Component
 * Inspired by Framer Motion + shadcn-ui + react-bits patterns
 */

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface AnimatedBackgroundProps {
  className?: string;
  children?: ReactNode;
  variant?: 'waves' | 'particles' | 'mesh' | 'gradient';
}

export function AnimatedBackground({
  className = '',
  children,
  variant = 'waves'
}: AnimatedBackgroundProps): ReactNode {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {variant === 'waves' && <WaveBackground />}
      {variant === 'particles' && <ParticleBackground />}
      {variant === 'mesh' && <MeshBackground />}
      {variant === 'gradient' && <GradientBackground />}

      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
}

function WaveBackground(): ReactNode {
  return (
    <div className="absolute inset-0 -z-10 opacity-50">
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 600" preserveAspectRatio="none">
        <defs>
          <linearGradient id="waveGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#1c2b3d" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        <motion.path
          className="wave-layer"
          d="M0,300 C300,200 600,400 900,300 C1200,200 1200,300 1200,300 V600 H0 V300 Z"
          fill="url(#waveGradient)"
          animate={{
            d: [
              "M0,300 C300,200 600,400 900,300 C1200,200 1200,300 1200,300 V600 H0 V300 Z",
              "M0,300 C300,350 600,250 900,350 C1200,250 1200,300 1200,300 V600 H0 V300 Z",
              "M0,300 C300,200 600,400 900,300 C1200,200 1200,300 1200,300 V600 H0 V300 Z",
            ],
          }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
      </svg>
    </div>
  );
}

function ParticleBackground(): ReactNode {
  const particles = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 3 + 1,
    speedX: (Math.random() - 0.5) * 0.5,
    speedY: (Math.random() - 0.5) * 0.5,
  }));

  return (
    <div className="absolute inset-0 -z-10">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-sky-400/30"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
          }}
          animate={{
            x: [0, p.speedX * 100, 0],
            y: [0, p.speedY * 100, 0],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "linear",
            delay: Math.random() * 5,
          }}
        />
      ))}
    </div>
  );
}

function MeshBackground(): ReactNode {
  const points = Array.from({ length: 100 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    delay: Math.random() * 5,
  }));

  return (
    <div className="absolute inset-0 -z-10">
      <svg className="absolute inset-0 w-full h-full">
        <defs>
          <linearGradient id="meshGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.1" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
          </linearGradient>
        </defs>
        {points.map((p) => (
          <motion.circle
            key={p.id}
            cx={`${p.x}%`}
            cy={`${p.y}%`}
            r="2"
            fill="url(#meshGradient)"
            animate={{
              r: [2, 8, 2],
              opacity: [0.1, 0.5, 0.1],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut",
              delay: p.delay,
            }}
          />
        ))}
      </svg>
    </div>
  );
}

function GradientBackground(): ReactNode {
  return (
    <div className="absolute inset-0 -z-10 animate-gradient-x">
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(90deg, #0ea5e9 0%, #38bdf8 50%, #0ea5e9 100%)',
          backgroundSize: '300% 300%',
          opacity: 0.05,
        }}
      />
    </div>
  );
}