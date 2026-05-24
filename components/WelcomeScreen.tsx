import React, { useState } from 'react';
import { Key, Eye, EyeOff, ArrowRight, ExternalLink, ShieldCheck } from 'lucide-react';
import NanoCore from './NanoCore';
import { ConnectionStatus } from '../types';

interface WelcomeScreenProps {
    onConnect: (apiKey: string) => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onConnect }) => {
    const [apiKey, setApiKey] = useState('');
    const [isVisible, setIsVisible] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (apiKey.trim().length < 20) {
            setError("Noto'g'ri API kalit kiritildi. Iltimos tekshiring.");
            return;
        }
        onConnect(apiKey.trim());
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen w-full relative overflow-hidden font-rajdhani text-cyan-50">
            {/* Background Effects */}
            <div className="absolute inset-0 z-0">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-900/10 rounded-full blur-[100px] animate-pulse"></div>
            </div>

            {/* Content Container */}
            <div className="relative z-10 w-full max-w-md px-6 animate-fadeIn">
                
                {/* Logo / NanoCore */}
                <div className="flex flex-col items-center mb-10 transform scale-75 md:scale-100">
                    <NanoCore status={ConnectionStatus.CONNECTED} analyser={null} />
                </div>

                {/* Main Card */}
                <div className="bg-black/60 backdrop-blur-xl border border-cyan-500/30 rounded-2xl p-8 shadow-[0_0_50px_rgba(6,182,212,0.15)] relative overflow-hidden group">
                    {/* Scanning Line Effect */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-50 animate-[scan_3s_linear_infinite]"></div>

                    <div className="text-center mb-8">
                        <div className="inline-flex items-center gap-2 text-cyan-400 mb-2 border border-cyan-500/30 px-3 py-1 rounded-full bg-cyan-950/30">
                            <ShieldCheck size={14} />
                            <span className="text-[10px] font-orbitron tracking-widest uppercase">Identity Verification</span>
                        </div>
                        <h2 className="text-2xl font-orbitron font-bold text-white tracking-wider mb-2">JARVIZ AI</h2>
                        <p className="text-cyan-200/60 text-sm">Tizimga kirish uchun Google Gemini API kalitini kiriting.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-mono text-cyan-400 uppercase tracking-wider ml-1">API Key</label>
                            <div className="relative group/input">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Key size={16} className="text-cyan-500/50 group-focus-within/input:text-cyan-400 transition-colors" />
                                </div>
                                <input
                                    type={isVisible ? "text" : "password"}
                                    value={apiKey}
                                    onChange={(e) => {
                                        setApiKey(e.target.value);
                                        setError(null);
                                    }}
                                    placeholder="AIza..."
                                    className="w-full bg-[#0a0f16] border border-cyan-900/50 text-cyan-100 text-sm rounded-lg focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 block w-full pl-10 p-3 placeholder-cyan-800 transition-all shadow-[inset_0_2px_5px_rgba(0,0,0,0.5)] outline-none font-mono"
                                />
                                <button
                                    type="button"
                                    onClick={() => setIsVisible(!isVisible)}
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-cyan-500/50 hover:text-cyan-400 transition-colors"
                                >
                                    {isVisible ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                            {error && <p className="text-red-400 text-xs mt-1 ml-1 animate-pulse">{error}</p>}
                        </div>

                        <button
                            type="submit"
                            className="w-full relative group overflow-hidden bg-gradient-to-r from-cyan-900 to-cyan-800 hover:from-cyan-700 hover:to-cyan-600 text-white font-orbitron tracking-widest py-3 rounded-lg border border-cyan-500/30 transition-all shadow-[0_0_15px_rgba(6,182,212,0.2)] hover:shadow-[0_0_25px_rgba(6,182,212,0.4)] active:scale-[0.98]"
                        >
                            <span className="relative z-10 flex items-center justify-center gap-2">
                                ULANISH <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                            </span>
                            <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                        </button>
                    </form>

                    <div className="mt-6 pt-6 border-t border-white/5 text-center">
                        <p className="text-xs text-slate-500 mb-2">Kalit yo'qmi?</p>
                        <a 
                            href="https://aistudio.google.com/app/apikey" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-white transition-colors border-b border-cyan-500/30 hover:border-white pb-0.5"
                        >
                            <span>Google AI Studio orqali olish</span>
                            <ExternalLink size={10} />
                        </a>
                    </div>
                </div>
                
                <div className="mt-8 text-center">
                    <p className="text-[10px] text-slate-600 font-mono">SECURE CONNECTION ESTABLISHED</p>
                </div>
            </div>
        </div>
    );
};

export default WelcomeScreen;