import React from 'react';

const CornerSchematic = () => (
    <svg width="100%" height="100%" viewBox="0 0 300 300" className="overflow-visible">
        <defs>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <linearGradient id="laser-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="transparent" />
                <stop offset="50%" stopColor="#22d3ee" /> {/* Cyan-400 */}
                <stop offset="100%" stopColor="transparent" />
            </linearGradient>
        </defs>

        {/* Outer Heavy Structure Line */}
        <path d="M 2 300 L 2 50 L 50 2 L 300 2" 
              fill="none" 
              stroke="rgba(8, 145, 178, 0.2)" 
              strokeWidth="3" 
              vectorEffect="non-scaling-stroke"
        />
        
        {/* Animated Outer Laser Glow (Optimized: Replaces drop-shadow) */}
        <path d="M 2 300 L 2 50 L 50 2 L 300 2" 
              fill="none" 
              stroke="#22d3ee" 
              strokeWidth="6" 
              className="animate-circuit"
              strokeLinecap="round"
              strokeOpacity="0.3"
        />
        {/* Animated Outer Laser */}
        <path d="M 2 300 L 2 50 L 50 2 L 300 2" 
              fill="none" 
              stroke="#22d3ee" 
              strokeWidth="2" 
              className="animate-circuit"
              strokeLinecap="round"
        />

        {/* Inner Detail Line */}
        <path d="M 25 300 L 25 65 L 65 25 L 250 25" 
              fill="none" 
              stroke="rgba(6, 182, 212, 0.1)" 
              strokeWidth="1" 
        />
        
        {/* Animated Inner Laser (Slower) */}
        <path d="M 25 300 L 25 65 L 65 25 L 250 25" 
              fill="none" 
              stroke="#0891b2" 
              strokeWidth="1.5" 
              className="animate-circuit-slow"
              strokeOpacity="0.6"
        />

        {/* Decorative Nodes/Joints */}
        <circle cx="50" cy="2" r="3" fill="#0891b2" className="animate-pulse" />
        <circle cx="2" cy="50" r="3" fill="#0891b2" className="animate-pulse" />
        <rect x="60" y="20" width="10" height="2" fill="rgba(34,211,238,0.3)" />
        <rect x="20" y="60" width="2" height="10" fill="rgba(34,211,238,0.3)" />

        {/* Tech Decor Text lines */}
        <path d="M 70 35 L 90 35 M 95 35 L 105 35" stroke="rgba(34,211,238,0.2)" strokeWidth="2" />
    </svg>
);

const Background: React.FC = React.memo(() => {
    return (
        // Optimization: translate-z-0 promotes this to a GPU layer
        <div className="fixed inset-0 z-[-1] overflow-hidden bg-[#050505] transform-gpu translate-z-0">
            {/* Radial Gradient Glow from Center (Optimized: No blur filter) */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full opacity-20 pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(8,145,178,1) 0%, rgba(8,145,178,0) 70%)' }}></div>
            
            {/* Grid Lines (Existing) */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_100%)]"></div>
            
            {/* Scanline Effect (Existing) */}
            <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.2)_50%)] bg-[size:100%_4px] opacity-20"></div>

            {/* --- NEW CORNER HUD ELEMENTS --- */}
            {/* Use scale transforms to reuse the same SVG geometry for all 4 corners, creating perfect symmetry */}
            
            {/* Top Left */}
            <div className="absolute top-0 left-0 w-64 h-64 md:w-80 md:h-80 pointer-events-none opacity-80 p-4">
                <CornerSchematic />
            </div>

            {/* Top Right (Mirrored Horizontally) */}
            <div className="absolute top-0 right-0 w-64 h-64 md:w-80 md:h-80 pointer-events-none opacity-80 p-4 scale-x-[-1]">
                <CornerSchematic />
            </div>

            {/* Bottom Left (Mirrored Vertically) */}
            <div className="absolute bottom-0 left-0 w-64 h-64 md:w-80 md:h-80 pointer-events-none opacity-80 p-4 scale-y-[-1]">
                <CornerSchematic />
            </div>

            {/* Bottom Right (Mirrored Horizontally & Vertically) */}
            <div className="absolute bottom-0 right-0 w-64 h-64 md:w-80 md:h-80 pointer-events-none opacity-80 p-4 scale-x-[-1] scale-y-[-1]">
                <CornerSchematic />
            </div>
        </div>
    );
});

export default Background;