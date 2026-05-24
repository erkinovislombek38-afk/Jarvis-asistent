import React, { useState, useRef } from 'react';
import { X, ZoomOut, ZoomIn, SkipBack, Play, SkipForward } from 'lucide-react';
import { MediaData, Translation } from '../types';

interface AdvancedMediaViewerProps {
    media: MediaData;
    onClose: () => void;
    labels: Translation;
}

const AdvancedMediaViewer: React.FC<AdvancedMediaViewerProps> = ({ media, onClose, labels }) => {
    const [scale, setScale] = useState(1);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [startPos, setStartPos] = useState({ x: 0, y: 0 });
    const videoRef = useRef<HTMLVideoElement>(null);
    const [playbackRate, setPlaybackRate] = useState(1);

    const handleZoomIn = () => setScale(prev => Math.min(prev + 0.5, 5));
    const handleZoomOut = () => {
        setScale(prev => {
            const newScale = Math.max(prev - 0.5, 1);
            if (newScale === 1) setPosition({ x: 0, y: 0 }); 
            return newScale;
        });
    };
    
    const handleMouseDown = (e: React.MouseEvent) => {
        if (scale > 1) {
            setIsDragging(true);
            setStartPos({ x: e.clientX - position.x, y: e.clientY - position.y });
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (isDragging && scale > 1) {
            setPosition({ x: e.clientX - startPos.x, y: e.clientY - startPos.y });
        }
    };

    const handleMouseUp = () => setIsDragging(false);

    const changeSpeed = () => {
        if (!videoRef.current) return;
        const rates = [0.5, 1.0, 1.5, 2.0];
        const nextIdx = (rates.indexOf(playbackRate) + 1) % rates.length;
        const newRate = rates[nextIdx];
        videoRef.current.playbackRate = newRate;
        setPlaybackRate(newRate);
    };

    const skipVideo = (seconds: number) => {
        if (videoRef.current) videoRef.current.currentTime += seconds;
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-4 backdrop-blur-xl animate-fadeIn">
            <div className="absolute top-4 right-4 z-50">
                 <button onClick={onClose} className="p-2 bg-red-900/50 text-red-200 rounded-full hover:bg-red-800 transition-colors border border-red-500/30"><X size={24}/></button>
            </div>

            <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                {media.type === 'image' ? (
                    <div 
                        className="relative transition-transform duration-100 ease-out cursor-move"
                        style={{ transform: `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)` }}
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseUp}
                    >
                        <img src={media.data} alt="Full view" className="max-w-full max-h-[85vh] object-contain rounded select-none draggable-none" draggable={false} />
                    </div>
                ) : (
                    <div className="w-full max-w-4xl">
                        <video ref={videoRef} src={media.data} controls className="w-full max-h-[70vh] rounded border border-cyan-500/30 bg-black" />
                    </div>
                )}
            </div>

            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-slate-900/90 border border-cyan-500/30 px-6 py-3 rounded-2xl flex items-center gap-6 shadow-[0_0_30px_rgba(0,0,0,0.5)] z-50">
                {media.type === 'image' ? (
                    <>
                        <button onClick={handleZoomOut} className="text-cyan-400 hover:text-white transition-colors"><ZoomOut size={24} /></button>
                        <span className="font-mono text-cyan-200 w-12 text-center">{Math.round(scale * 100)}%</span>
                        <button onClick={handleZoomIn} className="text-cyan-400 hover:text-white transition-colors"><ZoomIn size={24} /></button>
                        <button onClick={() => { setScale(1); setPosition({x:0, y:0}); }} className="ml-4 text-xs font-orbitron text-cyan-500 hover:text-white border border-cyan-500/30 px-3 py-1 rounded">{labels.reset}</button>
                    </>
                ) : (
                    <>
                        <button onClick={() => skipVideo(-10)} className="text-cyan-400 hover:text-white"><SkipBack size={24} /></button>
                        <button onClick={() => {
                            if(videoRef.current?.paused) videoRef.current.play();
                            else videoRef.current?.pause();
                        }} className="text-cyan-400 hover:text-white"><Play size={24} /></button>
                        <button onClick={() => skipVideo(10)} className="text-cyan-400 hover:text-white"><SkipForward size={24} /></button>
                        <div className="w-[1px] h-6 bg-cyan-800 mx-2"></div>
                        <button onClick={changeSpeed} className="flex items-center gap-1 text-cyan-400 hover:text-white font-mono font-bold w-16 justify-center">
                            {playbackRate}x
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

export default AdvancedMediaViewer;