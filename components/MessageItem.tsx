import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { ShieldAlert, StopCircle, Volume2, Play, FileText, User, Aperture } from 'lucide-react';
import { Message, MediaData, Translation, Slide } from '../types';
import CodeBlock from './CodeBlock';
import PresentationViewer from './PresentationViewer';

interface MessageItemProps {
    msg: Message;
    onMediaClick: (data: MediaData) => void;
    onSpeak: (id: string, text: string) => void;
    isSpeaking: boolean;
    labels: Translation;
    userGender?: 'neutral' | 'male' | 'female'; // New prop
}

// --- Sticker/Badge Components ---

// Jarviz Sticker: Spinning holographic core
const JarvizSticker = () => (
    <div className="relative w-5 h-5 ml-1.5 flex items-center justify-center">
        <div className="absolute inset-0 bg-cyan-500/20 rounded-full animate-pulse"></div>
        <Aperture size={16} className="text-cyan-400 animate-[spin_4s_linear_infinite]" />
        <div className="absolute w-1 h-1 bg-white rounded-full shadow-[0_0_5px_white]"></div>
    </div>
);

// User Sticker: Changes based on gender
const UserSticker = ({ gender }: { gender: 'neutral' | 'male' | 'female' }) => {
    let colorClass = "text-slate-400";
    let bgClass = "bg-slate-800/50";
    let borderClass = "border-slate-600/30";
    
    if (gender === 'male') {
        colorClass = "text-blue-400";
        bgClass = "bg-blue-950/40";
        borderClass = "border-blue-500/30";
    } else if (gender === 'female') {
        colorClass = "text-pink-400";
        bgClass = "bg-pink-950/40";
        borderClass = "border-pink-500/30";
    }

    return (
        <div className={`relative w-5 h-5 mr-1.5 flex items-center justify-center rounded-md border ${borderClass} ${bgClass} shadow-[0_0_5px_rgba(0,0,0,0.5)]`}>
            <User size={12} className={colorClass} />
            {/* Holographic gloss */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent rounded-md pointer-events-none"></div>
        </div>
    );
};

const MessageItem = React.memo(({ msg, onMediaClick, onSpeak, isSpeaking, labels, userGender = 'neutral' }: MessageItemProps) => {
    const isSystemAlert = msg.text.includes("[SYSTEM ALERT]");

    // Extract slides if present in specific JSON block
    const extractSlides = (text: string): Slide[] | null => {
        try {
            const jsonMatch = text.match(/```json\s*(\[\s*\{[\s\S]*?\}\s*\])\s*```/);
            if (jsonMatch && jsonMatch[1]) {
                const parsed = JSON.parse(jsonMatch[1]);
                if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].title && parsed[0].content) {
                    return parsed;
                }
            }
        } catch (e) {
            return null;
        }
        return null;
    };

    const slides = msg.role === 'model' ? extractSlides(msg.text) : null;
    // Clean text by removing the JSON block for display
    const cleanText = slides ? msg.text.replace(/```json[\s\S]*?```/, '').trim() : msg.text;

    const alertStyle = isSystemAlert 
        ? "bg-red-950/80 border-2 border-red-500 text-red-100 shadow-[0_0_30px_rgba(220,38,38,0.5)]" 
        : msg.role === 'user' 
            ? 'bg-cyan-950/40 backdrop-blur-md border border-cyan-500/30 text-cyan-50 rounded-tr-sm mr-2' 
            : 'bg-black/60 backdrop-blur-md border border-slate-700/50 text-slate-100 rounded-tl-sm ml-2';

    return (
        <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-fadeIn w-full`}>
            <div className={`relative max-w-[95%] md:max-w-[85%] p-4 rounded-xl shadow-lg group ${alertStyle}`}>
                {isSystemAlert && (
                    <div className="absolute -top-3 -left-3 bg-red-600 rounded-full p-1 border-2 border-black">
                        <ShieldAlert size={20} className="text-white" />
                    </div>
                )}
                
                {/* Header with Stickers */}
                <div className="flex items-center mb-1 border-b border-white/10 pb-1 select-none">
                    {msg.role === 'user' ? (
                        <div className="flex items-center ml-auto">
                            <span className="text-[10px] uppercase tracking-widest font-bold opacity-70 text-cyan-300">
                                {labels.user}
                            </span>
                            <UserSticker gender={userGender} />
                        </div>
                    ) : (
                        <div className="flex items-center">
                            <JarvizSticker />
                            <span className={`text-[10px] uppercase tracking-widest font-bold opacity-70 ml-1.5 ${isSystemAlert ? 'text-red-300' : 'text-cyan-400'}`}>
                                {isSystemAlert ? labels.security : labels.jarviz}
                            </span>
                        </div>
                    )}
                </div>
                
                {cleanText && (
                    <div className={`text-sm md:text-base leading-relaxed font-rajdhani tracking-wide ${msg.role === 'model' ? 'pb-2' : ''} overflow-x-auto select-text cursor-text shadow-black drop-shadow-sm`}>
                        <ReactMarkdown
                            remarkPlugins={[remarkMath]}
                            rehypePlugins={[rehypeKatex]}
                            components={{
                                code({node, className, children, ...props}) {
                                    const match = /language-(\w+)/.exec(className || '')
                                    return match ? (
                                        <CodeBlock language={match[1]} labels={labels}>
                                            {String(children).replace(/\n$/, '')}
                                        </CodeBlock>
                                    ) : (
                                        <code className="bg-cyan-950/50 text-cyan-200 px-1.5 py-0.5 rounded text-xs font-mono border border-cyan-500/20" {...props}>
                                            {children}
                                        </code>
                                    )
                                },
                                p: ({children}) => <p className="mb-2 last:mb-0">{children}</p>,
                                ul: ({children}) => <ul className="list-disc pl-5 mb-2 space-y-1">{children}</ul>,
                                ol: ({children}) => <ol className="list-decimal pl-5 mb-2 space-y-1">{children}</ol>,
                                li: ({children}) => <li className="pl-1">{children}</li>,
                            }}
                        >
                            {cleanText.replace("[SYSTEM ALERT]", "").trim()}
                        </ReactMarkdown>
                    </div>
                )}

                {msg.media && msg.media.length > 0 && (
                    <div className={`mt-3 grid gap-2 ${msg.media.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                        {msg.media.map((item, idx) => (
                            <div key={idx} onClick={() => onMediaClick(item)} className="relative group/media cursor-pointer overflow-hidden rounded border border-cyan-500/30">
                                {item.type === 'image' ? (
                                    <img src={item.data} alt="Attachment" className="w-full h-32 md:h-48 object-cover transition-transform duration-500 group-hover/media:scale-110" />
                                ) : item.type === 'video' ? (
                                    <div className="w-full h-32 md:h-48 bg-black flex items-center justify-center relative">
                                        <video src={item.data} className="w-full h-full object-cover opacity-60" />
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <div className="bg-black/50 p-2 rounded-full border border-white/20">
                                                <Play size={20} className="text-white ml-0.5" fill="white" />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="w-full h-24 md:h-32 bg-cyan-900/40 flex flex-col items-center justify-center relative p-4 hover:bg-cyan-900/60 transition-colors">
                                        <FileText size={40} className="text-cyan-400 mb-2" />
                                        <span className="text-xs text-cyan-200 font-mono text-center w-full truncate px-2">{item.fileName || 'Hujjat'}</span>
                                        <span className="text-[10px] text-cyan-500/70">{item.mimeType === 'application/pdf' ? 'PDF Document' : 'Text/Doc File'}</span>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {msg.role === 'model' && (
                    <div className="absolute bottom-2 right-2 flex gap-2 select-none">
                        <button 
                            onClick={() => onSpeak(msg.id, cleanText.replace("[SYSTEM ALERT]", ""))}
                            className={`p-1.5 rounded-full transition-all duration-300 ${
                                isSpeaking 
                                ? 'bg-green-500/20 text-green-400 opacity-100 scale-110 shadow-[0_0_10px_rgba(74,222,128,0.4)]' 
                                : 'bg-cyan-900/10 hover:bg-cyan-500/20 text-cyan-500/40 hover:text-cyan-400 opacity-60 hover:opacity-100'
                            }`}
                            title="Ovozli o'qish"
                        >
                            {isSpeaking ? <StopCircle size={16} /> : <Volume2 size={16} />}
                        </button>
                    </div>
                )}
            </div>
            
            {/* Render Presentation Slides AFTER the chat bubble if they exist */}
            {slides && (
                 <div className="w-full animate-slideUpFade">
                     <PresentationViewer slides={slides} />
                 </div>
            )}
        </div>
    );
});
MessageItem.displayName = 'MessageItem';
export default MessageItem;