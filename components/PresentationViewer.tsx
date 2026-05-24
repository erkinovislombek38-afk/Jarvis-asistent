import React, { useState } from 'react';
import { MonitorPlay, ChevronLeft, ChevronRight } from 'lucide-react';
import { Slide } from '../types';

interface PresentationViewerProps {
    slides: Slide[];
}

const PresentationViewer: React.FC<PresentationViewerProps> = ({ slides }) => {
    const [currentIndex, setCurrentIndex] = useState(0);

    const nextSlide = () => setCurrentIndex(prev => (prev + 1) % slides.length);
    const prevSlide = () => setCurrentIndex(prev => (prev - 1 + slides.length) % slides.length);

    return (
        <div className="mt-4 mb-2 w-full max-w-2xl mx-auto">
            {/* Holographic Container */}
            <div className="relative bg-black/40 backdrop-blur-xl border border-cyan-500/40 rounded-xl overflow-hidden shadow-[0_0_30px_rgba(6,182,212,0.15)] group">
                {/* Header / Top Bar */}
                <div className="h-8 bg-cyan-950/50 border-b border-cyan-500/20 flex items-center justify-between px-4">
                     <div className="flex items-center gap-2">
                         <MonitorPlay size={14} className="text-cyan-400" />
                         <span className="text-[10px] font-orbitron text-cyan-300 tracking-widest">JARVIZ PRESENTER</span>
                     </div>
                     <span className="text-[10px] font-mono text-cyan-500">{currentIndex + 1} / {slides.length}</span>
                </div>

                {/* Slide Content */}
                <div className="p-8 md:p-12 min-h-[300px] flex flex-col justify-center relative">
                    {/* Background Grid Pattern for Slide */}
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,255,0.02)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none"></div>
                    
                    {/* Content */}
                    <div className="relative z-10 animate-fadeIn">
                        <h3 className="text-2xl md:text-3xl font-orbitron font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-cyan-400 mb-6 drop-shadow-[0_2px_10px_rgba(6,182,212,0.5)]">
                            {slides[currentIndex].title}
                        </h3>
                        <ul className="space-y-4">
                            {slides[currentIndex].content.map((point, idx) => (
                                <li key={idx} className="flex items-start gap-3 text-cyan-100/90 font-rajdhani text-lg md:text-xl leading-relaxed">
                                    <span className="mt-1.5 w-1.5 h-1.5 bg-cyan-400 rounded-full shadow-[0_0_5px_cyan] shrink-0"></span>
                                    {point}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Visual Description (Simulated Image Placeholder) */}
                    <div className="mt-8 p-3 bg-cyan-900/20 border border-cyan-500/10 rounded-lg">
                        <p className="text-[10px] text-cyan-500 font-mono uppercase tracking-wider mb-1">Visual Concept</p>
                        <p className="text-xs text-cyan-300/70 italic">{slides[currentIndex].visual}</p>
                    </div>
                </div>

                {/* Controls */}
                <div className="absolute inset-y-0 left-0 flex items-center">
                    <button onClick={prevSlide} className="p-2 bg-black/50 hover:bg-cyan-500/20 text-cyan-500 transition-all rounded-r-lg">
                        <ChevronLeft size={24} />
                    </button>
                </div>
                <div className="absolute inset-y-0 right-0 flex items-center">
                    <button onClick={nextSlide} className="p-2 bg-black/50 hover:bg-cyan-500/20 text-cyan-500 transition-all rounded-l-lg">
                        <ChevronRight size={24} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PresentationViewer;