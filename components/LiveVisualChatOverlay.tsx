import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Mic, StopCircle, Battery, Wifi, MapPin } from 'lucide-react';
import NanoCore from './NanoCore';
import { ConnectionStatus, Message, Translation, SpeechRecognition, SpeechRecognitionEvent } from '../types';
import { jarvizServer } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';
import CodeBlock from './CodeBlock';

interface LiveVisualChatOverlayProps {
    onClose: () => void;
    isMasterMode: boolean;
    labels: Translation;
    languageCode: string;
    currentMainStatus?: ConnectionStatus;
}

const LiveVisualChatOverlay: React.FC<LiveVisualChatOverlayProps> = ({ onClose, isMasterMode, labels, languageCode, currentMainStatus }) => {
    // --- STATE ---
    const [liveChatStatus, setLiveChatStatus] = useState<ConnectionStatus>(ConnectionStatus.CONNECTED);
    const [isLiveListening, setIsLiveListening] = useState(false);
    const [currentLiveTranscript, setCurrentLiveTranscript] = useState('');
    const [liveChatHistory, setLiveChatHistory] = useState<Message[]>([]);
    const [isAiLiveSpeaking, setIsAiLiveSpeaking] = useState(false);
    const [liveChatError, setLiveChatError] = useState<string | null>(null);
    const [isSending, setIsSending] = useState(false);

    // HUD States
    const [time, setTime] = useState(new Date());
    const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
    const [coordinates, setCoordinates] = useState({ lat: 41.2995, lng: 69.2401 }); // Default Tashkent

    // Refs
    const recognitionRef = useRef<SpeechRecognition | null>(null);
    const aiResponseAccumulatorRef = useRef('');
    const liveChatSessionRef = useRef(jarvizServer.startNewLiveChatSession());
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const aiSpeechStartTimeRef = useRef<number>(0);
    
    // MUHIM: Foydalanuvchi mikrofonni yoqib qo'yganini bildiruvchi flag.
    const shouldKeepListeningRef = useRef(false);

    // --- HUD LOGIC ---
    useEffect(() => {
        const timer = setInterval(() => setTime(new Date()), 1000);
        if ('getBattery' in navigator) {
            // @ts-ignore
            navigator.getBattery().then(battery => {
                setBatteryLevel(Math.floor(battery.level * 100));
                battery.addEventListener('levelchange', () => setBatteryLevel(Math.floor(battery.level * 100)));
            });
        } else {
            setBatteryLevel(85);
        }
        const coordTimer = setInterval(() => {
            setCoordinates(prev => ({ lat: prev.lat + (Math.random() - 0.5) * 0.001, lng: prev.lng + (Math.random() - 0.5) * 0.001 }));
        }, 2000);
        return () => { clearInterval(timer); clearInterval(coordTimer); };
    }, []);

    const scrollToBottom = useCallback(() => {
        requestAnimationFrame(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); });
    }, []);

    useEffect(() => { scrollToBottom(); }, [liveChatHistory, scrollToBottom]);

    // --- COMMAND PROCESSOR ---
    const processVoiceCommand = (text: string): boolean => {
        const lowerText = text.toLowerCase();
        if (lowerText.includes('to\'xtat') || lowerText.includes('chiqish')) { onClose(); return true; }
        if (lowerText.includes('tozalash')) { setLiveChatHistory([]); return true; }
        return false;
    };

    // --- Audio Logic ---
    const speakLive = useCallback((text: string) => {
        if (!text || text.trim().length === 0) return;
        jarvizServer.stopAudio();
        
        setIsAiLiveSpeaking(true);
        setLiveChatStatus(ConnectionStatus.SPEAKING);
        aiSpeechStartTimeRef.current = Date.now();

        jarvizServer.synthesizeSpeech(
            text.replace(/[*#`]/g, ''), 
            'Fenrir',
            () => { // onStart
                setIsAiLiveSpeaking(true);
                setLiveChatStatus(ConnectionStatus.SPEAKING);
            },
            () => { // onEnd
                setIsAiLiveSpeaking(false);
                setLiveChatStatus(shouldKeepListeningRef.current ? ConnectionStatus.PROCESSING : ConnectionStatus.CONNECTED);
            }
        ).catch((err) => {
            console.error("Live Speech Failed:", err);
            setIsAiLiveSpeaking(false);
            setLiveChatStatus(shouldKeepListeningRef.current ? ConnectionStatus.PROCESSING : ConnectionStatus.CONNECTED);
        });
    }, []);

    const stopLiveSpeech = useCallback(() => {
        jarvizServer.stopAudio();
        setIsAiLiveSpeaking(false);
        setLiveChatStatus(shouldKeepListeningRef.current ? ConnectionStatus.PROCESSING : ConnectionStatus.CONNECTED);
    }, []);

    // --- MIKROFONNI BOSHQARISH ---
    const startLiveRecognition = useCallback(() => {
        if (!recognitionRef.current) return;
        try {
            recognitionRef.current.start();
        } catch (e: any) {
            if (e && e.message && !e.message.includes('already started')) {
                console.error("Mic error:", e);
            }
        }
        setIsLiveListening(true);
        setLiveChatStatus(ConnectionStatus.PROCESSING);
        setLiveChatError(null);
    }, []);

    const stopLiveRecognition = useCallback(() => {
        if (!recognitionRef.current) return;
        try {
            recognitionRef.current.stop();
        } catch (e) {}
        setIsLiveListening(false);
    }, []);

    const toggleLiveListening = useCallback(() => {
        if (isLiveListening) {
            shouldKeepListeningRef.current = false;
            stopLiveRecognition();
            stopLiveSpeech();
            setLiveChatStatus(ConnectionStatus.CONNECTED);
        } else {
            shouldKeepListeningRef.current = true;
            stopLiveSpeech();
            startLiveRecognition();
        }
    }, [isLiveListening, startLiveRecognition, stopLiveRecognition, stopLiveSpeech]);

    const sendLiveMessageToAI = async (text: string) => {
        if (!text.trim() || isSending) return;
        
        if (processVoiceCommand(text)) {
            setCurrentLiveTranscript('');
            return;
        }

        setIsSending(true);
        setLiveChatHistory(prev => [...prev, { id: Date.now().toString(), role: 'user', text: text, timestamp: new Date() }]);
        
        aiResponseAccumulatorRef.current = '';
        const newAiMsgId = (Date.now() + 1).toString();
        setLiveChatHistory(prev => [...prev, { id: newAiMsgId, role: 'model', text: '', timestamp: new Date() }]);

        try {
            await jarvizServer.sendMessageStreamLive(
                text,
                null, // Video removed, visual context is null
                liveChatSessionRef.current,
                true,
                languageCode,
                (chunk) => {
                    aiResponseAccumulatorRef.current += chunk;
                    setLiveChatHistory(prev => prev.map(msg => msg.id === newAiMsgId ? { ...msg, text: aiResponseAccumulatorRef.current } : msg ));
                }
            );
            speakLive(aiResponseAccumulatorRef.current);
        } catch (error) {
            setLiveChatStatus(ConnectionStatus.CONNECTED);
            setLiveChatError("Aloqa xatosi.");
        } finally {
            setIsSending(false);
        }
    };

    // --- INIT SPEECH RECOGNITION ---
    useEffect(() => {
        if ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) {
            const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = languageCode;
            
            recognition.onstart = () => { 
                setIsLiveListening(true); 
                if (!isAiLiveSpeaking) setLiveChatStatus(ConnectionStatus.PROCESSING); 
            };
            
            recognition.onend = () => { 
                if (shouldKeepListeningRef.current) {
                    try {
                        recognition.start();
                    } catch(e) {
                        setTimeout(() => {
                            if (shouldKeepListeningRef.current) {
                                try { recognition.start(); } catch(err) {}
                            }
                        }, 100);
                    }
                } else {
                    setIsLiveListening(false); 
                    setLiveChatStatus(ConnectionStatus.CONNECTED); 
                }
            };

            recognition.onresult = (event: SpeechRecognitionEvent) => {
                if (isAiLiveSpeaking) {
                     // 2 soniyalik "grace period" (o'zini o'zi eshitib qolmasligi uchun)
                     if (Date.now() - aiSpeechStartTimeRef.current > 2000) {
                        stopLiveSpeech();
                     }
                }

                let interim = '';
                let final = '';
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    if (event.results[i].isFinal) final += event.results[i][0].transcript;
                    else interim += event.results[i][0].transcript;
                }
                setCurrentLiveTranscript(final || interim);
                
                if (final) {
                     if (processVoiceCommand(final)) {
                     } else {
                         sendLiveMessageToAI(final); 
                     }
                }
            };
            recognitionRef.current = recognition;
        }
        return () => {
            shouldKeepListeningRef.current = false;
            if (recognitionRef.current) recognitionRef.current.abort();
            stopLiveSpeech();
            jarvizServer.clearLiveChatSession();
        };
    }, [languageCode, stopLiveSpeech, isAiLiveSpeaking]);

    return (
        <div className="fixed inset-0 z-50 bg-[#090b10] flex flex-col items-center justify-between p-4 animate-fadeIn overflow-hidden">
            
            {/* Abstract Background for Voice Mode */}
             <div className="absolute inset-0 overflow-hidden pointer-events-none">
                 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-cyan-900/10 rounded-full blur-[100px] animate-pulse"></div>
                 <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_100%)]"></div>
             </div>

            {/* HUD Elements */}
            <div className="absolute top-6 left-6 z-20 flex flex-col gap-1 font-mono text-xs text-cyan-500/70 pointer-events-none select-none">
                <div className="flex items-center gap-2"><Wifi size={14} className="animate-pulse" /><span>NET: SECURE</span></div>
                <div className="flex items-center gap-2"><MapPin size={14} /><span>LAT: {coordinates.lat.toFixed(4)}</span></div>
                <div className="pl-6">LNG: {coordinates.lng.toFixed(4)}</div>
            </div>
            <div className="absolute top-6 right-16 z-20 font-mono text-xs text-cyan-500/70 pointer-events-none select-none">
                <div className="flex items-center gap-2 border border-cyan-900/50 px-2 py-1 rounded bg-black/40">
                    <span className={batteryLevel && batteryLevel < 20 ? "text-red-500 animate-pulse" : "text-cyan-400"}>{batteryLevel ? `${batteryLevel}%` : "PWR"}</span>
                    <Battery size={16} className={batteryLevel && batteryLevel < 20 ? "text-red-500" : "text-cyan-400"} />
                </div>
            </div>

            {/* Close Button */}
            <div className="absolute top-4 right-4 z-50">
                <button onClick={onClose} className="p-2 bg-red-900/50 text-red-200 rounded-full hover:bg-red-800 transition-colors border border-red-500/30">
                    <X size={24} />
                </button>
            </div>

            {/* NANOCORE */}
            <div className="relative flex-shrink-0 mt-24 z-10 transform transition-all duration-500">
                <NanoCore status={liveChatStatus} analyser={null} isMasterMode={isMasterMode} />
            </div>

            {/* CHAT AREA */}
            <div className="flex-1 w-full max-w-2xl overflow-y-auto custom-scrollbar px-4 pb-4 mt-8 z-10 mask-image-gradient">
                {liveChatHistory.map((msg) => (
                    <div key={msg.id} className={`flex flex-col mb-4 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                        <div className={`relative max-w-[90%] p-3 rounded-lg shadow-lg backdrop-blur-md ${
                            msg.role === 'user' 
                            ? 'bg-cyan-950/40 border border-cyan-500/30 text-cyan-50 rounded-tr-sm' 
                            : 'bg-black/60 border border-slate-700/50 text-slate-100 rounded-tl-sm'
                        }`}>
                            <span className={`text-[10px] uppercase tracking-widest font-bold opacity-70 mb-1 block ${msg.role === 'user' ? 'text-cyan-300' : 'text-slate-400'}`}>
                                {msg.role === 'user' ? labels.user : labels.jarviz}
                            </span>
                            <div className="text-sm md:text-base leading-relaxed font-rajdhani tracking-wide">
                                <ReactMarkdown components={{
                                    code({node, className, children, ...props}) {
                                        const match = /language-(\w+)/.exec(className || '')
                                        return match ? <CodeBlock language={match[1]} labels={labels}>{String(children).replace(/\n$/, '')}</CodeBlock> : <code className="bg-cyan-950/50 text-cyan-200 px-1.5 py-0.5 rounded text-xs font-mono" {...props}>{children}</code>
                                    }
                                }}>{msg.text}</ReactMarkdown>
                            </div>
                        </div>
                    </div>
                ))}
                
                {/* Live Transcript Display */}
                {(currentLiveTranscript || (liveChatStatus === ConnectionStatus.PROCESSING && aiResponseAccumulatorRef.current)) && (
                    <div className="flex flex-col mb-4 items-end animate-pulse">
                         <div className="bg-cyan-900/30 border border-cyan-500/20 p-3 rounded-lg text-cyan-200 text-sm">
                             {currentLiveTranscript || aiResponseAccumulatorRef.current}
                         </div>
                    </div>
                )}
                <div ref={messagesEndRef} className="h-2" />
            </div>

            {/* Time */}
            <div className="absolute bottom-6 right-6 z-20 text-right pointer-events-none select-none">
                <div className="text-2xl font-orbitron font-bold text-cyan-100 tracking-widest drop-shadow-[0_0_10px_cyan]">{time.toLocaleTimeString([], { hour12: false })}</div>
                <div className="text-[10px] font-mono text-cyan-500/70 tracking-[0.2em] uppercase">{time.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}</div>
            </div>

            {/* CONTROLS (Only Mic) */}
            <div className="flex-shrink-0 w-full max-w-lg z-20 flex flex-col items-center gap-4 pb-12">
                {liveChatError && <div className="bg-red-900/80 text-white text-xs px-3 py-1 rounded-full border border-red-500 animate-fadeIn backdrop-blur-sm">{liveChatError}</div>}

                <div className="flex items-center justify-center relative">
                     {/* Glowing Rings around Mic */}
                    <div className={`absolute inset-0 rounded-full border border-cyan-500/30 animate-ping opacity-20 ${isLiveListening ? 'block' : 'hidden'}`}></div>
                    
                    <button onClick={toggleLiveListening} disabled={isSending} className={`relative p-8 rounded-full border-2 transition-all duration-300 ease-out focus:outline-none transform hover:scale-105 active:scale-95 ${isLiveListening ? 'bg-red-600/90 border-red-400 text-white shadow-[0_0_50px_rgba(220,38,38,0.6)] scale-110' : isAiLiveSpeaking ? 'bg-emerald-600/90 border-emerald-400 text-white shadow-[0_0_50px_rgba(52,211,153,0.6)]' : 'bg-cyan-600/20 border-cyan-500 text-cyan-400 shadow-[0_0_30px_rgba(6,182,212,0.3)] backdrop-blur-md'} ${isSending ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        {isLiveListening ? <StopCircle size={48} className="animate-pulse" /> : <Mic size={48} />}
                    </button>
                </div>

                <p className="text-xs text-slate-400 font-mono tracking-widest uppercase mt-2">
                    {isLiveListening ? "VOICE ACTIVE (LISTENING...)" : isAiLiveSpeaking ? labels.generating : "MIC OFF"}
                </p>
            </div>
        </div>
    );
};
export default LiveVisualChatOverlay;