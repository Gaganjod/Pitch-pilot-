import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

export const AmbientBackground: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to('.ambient-orb-1', {
        x: 65,
        y: 40,
        scale: 1.08,
        duration: 18,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      gsap.to('.ambient-orb-2', {
        x: -55,
        y: -35,
        scale: 0.94,
        duration: 22,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      gsap.to('.ambient-orb-3', {
        x: 40,
        y: -50,
        scale: 1.06,
        duration: 25,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden bg-[#07070B] pointer-events-none select-none"
    >
      {/* Subtle Architectural Grid */}
      <div
        className="absolute inset-0 bg-obsidian-grid opacity-60"
        style={{
          maskImage: 'radial-gradient(ellipse 85% 70% at 50% 25%, black 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 85% 70% at 50% 25%, black 35%, transparent 100%)',
        }}
      />

      {/* Top-Left Electric Violet Nebula */}
      <div
        className="ambient-orb-1 absolute -top-[18%] -left-[12%] w-[58vw] h-[58vw] max-w-[760px] max-h-[760px] rounded-full blur-[130px]"
        style={{
          background: 'radial-gradient(circle, rgba(124, 58, 237, 0.16) 0%, rgba(109, 40, 217, 0.05) 55%, transparent 75%)',
        }}
      />

      {/* Mid-Right Deep Indigo / Cobalt Glow */}
      <div
        className="ambient-orb-2 absolute top-[18%] -right-[14%] w-[52vw] h-[52vw] max-w-[680px] max-h-[680px] rounded-full blur-[140px]"
        style={{
          background: 'radial-gradient(circle, rgba(79, 70, 229, 0.14) 0%, rgba(56, 189, 248, 0.04) 55%, transparent 75%)',
        }}
      />

      {/* Bottom-Center Subtle Violet / Emerald Whisper */}
      <div
        className="ambient-orb-3 absolute -bottom-[22%] left-[25%] w-[50vw] h-[46vw] max-w-[700px] max-h-[600px] rounded-full blur-[140px]"
        style={{
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.11) 0%, rgba(16, 185, 129, 0.04) 55%, transparent 75%)',
        }}
      />

      {/* Soft top edge vignette */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#07070B]/80" />
    </div>
  );
};
