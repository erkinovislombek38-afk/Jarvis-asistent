import { Mic, MicOff, X, ExternalLink, Play, Pause, SkipForward, SkipBack, ListMusic } from 'lucide-react';
import React, { useState, useRef, useEffect } from 'react';
import SettingsModal from './components/SettingsModal';
import i18n, { t as _t } from './services/i18n';
import { GoogleGenAI, Modality, Type } from '@google/genai';
import { TelegramService, telegramClient } from './telegramService';
// @ts-ignore
import ks from 'node-key-sender'; 
import { jarvizServer } from './services/geminiService';

function base64ToFloat32Array(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) { bytes[i] = binaryString.charCodeAt(i); }
  const int16Array = new Int16Array(bytes.buffer);
  const float32Array = new Float32Array(int16Array.length);
  for (let i = 0; i < int16Array.length; i++) { float32Array[i] = int16Array[i] / 32768.0; }
  return float32Array;
}

function float32ArrayToBase64(float32Array: Float32Array) {
  const int16Array = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  const bytes = new Uint8Array(int16Array.buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) { binary += String.fromCharCode(bytes[i]); }
  return btoa(binary);
}

function sendCommandToServer(type: string, payload: any) {
  fetch('http://localhost:3001/command', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, payload })
  }).catch(err => console.error("Server xatosi:", err));
}

export default function App() {
 let lastFrameTime = 0;

  React.useEffect(() => {
    const canvas = document.getElementById('jarvis-canvas') as HTMLCanvasElement;
    const ctx = canvas ? canvas.getContext('2d') : null;
    if (!ctx || !canvas) return;

    let animationId: number;
    let time = 0;
    let smoothedAvg = 0; // ASTA-SEKIN (Smooth) ishlashi uchun sirli formula

    const audio = localAudioRef.current;
    let audioCtx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let dataArray: Uint8Array | null = null;

    const setupAudio = () => {
      if (audioCtx || !audio) return; 
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioCtx = new AudioContextClass();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64; 
      const source = audioCtx.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(audioCtx.destination);
      dataArray = new Uint8Array(analyser.frequencyBinCount);
    };

    if (audio) audio.addEventListener('play', setupAudio);

    const renderFrame = () => {
      animationId = requestAnimationFrame(renderFrame);
      time += 0.015; // Animatsiya tezligi
      
      const container = document.getElementById('jarvis-container');
      const isSpeakingNow = container?.getAttribute('data-speaking') === 'true';

      let targetAvg = 0;
      if (analyser && dataArray && !audio?.paused) {
        analyser.getByteFrequencyData(dataArray as any);
        targetAvg = Array.from(dataArray).reduce((a, b) => a + b, 0) / dataArray.length;
      } else if (isSpeakingNow) {
        targetAvg = 50 + Math.random() * 60; // JARVIS gapirganda
      }
      
      // ASTA-SEKIN (Smooth) o'tish mantiqi - Asabiy sakramaydi!
      smoothedAvg += (targetAvg - smoothedAvg) * 0.08;

      // 1. CANVAS TOZALASH VA MARKAZNI TOPISH
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const baseRadius = 160 + (smoothedAvg * 0.3); // YOZUVDAN ANCHA KATTA QILINDI

      // 2. ICHKI NUQTALI SHAR (Shaffof, nurchalar uyg'unlashgan)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.3);
      
      // Sharga o'xshatish uchun 3D Gradient (Ichki qism)
      const sphereGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, baseRadius * 0.75);
      sphereGrad.addColorStop(0, 'rgba(0, 255, 255, 0)');
      sphereGrad.addColorStop(0.7, 'rgba(0, 255, 255, 0.05)');
      sphereGrad.addColorStop(1, 'rgba(0, 200, 255, 0.3)');
      
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius * 0.75, 0, Math.PI * 2);
      ctx.fillStyle = sphereGrad;
      ctx.fill();

      // Nuqtali aylana (Nurchalar)
      ctx.setLineDash([4, 25]);
      ctx.lineCap = 'round'; // Nuqtalarni dumaloq qiladi
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(0, 255, 255, 0.8)';
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#00ffff';
      ctx.stroke();
      
      // Ichki mayda chiziqlar
      ctx.rotate(-time * 0.6);
      ctx.setLineDash([2, 10]);
      ctx.lineWidth = 2;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius * 0.6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 200, 255, 0.5)';
      ctx.stroke();
      ctx.restore();

      // 3. TASHQI GUMBAZ (Dome) VA TO'LQINLAR
      ctx.save();
      ctx.shadowBlur = 30 + smoothedAvg * 0.5;
      ctx.shadowColor = '#00ffff';
      ctx.strokeStyle = `rgba(0, 255, 255, ${0.6 + smoothedAvg/255})`;
      ctx.lineWidth = 3 + (smoothedAvg / 60);
      ctx.setLineDash([]);
      ctx.beginPath();
      
      for (let i = 0; i <= Math.PI * 2; i += 0.05) {
        const noise = Math.sin(i * 5 + time * 2) * 12 + Math.cos(i * 8 - time) * 6;
        const waveRadius = baseRadius + noise + (smoothedAvg * 0.4);
        const x = cx + Math.cos(i) * waveRadius;
        const y = cy + Math.sin(i) * waveRadius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();

      // Gumbaz effekti (Ichiga qarab shaffoflashuvchi gradient)
      const domeGrad = ctx.createRadialGradient(cx, cy, baseRadius * 0.5, cx, cy, baseRadius + 30);
      domeGrad.addColorStop(0, 'rgba(0, 255, 255, 0)');
      domeGrad.addColorStop(0.8, 'rgba(0, 255, 255, 0.05)');
      domeGrad.addColorStop(1, 'rgba(0, 255, 255, 0.2)');
      ctx.fillStyle = domeGrad;
      ctx.fill();
      ctx.restore();

      // 4. PASTDAGI NOTALARNI ASTA-SEKIN SAKRATISH
      const visualizer = document.getElementById('audio-visualizer');
      if (visualizer && (smoothedAvg > 0 || isSpeakingNow)) {
        const bars = visualizer.children;
        for (let i = 0; i < bars.length; i++) {
          // Notalar ham asta-sekin tushib-chiqadi (Smooth)
          const barTarget = isSpeakingNow ? Math.random() * 255 : (dataArray ? dataArray[i % dataArray.length] : 0);
          const currentHeight = parseFloat((bars[i] as HTMLElement).style.height) || 10;
          const newHeight = currentHeight + (barTarget * 0.2 - currentHeight + 10) * 0.15; 
          
          (bars[i] as HTMLElement).style.height = `${newHeight}px`;
          (bars[i] as HTMLElement).style.boxShadow = `0 0 ${newHeight/3}px #00ffff`;
        }
      }
    };

    renderFrame();

    return () => {
      if (audio) audio.removeEventListener('play', setupAudio);
      cancelAnimationFrame(animationId);
    };
  }, []);
  const [screenStream, setScreenStream] = React.useState<MediaStream | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [statusText, setStatusText] = useState("KUTISH REJIMI")
 // --- Local Music Player State ---
  const [localSongs, setLocalSongs] = useState<string[]>([]);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [currentSongIndex, setCurrentSongIndex] = useState<number>(-1);
  const [showPlaylist, setShowPlaylist] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const localAudioRef = useRef<HTMLAudioElement>(null);
  // Pleyer rejimi uchun: 'sequential' (ketma-ket), 'repeat-one' (bitta qaytarish), 'shuffle' (aralash)
  const [playMode, setPlayMode] = useState('sequential');
  // Oynalarni boshqarish uchun holatlar (1-bosqich)
  const [currentView, setCurrentView] = useState('main'); // 'main' (asosiy) yoki 'chat'
  const [showMenu, setShowMenu] = useState(false); // Sozlamalar menyusi
  const [showSettings, setShowSettings] = useState(false);

  // Chat uchun xotiralar (3-bosqich)
  const [chatInput, setChatInput] = useState(''); // Yozilayotgan xabar
  // --- 4-BOSQICH: CHAT FUNKSIYALARI ---
  const [selectedMedia, setSelectedMedia] = useState<any>(null); // Tanlangan rasm/fayl
  const fileInputRef = useRef<HTMLInputElement>(null); // Skrepka uchun yashirin input
  const [chatMessages, setChatMessages] = useState<any[]>([]);

  // 1. Skrepkani bosganda fayl tanlash oynasini ochish
  const handleAttachmentClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // 2. Fayl tanlanganda uni o'qish (Base64 ga o'tkazish)
  const handleFileSelect = (e: any) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event: any) => {
      setSelectedMedia({
        mimeType: file.type,
        data: event.target.result,
        name: file.name
      });
    };
    reader.readAsDataURL(file);
  };

  // 3. Ctrl+V (Paste) orqali rasm tashlash
  const handlePaste = (e: any) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        const reader = new FileReader();
        reader.onload = (event: any) => {
          setSelectedMedia({
            mimeType: file.type,
            data: event.target.result,
            name: 'Pasted Image'
          });
        };
        reader.readAsDataURL(file);
        break; // Faqat bitta rasmni oladi
      }
    }
  };

// --- 3-BOSQICH: Word fayl yaratish funksiyasi ---
  const downloadAsWord = (text: string) => {
    // Matnni Word tushunadigan formatga o'tkazish
    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>JARVIZ Code</title></head><body>";
    const footer = "</body></html>";
    const html = header + text.replace(/\n/g, '<br>') + footer;
    
    // Faylni yaratish va yuklab olish
    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'JARVIZ_Javob.doc'; // Fayl nomi
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ------------- GLOBAL BRAUZER MAXSUS FILTRI ------------- //
  React.useEffect(() => {
    // Eng so'nggi xabarni olamiz
    if (chatMessages.length === 0) return;
    const lastMsg = chatMessages[chatMessages.length - 1];
    
    // Faqat Foydalanuvchi gapirganda ishlasin
    if (lastMsg.role !== 'user') return;
    
    const brainCommand = lastMsg.text.toLowerCase();

    // 1-QOIDa: Brauzerni Yopish
    if (brainCommand.includes('brauzerni yop')) {
        sendCommandToServer('close_browser', {});
        setTimeout(() => {
            setChatMessages((prev: any) => {
                const newMsgs = [...prev];
                if (newMsgs[newMsgs.length - 1]?.role === 'model') {
                    newMsgs[newMsgs.length - 1].text = "Buyrug'ingiz bajarildi, brauzer yopildi.";
                } else {
                    newMsgs.push({ role: 'model', text: "Buyrug'ingiz bajarildi, brauzer yopildi." });
                }
                return newMsgs;
            });
        }, 1000);
        return; 
    } 
    
    // 2-QOIDa: Biror narsani qidirish/ko'rsatish
    if (brainCommand.includes('qidir') || brainCommand.includes('korsat') || brainCommand.includes('top')) {
        let isolatedQuery = brainCommand.replace('jarvis', '').replace('korsat', '').replace('qidir', '').replace('top', '').trim();
            
        if (isolatedQuery.length > 0) {
            sendCommandToServer('search_google', { query: isolatedQuery });
        }
        
        setTimeout(() => {
            setChatMessages((prev: any) => {
                const newMsgs = [...prev];
                if (newMsgs[newMsgs.length - 1]?.role === 'model') {
                    newMsgs[newMsgs.length - 1].text = "Hozir topib ko'rsataman.";
                } else {
                    newMsgs.push({ role: 'model', text: "Hozir topib ko'rsataman." });
                }
                return newMsgs;
            });
        }, 1000);
        return; 
    }
  }, [chatMessages]);
  // -------------------------------------------------------- //
  // --- EKRAN ULASHISH FUNKSIYALARI ---
  // Simple, robust screen-share functions. If this still misbehaves we can remove and
  // re-add a UI-only stub, but this implementation keeps lifecycle minimal and reliable.
  const startScreenShare = async () => {
    // Avoid duplicate requests
    if (screenStreamRef.current || startingScreenShare) {
      console.log('startScreenShare: already sharing or starting, ignoring duplicate request');
      return;
    }
    setStartingScreenShare(true);

    try {
      console.log('startScreenShare: requesting display media');
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false } as any);
      // store and expose the stream for other parts of the app
      screenStreamRef.current = stream;
      setScreenStream(stream);

      // lightweight hidden video to allow frame captures elsewhere
      try {
        const video = document.createElement('video');
        video.style.display = 'none';
        video.autoplay = true;
        video.muted = true;
        video.srcObject = stream;
        // play if possible (some browsers require user gesture)
        await video.play().catch(() => {});
        videoRef.current = video;
      } catch (err) {
        console.warn('startScreenShare: could not create hidden video element', err);
      }

      setStatusText("EKRAN ULASHILDI ✅");
      setChatMessages(prev => [...prev, { role: 'model', text: "Ekraningizni ko'ryapman. Endi nima yordam kerak?" }]);
      console.log('startScreenShare: screen stream set, tracks', stream.getTracks().map(t => t.kind));
  // visual publishing disabled per user request
      setStartingScreenShare(false);
    } catch (err) {
      console.error('startScreenShare: error requesting display media', err);
      setStatusText("EKRAN ULASHMADI ❌");
      setStartingScreenShare(false);
    }
  };

  // Start microphone capture (audio) as a separate helper. Can be called from UI (mic button) or from other flows.
  const startAudioCapture = async () => {
    console.log('startAudioCapture: attempting to getUserMedia audio');
    if (audioContextRef.current && streamRef.current) return; // already started
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    console.log('startAudioCapture: audio stream obtained, tracks', stream.getAudioTracks().map(t=>t.enabled));
    streamRef.current = stream;
    audioContextRef.current = new AudioContext({ sampleRate: 16000 });
    const source = audioContextRef.current!.createMediaStreamSource(stream);
    const processor = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;

    let lastFrameTimeLocal = 0;
    processor.onaudioprocess = (e: AudioProcessingEvent) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const base64Audio = float32ArrayToBase64(inputData);

      sessionRef.current?.then((session: any) => {
        const now = Date.now();
        let frameData = null;

        if (now - lastFrameTimeLocal > 2000 && videoRef.current && videoRef.current.readyState >= 2) {
          const canvas = screenCanvasRef.current || document.createElement('canvas');
          const targetWidth = 1280;
          const targetHeight = Math.round((videoRef.current.videoHeight / videoRef.current.videoWidth) * targetWidth) || 720;
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
          frameData = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
          screenCanvasRef.current = canvas;
          lastFrameTimeLocal = now;
        }

        session.sendRealtimeInput({
          audio: { data: base64Audio, mimeType: 'audio/pcm;rate=16000' },
          ...(frameData ? { image: { data: frameData, mimeType: 'image/jpeg' } } : {})
        });
      });
    };

    source.connect(processor);
    if (audioContextRef.current) processor.connect(audioContextRef.current.destination);
  };

  const stopScreenShare = () => {
    try {
      const s = screenStreamRef.current || screenStream;
      if (s) {
        s.getTracks().forEach((t: any) => { try { t.stop(); } catch(e){} });
      }
    } catch (err) { console.warn('stopScreenShare: error stopping tracks', err); }

    // clear state + refs
    setScreenStream(null);
    screenStreamRef.current = null as any;
    if (videoRef.current) {
      try { videoRef.current.pause(); videoRef.current.srcObject = null; } catch(e){}
      videoRef.current = null as any;
    }
    // visual publishing disabled by user request - nothing to clean up
    setStatusText("EKRAN O'CHIRILDI ❌");
    console.log('stopScreenShare: stopped and cleaned refs');
  };
  

  // 4. Xabarni yuborish
  const handleSendMessage = async () => {
    if (!chatInput.trim() && !selectedMedia) return; // Bo'sh bo'lsa yubormaydi

    // Foydalanuvchi xabarini ekranga qo'shish
    const newUserMsg = {
        role: 'user',
        text: chatInput,
        media: selectedMedia ? [selectedMedia] : []
    };

    setChatMessages((prev: any) => [...prev, newUserMsg]);
    const currentInput = chatInput;
        // --- EKRANDAN KADR OLISH (YANGI) ---
    let screenMedia = null;
    if (screenStream) {
      try {
        const videoTrack = screenStream.getVideoTracks()[0];
        const imageCapture = new (window as any).ImageCapture(videoTrack);
        const bitmap = await imageCapture.grabFrame();
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(bitmap, 0, 0);
        const base64Image = canvas.toDataURL('image/jpeg').split(',')[1];
        screenMedia = { type: 'image' as 'image', mimeType: 'image/jpeg', data: base64Image };
      } catch (err) { console.error("Kadr olishda xato:", err); }
    }

    let currentMedia = null;
    if (selectedMedia) {
        currentMedia = {
            type: 'image' as 'image',
            mimeType: selectedMedia.mimeType,
            data: selectedMedia.data.split(',')[1]
        };
    }
    
    // Yozish maydonini tozalash
    setChatInput('');
    setSelectedMedia(null);

    // JARVIZ o'ylayotganini ko'rsatish
    setChatMessages((prev: any) => [...prev, { role: 'model', text: 'O\'ylanmoqda...' }]);

    try {
      // JARVIZga yuborish
      let fullResponse = '';
      await jarvizServer.sendMessageStream(
        currentInput,
        (screenMedia || currentMedia) ? [(screenMedia || currentMedia) as any] : null,

        false, // Ovozli emas, text chat
        'uz',
        (chunk: string) => {
          fullResponse += chunk;
          // Ekranda harflar bittalab chiqishi uchun oxirgi xabarni yangilaymiz
          setChatMessages((prev: any) => {
            const newMsgs = [...prev];
            newMsgs[newMsgs.length - 1] = { role: 'model', text: fullResponse };
            return newMsgs;
          });
        }
      );

      // --- 3-BOSQICH: AGENT SIGNALINI TEKSHIRISH ---
      if (fullResponse.includes('[[ACTION:SAVE_TO_WORD]]')) {
        // 1. Maxsus belgini ekrandan (foydalanuvchi ko'zidan) yashiramiz
        const cleanText = fullResponse.replace('[[ACTION:SAVE_TO_WORD]]', '').trim();
        
        // 2. Ekranga toza matnni chiqaramiz
        setChatMessages((prev: any) => {
          const newMsgs = [...prev];
          newMsgs[newMsgs.length - 1] = { role: 'model', text: cleanText };
          return newMsgs;
        });

        // 3. Orqa fonda avtomatik Word fayl yuklab beramiz!
        downloadAsWord(cleanText);
      }

    } catch (error) {
      console.error("Chat xatosi:", error);
      setChatMessages((prev: any) => {
        const newMsgs = [...prev];
        newMsgs[newMsgs.length - 1] = { role: 'model', text: "Kechirasiz, xatolik yuz berdi." };
        return newMsgs;
      });
    }
  };

  // Enter bosganda yuborish
  const handleKeyDown = (e: any) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Keyingi qo'shiqqa o'tish mantiqi
  const playNext = () => {
    if (playMode === 'shuffle') {
      setCurrentSongIndex(Math.floor(Math.random() * localSongs.length));
    } else if (playMode === 'repeat-one') {
      if (localAudioRef.current) {
        localAudioRef.current.currentTime = 0;
        localAudioRef.current.play();
      }
    } else {
      setCurrentSongIndex((prev) => (prev + 1) % localSongs.length);
    }
  };

  // Oldingi qo'shiqqa o'tish
  const playPrev = () => {
    setCurrentSongIndex((prev) => (prev - 1 + localSongs.length) % localSongs.length);
  };

  // Rejimni o'zgartirish tugmasi uchun
  const togglePlayMode = () => {
    if (playMode === 'sequential') setPlayMode('repeat-one');
    else if (playMode === 'repeat-one') setPlayMode('shuffle');
    else setPlayMode('sequential');
  };

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch('http://localhost:3001/api/songs');
        if (!res.ok) throw new Error('bad status');
        const data = await res.json();
        setLocalSongs(data.songs || []);
        setBackendOnline(true);
      } catch (err) {
        console.warn("Qo'shiqlar topilmadi (backend offline):", err);
        setBackendOnline(false);
      }
    };
    check();
  }, []);

  // YouTube pleyer holati
  const [ytVideo, setYtVideo] = useState({ query: "", title: "" });
  const [pos, setPos] = useState({ x: 0, y: 50 });
  const [isDraggingUI, setIsDraggingUI] = useState(false);
  const isDragging = useRef(false);
  const dragOffset = useRef({ x: 0, y: 0 });
 
  // --- Telegram State ---
  const [isTelegramConnected, setIsTelegramConnected] = useState<boolean>(!!localStorage.getItem("telegram_session"));
  const [showTelegramLogin, setShowTelegramLogin] = useState(false);
  const [tgPhone, setTgPhone] = useState('');
  const [tgCode, setTgCode] = useState('');
  const [tgStep, setTgStep] = useState<'phone' | 'code'>('phone');
  const [tgResolveCode, setTgResolveCode] = useState<((code: string) => void) | null>(null);
    
  // Telegram Chat va Media State
  const [activeChat, setActiveChat] = useState<any>(null);
  const [isPlayingMedia, setIsPlayingMedia] = useState(false); 
  const [startingScreenShare, setStartingScreenShare] = useState(false);
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const playbackContextRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef<number>(0);
  const speakTimeoutRef = useRef<any>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  
   const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const screenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  // preview and visual publishing disabled per user request
  const allowAudioRef = useRef<boolean>(false); // only allow audio capture when user explicitly enables mic
  useEffect(() => { setPos({ x: window.innerWidth - 450, y: 50 }); }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging.current) {
        setPos({ x: e.clientX - dragOffset.current.x, y: e.clientY - dragOffset.current.y });
      }
    };
    const handleMouseUp = () => { isDragging.current = false; setIsDraggingUI(false); };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => { window.removeEventListener('mousemove', handleMouseMove); window.removeEventListener('mouseup', handleMouseUp); };
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true; setIsDraggingUI(true);
    dragOffset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
  };

  // --- Telegram Login Funksiyasi ---
  const handleTelegramLogin = async () => {
        if (tgStep === 'phone') {
            setTgStep('code');
            try {
                await TelegramService.connect(tgPhone, () => {
                    return new Promise((resolve) => {
                        setTgResolveCode(() => resolve);
                    });
                });
                setIsTelegramConnected(true);
                setShowTelegramLogin(false);
            } catch (error) {
                console.error("Telegram login xatosi:", error);
                alert("Xatolik yuz berdi. Raqamni tekshiring.");
                setTgStep('phone');
            }
        } else if (tgStep === 'code' && tgResolveCode) {
            tgResolveCode(tgCode);
        }
  };

  const startListening = async () => {
    try {
      console.log('startListening: initiating live session');
      // Audio capture is handled by the top-level `startAudioCapture` helper.
      // Removing the nested implementation prevents duplicate definitions
      // and avoids accidental references to out-of-scope names.

      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (!apiKey) { alert("API kalit topilmadi!"); return; }

      const ai = new GoogleGenAI({ apiKey });
      playbackContextRef.current = new AudioContext({ sampleRate: 24000 });
      nextPlayTimeRef.current = playbackContextRef.current.currentTime;

  const sessionPromise = ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
                    config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } } },
            systemInstruction: "Sen JARVIZ ismli maxfiy sun'iy intellekt va shaxsiy agentsan. Yaratuvching: ERKINOV ISLOMBEK. Siz multimodal agentsiz, ya'ni ekranni ko'ra olasiz. Sizga real vaqtda foydalanuvchi ekranidan kadrlar yuboriladi. Agar foydalanuvchi ekranda nima borligini so'rasa, ko'rayotgan tasviringizga asoslanib javob bering. QOIDALAR: 1. Youtubedan video/qo'shiq so'ralsa 'controlYouTube' ishlating. 2. Telegramdan xabar yozish so'ralsa 'sendTelegramMessage' ishlating. 3. Musiqa qo'y, To'xtat deyilsa, 'controlLocalMusic' ishlating. 4. Word haqida gapirsa 'controlWord' ishlat. Hech qachon 'ko'rmayapman' deb aytmang!",
            tools: [
              {
                functionDeclarations: [
                  { 
                    name: "controlLocalMusic",
                    description: "Musiqa pleyerini boshqarish. Qo'shiqni yoqish, to'xtatish, o'tkazish, ovozini baland/past qilish.",
                    parameters: {
                      type: Type.OBJECT,
                      properties: {
                        action: { type: Type.STRING, description: "'play' (qo'yish), 'pause' (to'xtatish), 'next' (keyingisi), 'prev' (oldingisi), 'volume_up' (ovozni balandlash), 'volume_down' (ovozni pasaytirish)" },
                        query: { type: Type.STRING, description: "Qo'shiq nomi yoki tartib raqami (masalan: '1' yoki 'Yulduz Usmonova')" }
                      },
                      required: ["action"]
                    }
                  },
                  {
                  name: "switchView",
                   description: "Ekranni chat oynasiga yoki asosiy oynaga o'zgartirish",
                    parameters: {
                   type: Type.OBJECT,
                  properties: {
                   view: {
                  type: Type.STRING,
                 description: "Qaysi oynaga o'tish kerakligi: 'chat' yoki 'main'"
                }
                 },
                    required: ["view"]
                }
                 },
                  {
                    name: "controlWord",
                    description: "Word dasturini boshqarish. Wordni ochish, uzun matn yozish, o'chirish, yangi list ochish yoki to'xtatish.",
                    parameters: {
                      type: Type.OBJECT,
                      properties: {
                        action: { type: Type.STRING, description: "'open' (ochish), 'type' (yozish), 'clear' (o'chirish), 'newpage' (yangi list), 'stop' (to'xtatish)" },
                        text: { type: Type.STRING, description: "Agar action 'type' bo'lsa, Wordga yozilishi kerak bo'lgan juda uzun va to'liq matn yoki misol yechimi." }
                      },
                      required: ["action"]
                    }
                  },
                  {
                    name: "controlYouTube",
                    description: "Youtubedan video yoki qo'shiq qo'yish.",
                    parameters: { type: Type.OBJECT, properties: { query: { type: Type.STRING }, title: { type: Type.STRING } }, required: ["query"] }
                  },
                  {
                    name: "controlMedia",
                    description: "Ekranda ochiq turgan Youtubeni boshqarish.",
                    parameters: { type: Type.OBJECT, properties: { action: { type: Type.STRING, description: "'pause', 'play', 'next', 'close'" } }, required: ["action"] }
                  },
                  {
                    name: "sendTelegramMessage",
                    description: "Telegram orqali kimgadir xabar yuborish",
                    parameters: {
                      type: Type.OBJECT,
                      properties: {
                        contact: { type: Type.STRING, description: "Kontakt nomi yoki username" },
                        message: { type: Type.STRING, description: "Xabar matni" },
                        chatType: { type: Type.STRING, description: "Chat turi. Faqat shu 4 tasidan birini tanlang: 'shaxsiy', 'guruh', 'kanal', 'bot'" }
                      },
                      required: ["contact", "message", "chatType"]
                    }
                  },
                  {
                    name: "openTelegram",
                    description: "Telegram dasturini shunchaki ochish."
                  },
                  {
                    name: "closeTelegram",
                    description: "Telegram dasturini yopish."
                  },
                  {
                    name: "openTelegramSavedMessages",
                    description: "Telegramdagi 'Saqlangan xabarlar' (Saved messages) ni ochish."
                  },
                  {
                    name: "controlTelegramMedia",
                    description: "Telegramdagi media (qo'shiq, video, ovozli xabar) ni boshqarish.",
                    parameters: {
                      type: Type.OBJECT,
                      properties: {
                        action: { type: Type.STRING, description: "'pause' (to'xtatish), 'play' (davom ettirish), 'next' (keyingisiga o'tkazish)" }
                      },
                      required: ["action"]
                    }
                  }
                ]
              }
            ]
          },
        callbacks: {
          onopen: async () => {
            console.log('ai.live session opened');
            setIsListening(true);
            setStatusText("JARVIZ ESHITMOQDA...");
            // Do NOT automatically request screen capture here. Screen sharing must be started by the user
            // If user already started screen share earlier (screenStreamRef), reuse it to create videoRef for frames
            if (screenStreamRef.current) {
              try {
                const vid = document.createElement('video');
                vid.srcObject = screenStreamRef.current;
                vid.play().catch(() => {});
                videoRef.current = vid;
              } catch (err) {
                console.warn('Could not create video element from existing screen stream', err);
              }
            }

            // Do NOT start audio capture automatically here. Audio is started only when user presses mic.

            // Note: do NOT start audio capture inside the AI onopen callback.
            // Audio is handled by the explicit `startAudioCapture` helper which
            // creates the AudioContext, MediaStreamSource and ScriptProcessor
            // and assigns them to `audioContextRef`, `streamRef` and `processorRef`.
            // Leaving audio-start here caused references to `processor`/`source`
            // that are not defined in this scope and produced TypeScript errors.
          },
          onmessage: (message: any) => {
            if (message.serverContent?.interrupted) {
              activeSourcesRef.current.forEach(source => { try { source.stop(); } catch (e) {} });
              activeSourcesRef.current = [];
              nextPlayTimeRef.current = playbackContextRef.current?.currentTime || 0;
              setIsSpeaking(false);
              setStatusText("JARVIZ ESHITMOQDA...");
              if (speakTimeoutRef.current) clearTimeout(speakTimeoutRef.current);
            }

            if (message.toolCall) {
              const calls = message.toolCall.functionCalls;
              if (calls && calls.length > 0) {
                calls.forEach(async (call: any) => {
                  if (call.name === 'controlYouTube') {
                    setStatusText(`YOUTUBE: ${call.args.query.toUpperCase()} QIDIRILMOQDA...`);
                    sendCommandToServer('youtube_search', { query: call.args.query });
                  }
                  else if (call.name === 'controlMedia' || call.name === 'controlTelegramMedia') {
                    setStatusText(`MEDIA: ${call.args.action.toUpperCase()} QILINMOQDA...`);
                    sendCommandToServer('youtube_control', { action: call.args.action });
                  }
                  else if (call.name === 'sendTelegramMessage') {
                    setStatusText(`TELEGRAM: ${call.args.contact.toUpperCase()}GA YOZILMOQDA...`);
                    sendCommandToServer('telegram_msg', { contact: call.args.contact, message: call.args.message });
                  }
                  else if (call.name === 'openTelegram' || call.name === 'openTelegramSavedMessages') {
                    setStatusText("TELEGRAM OCHILMOQDA...");
                    sendCommandToServer('open_telegram', {});
                  }
                  else if (call.name === 'closeTelegram') {
                    setStatusText("TELEGRAM YOPILMOQDA...");
                    sendCommandToServer('close_telegram', {});
                  }
                  else if (call.name === 'controlLocalMusic') {
                    const { action, query } = call.args;
                    setStatusText(`MUSIQA: ${action.toUpperCase()}...`);       
                    if (action === 'play') {
                      let index = currentSongIndex === -1 ? 0 : currentSongIndex;
                      if (query) {
                        const num = parseInt(query);
                        if (!isNaN(num) && num > 0 && num <= localSongs.length) {
                          index = num - 1;
                        } else {
                          const found = localSongs.findIndex(s => s.toLowerCase().includes(query.toLowerCase()));
                          if (found !== -1) index = found;
                        }
                      }
                      setCurrentSongIndex(index);
                      setTimeout(() => localAudioRef.current?.play(), 500);
                    } 
                    else if (action === 'pause') { localAudioRef.current?.pause(); }
                    else if (action === 'next') {
                      const nextIdx = (currentSongIndex + 1) % localSongs.length;
                      setCurrentSongIndex(nextIdx);
                      setTimeout(() => localAudioRef.current?.play(), 500);
                    }
                    else if (action === 'prev') {
                      const prevIdx = currentSongIndex <= 0 ? localSongs.length - 1 : currentSongIndex - 1;
                      setCurrentSongIndex(prevIdx);
                      setTimeout(() => localAudioRef.current?.play(), 500);
                    }
                    else if (action === 'volume_up') {
                      if (localAudioRef.current) localAudioRef.current.volume = Math.min(1, localAudioRef.current.volume + 0.2);
                    }
                    else if (action === 'volume_down') {
                      if (localAudioRef.current) localAudioRef.current.volume = Math.max(0, localAudioRef.current.volume - 0.2);
                    } 
                    else if (action === 'close' || action === 'stop') {
                      setCurrentSongIndex(-1); // Pleyerni yashirish uchun indeksni -1 qilamiz
                     if (localAudioRef.current) localAudioRef.current.pause(); // Musiqani to'xtatamiz
                    }
                  }
                    else if (call.name === 'switchView') {
                      const { view } = call.args;
                        if (view === 'chat') {
                           setCurrentView('chat');
                        setStatusText('CHAT OYNASI OCHILDI...');
                            } else {
                        setCurrentView('main');
                      setStatusText('ASOSIY OYNAGA QAYTDIK...');
                        }
                       }
                  else if (call.name === 'controlWord') {
                    const { action, text } = call.args; 
                    setStatusText(`WORD: ${action.toUpperCase()}...`);
                    try {
                      if (action === 'open') {
                        await fetch('http://localhost:3001/api/word/open', { method: 'POST' });
                      } else if (action === 'type' && text) {
                        fetch('http://localhost:3001/api/word/type', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ text })
                        });
                      } else if (action === 'clear') {
                        await fetch('http://localhost:3001/api/word/clear', { method: 'POST' });
                      } else if (action === 'newpage') {
                        } else if (action === 'save') {
                        await fetch('http://localhost:3001/api/word/save', { method: 'POST' });
                      } else if (action === 'close') {
                        await fetch('http://localhost:3001/api/word/close', { method: 'POST' });
                        await fetch('http://localhost:3001/api/word/newpage', { method: 'POST' });
                      } else if (action === 'stop') {
                        await fetch('http://localhost:3001/api/word/stop', { method: 'POST' });
                      }
                      else if (call.name === 'captureScreen') {
    setStatusText("EKRAN TAHLIL QILINMOQDA...");
    try {
        // 1. Serverdan screenshotni olamiz
        const response = await fetch('http://localhost:3001/api/screenshot');
        const data = await response.json();
        
        if (data.success) {
            // 2. Rasmni Gemini-ga tahlil uchun yuboramiz
       sessionPromise.then(session => {
            const now = Date.now();
            let frameData = null;

            if (now - lastFrameTime > 2000 && videoRef.current && videoRef.current.readyState >= 2) {
                const canvas = screenCanvasRef.current || document.createElement('canvas');
                canvas.width = 640;
                canvas.height = (videoRef.current.videoHeight / videoRef.current.videoWidth) * 640;
                const ctx = canvas.getContext('2d');
                ctx?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
                frameData = canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
                lastFrameTime = now;
            }

            // Only send image frame for captureScreen tool (no audio available here)
            if (frameData) {
              // API typings expect a different shape; cast to any to allow image-only payload.
              // include a small metadata flag so the live model treats this as visual context
              session.sendRealtimeInput(({ image: { data: frameData, mimeType: 'image/jpeg' }, visual_context: true } as any));
            }
        });

        }
    } catch (err) {
        console.error("Screenshot xatosi:", err);
    }
}

                    } catch (err) {
                      console.error("Word xatosi:", err);
                    }
                  }          
                  
                  setTimeout(() => setStatusText("JARVIZ ESHITMOQDA..."), 3000);

                  sessionPromise.then((session: any) => {
                    session.sendToolResponse({
                      functionResponses: [{
                        id: call.id,
                        name: call.name,
                        response: { result: "Bajarildi." }
                      }]
                    });
                  });
                });
              }
              return;
            }

            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && playbackContextRef.current) {
              setIsSpeaking(true);
              setStatusText("JARVIZ GAPIRMOQDA...");
              const audioData = base64ToFloat32Array(base64Audio);
              const audioBuffer = playbackContextRef.current.createBuffer(1, audioData.length, 24000);
              audioBuffer.copyToChannel(audioData, 0);
              
              const source = playbackContextRef.current.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(playbackContextRef.current.destination);
              
              activeSourcesRef.current.push(source);
              source.onended = () => { activeSourcesRef.current = activeSourcesRef.current.filter(s => s !== source); };

              const currentTime = playbackContextRef.current.currentTime;
              if (nextPlayTimeRef.current < currentTime) { nextPlayTimeRef.current = currentTime; }
              source.start(nextPlayTimeRef.current);
              nextPlayTimeRef.current += audioBuffer.duration;

              const timeUntilEnd = (nextPlayTimeRef.current - currentTime) * 1000;
              if (speakTimeoutRef.current) clearTimeout(speakTimeoutRef.current);
              speakTimeoutRef.current = setTimeout(() => {
                setIsSpeaking(false);
                setStatusText("JARVIZ ESHITMOQDA...");
              }, Math.max(timeUntilEnd, 500));
            }
          },
          onclose: () => stopListening(),
        }
        });
        sessionRef.current = sessionPromise;
      } catch (error) {
      console.error("Xatolik:", error);
      alert("Mikrofonga ruxsat berilmadi yoki xatolik yuz berdi.");
      stopListening();
    }
  };

  const stopListening = () => {
    // Keep screen sharing (video) active — only stop audio-related resources.
    setIsListening(false); setIsSpeaking(false); setStatusText("KUTISH REJIMI");
    if (speakTimeoutRef.current) clearTimeout(speakTimeoutRef.current);
    activeSourcesRef.current.forEach(source => { try { source.stop(); } catch (e) {} });
    activeSourcesRef.current = [];
    if (processorRef.current) { processorRef.current.disconnect(); processorRef.current = null; }
    if (streamRef.current) { streamRef.current.getAudioTracks().forEach(track => track.stop()); streamRef.current = null; }
    if (audioContextRef.current) { audioContextRef.current.close(); audioContextRef.current = null; }
    if (sessionRef.current) { sessionRef.current.then((session: any) => session.close()); sessionRef.current = null; }
  };

  const toggleListen = () => {
    if (isListening) {
      // Mikrofonni kar qilish (Mute) - Miyani o'ldirmaydi, xotira saqlanadi!
      if (streamRef.current) {
        streamRef.current.getAudioTracks().forEach(track => track.enabled = false);
      }
      setIsListening(false);
      setStatusText("KUTISH REJIMI");
    } else {
      // Mikrofonni yoqish (Unmute) yoki birinchi marta ishga tushirish
      // Mark that user allowed audio and start capture
      allowAudioRef.current = true;
      if (!sessionRef.current) {
        startListening(); // will open AI live session and respect allowAudioRef
      }
      try {
        startAudioCapture();
        setIsListening(true);
        setStatusText("JARVIZ ESHITMOQDA...");
      } catch (err) {
        console.warn('toggleListen: startAudioCapture error', err);
      }
    }
  };
  const ringColor = isSpeaking ? 'border-cyan-400' : isListening ? 'border-blue-600' : 'border-gray-800';
  const shadowColor = isSpeaking ? 'shadow-[0_0_50px_rgba(34,211,238,0.6)]' : isListening ? 'shadow-[0_0_50px_rgba(37,99,235,0.5)]' : '';
  const coreColor = isSpeaking ? 'bg-cyan-400 shadow-[0_0_60px_rgba(34,211,238,1)]' : isListening ? 'bg-blue-500 shadow-[0_0_60px_rgba(37,99,235,0.8)]' : 'bg-gray-900';

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white font-sans relative overflow-hidden">
      {backendOnline === false && (
        <div style={{position: 'absolute', top: 12, left: 12, zIndex: 2000, background: 'rgba(220,20,60,0.9)', color: '#fff', padding: '8px 12px', borderRadius: 8}}>
          {_t('backend_offline')}
        </div>
      )}
      <style>{`.jarviz-player:active iframe { pointer-events: none; }`}</style>
      {/* --- CHAP TEPA BURCHAKDAGI SOZLAMALAR MENYUSI --- */}
        <div className="absolute top-6 left-6 z-50">
          <button 
            onClick={() => setShowMenu(!showMenu)} 
            className="text-4xl text-cyan-400 hover:text-cyan-300 transition-colors drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]"
          >
            ⚙️
          </button>
          
          {showMenu && (
            <div className="absolute top-14 left-0 bg-gray-900/90 backdrop-blur-md border border-cyan-500/50 p-2 rounded-xl shadow-[0_0_20px_rgba(34,211,238,0.3)] w-56 flex flex-col gap-2">
              <button 
                onClick={() => { setCurrentView('main'); setShowMenu(false); }}
                className={`text-left px-4 py-3 rounded-lg transition-colors ${currentView === 'main' ? 'bg-cyan-500/30 text-cyan-300 font-bold' : 'text-gray-300 hover:bg-gray-800'}`}
              >
                🔵 Asosiy oyna
              </button>
              {/* Chat view removed per user request */}
              <button
                onClick={() => { setShowSettings(true); setShowMenu(false); }}
                className={`text-left px-4 py-3 rounded-lg transition-colors text-gray-300 hover:bg-gray-800`}
              >
                ⚙️ API Sozlamalari
              </button>
            </div>
          )}
        </div>
        {/* --- 4-G'OYA: KIBER-TO'R (CYBER GRID) --- */}
            <div className="absolute inset-0 cyber-grid pointer-events-none"></div>

            {/* --- 3-G'OYA: GOLOGRAMMA RAMKALARI (CORNERS) --- */}
            <div className="absolute top-4 left-4 w-16 h-16 border-t-4 border-l-4 border-cyan-500/30 rounded-tl-lg pointer-events-none"></div>
            <div className="absolute top-4 right-4 w-16 h-16 border-t-4 border-r-4 border-cyan-500/30 rounded-tr-lg pointer-events-none"></div>
            <div className="absolute bottom-4 left-4 w-16 h-16 border-b-4 border-l-4 border-cyan-500/30 rounded-bl-lg pointer-events-none"></div>
            <div className="absolute bottom-4 right-4 w-16 h-16 border-b-4 border-r-4 border-cyan-500/30 rounded-br-lg pointer-events-none"></div>

            {/* --- 1-G'OYA: CHAP PANEL (SYSTEM DIAGNOSTICS) --- */}
            <div className="absolute left-4 sm:left-10 top-1/3 hidden md:flex flex-col gap-6 w-48 pointer-events-none">
              <div>
                <div className="flex justify-between text-cyan-400 text-xs font-mono mb-1"><span>SYS.CORE</span><span>88%</span></div>
                <div className="w-full h-1 bg-gray-800 rounded-full overflow-hidden"><div className="h-full bg-cyan-400 animate-bar"></div></div>
              </div>
              <div>
                <div className="flex justify-between text-blue-400 text-xs font-mono mb-1"><span>MEM.ALLOC</span><span>45%</span></div>
                <div className="w-full h-1 bg-gray-800 rounded-full overflow-hidden"><div className="h-full bg-blue-400 animate-bar-fast"></div></div>
              </div>
              <div>
                <div className="flex justify-between text-teal-400 text-xs font-mono mb-1"><span>NET.UPLINK</span><span>STABLE</span></div>
                <div className="w-full h-1 bg-gray-800 rounded-full overflow-hidden"><div className="h-full bg-teal-400 w-full animate-pulse"></div></div>
              </div>
            </div>

            {/* --- 2-G'OYA: O'NG PANEL (MATRIX LOGS) --- */}
            <div className="absolute right-4 sm:right-10 top-1/3 hidden md:flex flex-col w-56 h-32 overflow-hidden pointer-events-none border-l border-cyan-500/20 pl-4">
              <div className="text-cyan-500/60 text-xs font-mono flex flex-col gap-2 relative h-full">
                <div className="absolute w-full terminal-log">&gt; Tizim tekshirilmoqda...<br/>&gt; Neyron tarmoq faol.<br/>&gt; Ovozli modul: ON</div>
                <div className="absolute w-full terminal-log">&gt; Ma'lumotlar bazasi...<br/>&gt; Sinxronizatsiya: 100%<br/>&gt; JARVIS tayyor.</div>
              </div>
            </div>
    {/* --- JARVIZ MUSIC PLAYER --- */}
     {localSongs.length > 0 && currentSongIndex !== -1 && (
        <div className="absolute top-10 right-10 bg-gray-900/90 backdrop-blur-md border border-cyan-500/50 p-4 rounded-xl shadow-[0_0_20px_rgba(34,211,238,0.3)] w-80 z-50 text-white">
          
          {/* Tepa qism: Sarlavha, Playlist (3 chiziq) va Yopish (X) tugmalari */}
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-cyan-400 font-bold flex items-center gap-2">
              <span className="animate-pulse">🎵</span> JARVIZ PLAYER
            </h3>
            <div className="flex gap-4 text-xl">
              <button onClick={() => setShowPlaylist(!showPlaylist)} className="hover:text-cyan-400 transition-colors">
                ☰
              </button>
              <button onClick={() => { setCurrentSongIndex(-1); localAudioRef.current?.pause(); }} className="hover:text-red-500 transition-colors">
                ❌
              </button>
            </div>
          </div>

          {/* Playlist Menyusi (Ochiladigan ro'yxat) */}
          {showPlaylist && (
            <div className="absolute top-14 right-4 bg-gray-800 border border-cyan-500/30 p-2 rounded-lg max-h-60 overflow-y-auto w-72 z-50 shadow-xl custom-scrollbar">
              {localSongs.map((song, idx) => (
                <div 
                  key={idx} 
                  onClick={() => { setCurrentSongIndex(idx); setShowPlaylist(false); }} 
                  className={`cursor-pointer p-2 text-sm rounded hover:bg-gray-700 transition-colors ${currentSongIndex === idx ? 'text-cyan-400 bg-gray-700/50 font-bold' : 'text-gray-300'}`}
                >
                  {idx + 1}. {song.replace('.mp3', '')}
                </div>
              ))}
            </div>
          )}

          {/* Hozirgi qo'shiq nomi */}
          <div className="text-sm mb-4 truncate text-center font-medium text-gray-200">
            {currentSongIndex + 1}. {localSongs[currentSongIndex]?.replace('.mp3', '')}
          </div>

          {/* Boshqaruv tugmalari (Rejim, Orqaga, Play/Pause, Oldinga) */}
          <div className="flex justify-between items-center mb-4 px-2">
            <button onClick={togglePlayMode} className="text-xl hover:text-cyan-400 transition-colors" title="Rejimni o'zgartirish">
              {playMode === 'sequential' ? '🔁' : playMode === 'repeat-one' ? '🔂' : '🔀'}
            </button>
            <button onClick={playPrev} className="text-3xl hover:text-cyan-400 transition-colors">⏮</button>
            
            <button onClick={() => {
              if (localAudioRef.current) {
                if (localAudioRef.current.paused) localAudioRef.current.play();
                else localAudioRef.current.pause();
              }
            }} className="text-4xl text-cyan-400 hover:text-cyan-300 transition-colors drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]">
              {localAudioRef.current && !localAudioRef.current.paused ? '⏸' : '▶'}
            </button>

            <button onClick={playNext} className="text-3xl hover:text-cyan-400 transition-colors">⏭</button>
          </div>

          {/* Ovoz va Vaqtni ko'rsatuvchi standart Audio element */}
          <audio
            ref={localAudioRef}crossOrigin="anonymous"
            src={`http://localhost:3001/music/${localSongs[currentSongIndex]}`}
            onEnded={playNext}
            autoPlay
            controls
            className="w-full h-10 rounded-md opacity-80"
          />
        </div>
      )}

{/* --- HAQIQIY CANVAS 3D SHAR VA NEYRON TO'LQINLAR --- */}
            <div id="jarvis-container" data-speaking={isSpeaking ? 'true' : 'false'} className="relative flex items-center justify-center w-[350px] h-[350px] sm:w-[600px] sm:h-[600px] my-10">
              <canvas id="jarvis-canvas" width="600" height="600" className="absolute z-0 w-full h-full max-w-[600px] max-h-[600px]"></canvas>
              <h1 className="text-4xl sm:text-5xl m-0 p-0 glitch-text">J.A.R.V.I.S.</h1>
            </div>
{/* --- IXCHAM VA KO'P NOTALI VISUALIZER (32 ta) --- */}
            <div className="absolute bottom-24 w-full flex items-end justify-center gap-[3px] h-24 pointer-events-none opacity-80" id="audio-visualizer">
              {Array.from({ length: 32 }).map((_, i) => (
                <div key={i} className="w-1 sm:w-1.5 bg-cyan-500 rounded-t-sm transition-all duration-75" style={{ height: '4px' }}></div>
              ))}
            </div>
      <p className={`absolute bottom-32 text-xl tracking-widest transition-colors duration-500 ${isSpeaking ? 'text-cyan-400' : isListening ? 'text-blue-400 animate-pulse' : 'text-gray-700'}`}>
        {statusText}
      </p>

      <button onClick={toggleListen} className={`absolute bottom-10 left-10 p-6 rounded-full transition-all duration-500 z-20 ${isListening ? 'bg-red-600 shadow-[0_0_30px_rgba(220,38,38,0.8)] hover:bg-red-500' : 'bg-gray-800 shadow-[0_0_20px_rgba(0,0,0,0.5)] hover:bg-gray-700'}`}>
        {isListening ? <MicOff size={36} color="white" /> : <Mic size={36} color="#60A5FA" />}
      </button>
      {/* --- EKRAN ULASHISH TUGMASI --- */}
<button 
  onClick={() => { /* screen sharing disabled */ }} 
  disabled={true}
  className={`absolute bottom-10 left-36 p-6 rounded-full transition-all duration-500 z-20 bg-gray-700 opacity-50 cursor-not-allowed`}
  title={"Ekran ulashish (o'chirilgan)"}
>
  {"🖥️ DISABLED"}
</button>

   
   {/* --- TELEGRAM LOGIN MODAL --- */}
            {showTelegramLogin && (
              <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
                <div className="bg-[#090b10] border border-cyan-500/30 p-6 rounded-xl max-w-sm w-full shadow-[0_0_20px_rgba(6,182,212,0.2)]">
                  <h2 className="text-xl font-bold text-cyan-400 mb-4 tracking-wider">TELEGRAMGA ULANISH</h2>
                  
                  {tgStep === 'phone' ? (
                    <>
                      <p className="text-cyan-100/70 mb-4 text-sm">Telefon raqamingizni xalqaro formatda kiriting:</p>
                      <input 
                        type="text" 
                        value={tgPhone} 
                        onChange={(e) => setTgPhone(e.target.value)} 
                        placeholder="+998901234567" 
                        className="w-full bg-black/50 border border-cyan-900 rounded p-3 text-cyan-100 mb-4 focus:border-cyan-500 outline-none"
                      />
                    </>
                  ) : (
                    <>
                      <p className="text-cyan-100/70 mb-4 text-sm">Telegramdan kelgan 5 xonali tasdiqlash kodini kiriting:</p>
                      <input 
                        type="text" 
                        value={tgCode} 
                        onChange={(e) => setTgCode(e.target.value)} 
                        placeholder="12345" 
                        className="w-full bg-black/50 border border-cyan-900 rounded p-3 text-cyan-100 mb-4 focus:border-cyan-500 outline-none"
                      />
                    </>
                  )}

                  <div className="flex justify-end gap-3 mt-2">
                    <button 
                      onClick={() => setShowTelegramLogin(false)} 
                      className="px-4 py-2 rounded bg-red-900/30 text-red-400 hover:bg-red-900/50 border border-red-900/50 transition-all font-bold"
                    >
                      BEKOR QILISH
                    </button>
                    <button 
                      onClick={handleTelegramLogin} 
                      className="px-4 py-2 rounded bg-cyan-900/50 text-cyan-400 hover:bg-cyan-800/60 border border-cyan-700/50 transition-all font-bold"
                    >
                      {tgStep === 'phone' ? 'KODNI OLISH' : 'TASDIQLASH'}
                    </button>
                  </div>
                </div>
              </div>
            )}
      {/* --- TELEGRAM LOGIN MODAL TUGADI --- */}
    {/* Settings modal (API keys) */}
    <SettingsModal open={showSettings} onClose={() => setShowSettings(false)} onChange={() => { /* noop for now */ }} />
        {/* Chat removed by user request */}
      </div>
  );
}