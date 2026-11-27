import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface ArcGaugeProps {
  value: number;
  max: number;
  label?: string;
  sublabel?: string;
  size?: number;
}

export const ArcGauge: React.FC<ArcGaugeProps> = ({
  value,
  max,
  label = 'Sent Today',
  sublabel = 'daily safe limit',
  size = 200,
}) => {
  const circleRef = useRef<SVGCircleElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);

  const percentage = Math.min(100, Math.max(0, max > 0 ? (value / max) * 100 : 0));

  const strokeWidth = 14;
  const center = size / 2;
  const radius = center - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 240 / 360;
  const arcLength = circumference * arcFraction;
  const targetOffset = arcLength * (1 - percentage / 100);

  useEffect(() => {
    if (circleRef.current) {
      gsap.fromTo(
        circleRef.current,
        { strokeDashoffset: arcLength },
        {
          strokeDashoffset: targetOffset,
          duration: 1.15,
          ease: 'power3.out',
        }
      );
    }

    if (numberRef.current) {
      const counter = { val: 0 };
      gsap.to(counter, {
        val: value,
        duration: 1.15,
        ease: 'power3.out',
        onUpdate: () => {
          if (numberRef.current) {
            numberRef.current.textContent = Math.round(counter.val).toString();
          }
        },
      });
    }
  }, [value, targetOffset, arcLength]);

  return (
    <div
      className="relative flex flex-col items-center justify-center select-none"
      style={{ width: size, height: size * 0.85 }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible transform -rotate-[210deg]"
        style={{ marginTop: size * 0.05 }}
      >
        <defs>
          <linearGradient id="pitchpilot-gauge-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="55%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
          <filter id="pitchpilot-gauge-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#8B5CF6" floodOpacity="0.45" />
          </filter>
        </defs>

        {/* Background Track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.07)"
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeLinecap="round"
        />

        {/* Progress Arc */}
        <circle
          ref={circleRef}
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="url(#pitchpilot-gauge-gradient)"
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={arcLength}
          strokeLinecap="round"
          filter="url(#pitchpilot-gauge-glow)"
        />
      </svg>

      {/* Center Label Content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-5">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
          {label}
        </span>
        <div className="flex items-baseline gap-1 mt-0.5">
          <span
            ref={numberRef}
            className="text-4xl font-extrabold font-mono text-zinc-100 tracking-tight"
          >
            0
          </span>
          <span className="text-sm font-semibold font-mono text-zinc-500">
            /{max}
          </span>
        </div>
        <span className="text-[11px] font-medium text-zinc-400 mt-1">
          {sublabel}
        </span>
      </div>
    </div>
  );
};
