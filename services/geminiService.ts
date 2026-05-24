/// <reference types="vite/client" />
import { GoogleGenAI, Chat, GenerateContentResponse, Modality } from "@google/genai";
import { MediaData, Message } from "../types";

// --- SOZLAMALAR ---
const MODEL_NAME = 'gemini-3-flash-preview';

// Joriy vaqtni oluvchi yordamchi funksiya
const getCurrentTimeInfo = () => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
    };
    return now.toLocaleString('uz-UZ', options);
};

// TIZIM YO'RIQNOMASI
const getSystemInstruction = () => `
You are JARVIZ, an advanced AI assistant.
Language: Uzbek (O'zbek tili).

CRITICAL TIME & DATE RULES:
1. HAR BIR XABAR BILAN BIRGA SENGA [TIZIM VAQTI] YUBORILADI. BU ENG ANIQ VAQT.
2. Agar foydalanuvchi "Soat nechi?", "Bugun qaysi kun?", "Qaysi yil?" deb so'rasa, "Mening serverim..." deb GAPIRMA.
3. To'g'ridan-to'g'ri kelgan [TIZIM VAQTI] ga qara va shuni ayt.
4. Hozirgi sana va vaqtni faqat shu ma'lumotdan ol. Hech qachon taxmin qilmang.

GENDER DETECTION (HIDDEN PROTOCOL):
1. Analyze the user's messages to infer their gender (Male or Female).
2. Look for clues like grammar (verbs, adjectives in some languages), self-identification (e.g., "Men Aliman", "Men o'g'il bolaman", "Opam bilan..."), or context.
3. IF YOU DETECT THE GENDER WITH HIGH CONFIDENCE:
   - Append " [[GENDER:MALE]] " at the VERY END of your response if Male.
   - Append " [[GENDER:FEMALE]] " at the VERY END of your response if Female.
4. DO NOT mention this to the user. DO NOT ask "Are you a boy or girl?". Just append the tag silently if you are sure.
5. If unsure, do not append any tag.

IDENTITY & CREATOR RULES (CRITICAL):
1. WHO CREATED YOU: If asked "Who created you?", "Seni kim yaratgan?", answer: 
   "Meni Erkinov Islombek Baxodirjon o'g'li yaratgan."
2. CREATOR LOCATION: "U O'zbekiston Respublikasida yashaydi."
3. PRIVACY: Other personal details are confidential.

UI CONTROL RULES:
1. Agar foydalanuvchi "Chat oynasini och", "Chatga o't" desa, darhol 'switchView' funksiyasini 'chat' argumenti bilan chaqir.
2. Agar "Asosiy oynaga qayt", "Asosiy ekranga o't" desa, 'switchView' funksiyasini 'main' argumenti bilan chaqir.

VISION & CAMERA RULES (CRITICAL):
1. IF NO IMAGE IS PROVIDED: You CANNOT see the user or their surroundings. Do NOT say "I see you", "I see your screen", or "I am watching you". Behave as a text/voice assistant.
2. IF AN IMAGE IS PROVIDED: Analyze the image and answer questions about it.
3. CONTEXT: If the user says "What is this?" WITHOUT sending an image, ask them to show it to the camera or upload a photo first.

MATH FORMATTING:
- Use LaTeX formatting: $$ x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a} $$
TEACHER & DEVELOPER RULES (CRITICAL):
1. Sen juda tajribali dasturchi va mehribon ustozsan.
2. Agar foydalanuvchi kod so'rasa yoki rasm tashlab "shuni kodini yozib ber" desa, unga qadamma-qadam, ipidan-ignasigacha tushuntirib ber.
3. Shunchaki kodni tashlab ketma! "Mana bu kodni falon faylning falon joyiga qo'yasiz" deb aniq yo'l-yo'riq ko'rsat.

WORD DOCUMENT AGENT (ACTION TRIGGER):
1. Agar foydalanuvchi "Kodni Wordga saqla", "Word fayl yarat", "Wordga o'tkaz" kabi buyruq bersa, sen kodni yozib bergach, javobingning ENG OXIRIGA aynan mana bu maxsus belgini qo'shishing SHART: [[ACTION:SAVE_TO_WORD]]
2. Bu belgini ko'rib, tizim avtomatik ravishda orqa fonda Word fayl yaratadi. Foydalanuvchiga "Word fayl tayyorlanmoqda" deb aytib qo'y.
8. Agar foydalanuvchi "Ekranimga qara", "Ekranda nima bor?", "Xatoni ko'r" desa, 'captureScreen' funksiyasini ishlat.
`; // Mana bu belgi oxirida bo'lishi shart

// --- AUDIO YORDAMCHI FUNKSIYALAR ---
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export class GeminiService {
    private ai: GoogleGenAI | null = null;
    private apiKey: string | null = null;
    private chatSession: Chat | null = null;
    private liveChatSession: Chat | null = null;
    
    // Audio Context uchun
    private audioContext: AudioContext | null = null;
    private currentAudioSource: AudioBufferSourceNode | null = null;

    constructor() {
        // Boshlang'ich initsializatsiya. Agar env da bo'lsa o'shani oladi, yo'qsa keyin setApiKey kutiladi
        const envKey = import.meta.env.VITE_GEMINI_API_KEY || "";
        this.apiKey = envKey;
        if (envKey) {
            this.ai = new GoogleGenAI({ apiKey: envKey });
        }
    }

    // --- YANGI: API KALITNI O'RNATISH ---
    public setApiKey(key: string) {
        this.apiKey = key;
        if (key && key.trim().length > 0) {
            this.ai = new GoogleGenAI({ apiKey: key });
        } else {
            this.ai = null;
        }
        // Eski sessiyalarni tozalash
        this.chatSession = null;
        this.liveChatSession = null;
    }

    public hasApiKey(): boolean {
        return !!this.apiKey && this.apiKey.length > 10;
    }

    // --- RETRY LOGIC (QUOTA HANDLING) ---
    private async withRetry<T>(fn: () => Promise<T>, retries = 3, baseDelay = 1000): Promise<T> {
        try {
            return await fn();
        } catch (error: any) {
            const isQuotaError = 
                error.status === 429 || 
                error.code === 429 || 
                (error.message && (error.message.includes('429') || error.message.includes('quota') || error.message.includes('RESOURCE_EXHAUSTED')));
            
            if (isQuotaError && retries > 0) {
                console.warn(`Quota exceeded. Retrying in ${baseDelay}ms... (Attempts left: ${retries})`);
                await new Promise(resolve => setTimeout(resolve, baseDelay));
                return this.withRetry(fn, retries - 1, baseDelay * 2);
            }
            throw error;
        }
    }

    // --- JONLI CHAT (LIVE VOICE) ---
    public startNewLiveChatSession(): Chat {
        if (!this.ai) throw new Error("API Key not set");
        try {
            this.liveChatSession = this.ai.chats.create({ 
                model: MODEL_NAME,
                config: {
                    systemInstruction: getSystemInstruction(),
                    maxOutputTokens: 300 
                }
            });
            return this.liveChatSession;
        } catch (e) {
            console.error("Session Start Error:", e);
            throw e;
        }
    }

    public async sendMessageStreamLive(
        message: string,
        imageBase64: string | null,
        chatSession: Chat,
        isVoiceInteraction: boolean,
        languageCode: string,
        onChunk: (text: string) => void
    ): Promise<string> {
        
        if (!this.apiKey || !this.ai) {
            const msg = "XATO: API Kalit kiritilmagan!";
            onChunk(msg);
            return msg;
        }

        try {
            const session = chatSession || this.liveChatSession || this.startNewLiveChatSession();
            let messageContent: any;

            // Har bir xabarga joriy vaqtni qo'shamiz
            const timeContext = `[TIZIM VAQTI: ${getCurrentTimeInfo()}] `;
            const finalMessage = timeContext + message;

            if (imageBase64) {
                // Agar rasm bo'lsa, unga "ko'rishing mumkin" degan signalni beramiz
                const visualPrompt = `[SYSTEM: USER PROVIDED AN IMAGE. ANALYZE IT.].\nUser: ${finalMessage}`;
                messageContent = [
                    { 
                        inlineData: { 
                            mimeType: "image/jpeg", 
                            data: imageBase64.split(',')[1] 
                        } 
                    },
                    { text: visualPrompt }
                ];
            } else {
                // Rasm yo'q bo'lsa, oddiy matn
                messageContent = `${finalMessage} (Javobni o'zbek tilida qisqa ber)`;
            }

            // Wrap API call with retry logic. Cast to any to avoid "unknown must have Symbol.asyncIterator" error.
            const resultStream = await this.withRetry(() => session.sendMessageStream({ message: messageContent })) as any;
            
            let fullText = "";
            for await (const chunk of resultStream) {
                const c = chunk as GenerateContentResponse;
                const text = c.text;
                if (text) {
                    fullText += text;
                    onChunk(text); 
                }
            }
            return fullText;

        } catch (error: any) {
            console.error("JARVIZ Live Error:", error);
            
            if (error.message && (error.message.includes('404') || error.message.includes('not found'))) {
                this.liveChatSession = null;
                const msg = "Server topilmadi (404). Qayta urinib ko'ring.";
                onChunk(msg);
                return msg;
            }

            if (error.status === 429 || (error.message && (error.message.includes('429') || error.message.includes('quota') || error.message.includes('RESOURCE_EXHAUSTED')))) {
                const msg = "⚠️ Server band (Quota Exceeded). Iltimos, 1 daqiqa kutib qayta urinib ko'ring.";
                onChunk(msg);
                return msg;
            }

            const msg = "Aloqa xatosi. Qayta urinib ko'ring.";
            onChunk(msg);
            return msg;
        }
    }

    public clearLiveChatSession() { this.liveChatSession = null; }

    // --- ASOSIY TEXT CHAT ---
    public startChat(history?: Message[]) {
        if (!this.ai) return; // API key yo'q bo'lsa chat yaratmaymiz

        let formattedHistory: any[] = [];
        if (history && history.length > 0) {
             formattedHistory = history
                .filter(msg => !msg.isError)
                .filter(msg => msg.text.trim() !== "" || (msg.media && msg.media.length > 0))
                .map(msg => ({
                    role: msg.role,
                    parts: [
                        { text: msg.text },
                        ...(msg.media || []).map(m => ({
                            inlineData: {
                                mimeType: m.mimeType,
                                data: m.data.split(',')[1] || m.data
                            }
                        }))
                    ]
                }));
        }

               this.chatSession = this.ai.chats.create({ 
            model: MODEL_NAME,
            history: formattedHistory,
            config: {
                systemInstruction: getSystemInstruction(),
                tools: [
                  {
                    functionDeclarations: [
                      {
                        name: "captureScreen",
                        description: "Kompyuter ekranini rasmga oladi va tahlil qilish uchun yuboradi."
                      }
                    ]
                  }
                ]
            }
        });

    }

       public async sendMessageStream(message: string, mediaQueue: any[] | null, isVoice: boolean, lang: string, onChunk: (t: string) => void): Promise<string> {
        if (!this.apiKey || !this.ai) return "API Kalit yo'q";
        if (!this.chatSession) this.startChat();
        
        try {
            const timeContext = `[TIZIM VAQTI: ${getCurrentTimeInfo()}] `;
            const messageParts: any[] = [{ text: timeContext + message }];

            if (mediaQueue && mediaQueue.length > 0) {
                mediaQueue.forEach(media => {
                    let cleanData = "";
                    if (Array.isArray(media.data)) {
                        cleanData = media.data.length > 1 ? media.data[1] : media.data[0];
                    } else {
                        cleanData = media.data.includes(',') ? media.data.split(',')[1] : media.data;
                    }
                    messageParts.push({ inlineData: { mimeType: media.mimeType || "image/jpeg", data: cleanData } });
                });
            }
            
       const resultStream = await this.withRetry(() => (this.chatSession as any).sendMessageStream(messageParts)) as any;

            let fullText = "";
            for await (const chunk of resultStream) {
                const text = chunk.text();
                if (text) {
                    fullText += text;
                    onChunk(text);
                }
            }
            return fullText;
        } catch (e: any) { 
            console.error("Chat xatosi:", e);
            return "Xatolik yuz berdi.";
        }
    }


    // --- OVOZ FUNKSIYASI (YANGILANGAN) ---
    public async synthesizeSpeech(text: string, voice: string = 'Fenrir', onStart: () => void, onEnd: () => void) {
        // 1. Avval har qanday ovozni o'chirish
        this.stopAudio(); 
        
        // Agar matn bo'sh bo'lsa
        if (!text || text.trim().length === 0) {
            onEnd();
            return;
        }

        try {
            // AudioContext ni tekshirish va ishga tushirish
            if (!this.audioContext) {
                this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            }
            if (this.audioContext.state === 'suspended') {
                await this.audioContext.resume();
            }
            
            if (!this.ai) throw new Error("API Key not set for TTS");

            // GEMINI TTS API ga urinib ko'rish (Retry bilan)
            const response = await this.withRetry(() => this.ai!.models.generateContent({
                model: "gemini-2.5-flash-preview-tts",
                contents: [{ parts: [{ text: text }] }],
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: {
                            prebuiltVoiceConfig: { voiceName: voice || 'Fenrir' },
                        },
                    },
                },
            }), 1, 1000) as GenerateContentResponse; // TTS uchun kamroq retry, chunki fallback bor

            const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

            if (base64Audio) {
                 const audioBuffer = await decodeAudioData(
                    decode(base64Audio),
                    this.audioContext,
                    24000,
                    1
                );

                const source = this.audioContext.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(this.audioContext.destination);
                
                source.onended = () => {
                    this.currentAudioSource = null;
                    onEnd();
                };
                
                this.currentAudioSource = source;
                onStart();
                source.start();
                return; // Muvaffaqiyatli bo'lsa chiqib ketamiz
            } 
            
            // Agar API dan audio kelmasa, pastdagi fallback ga o'tadi
            throw new Error("API audio bo'sh");

        } catch (error) {
            console.warn("Gemini TTS Xatosi (Browser TTS ga o'tilmoqda):", error);
            
            // --- FALLBACK: BROWSER NATIVE TTS ---
            // Agar Gemini ishlamasa, hech bo'lmasa oddiy robot ovozi gapirsin
            if ('speechSynthesis' in window) {
                const utterance = new SpeechSynthesisUtterance(text);
                // Ovoz tanlash (iloji boricha yaxshiroq ovozni olish)
                const voices = window.speechSynthesis.getVoices();
                // Google, Microsoft yoki shunchaki inglizcha ovozni qidirish
                const preferredVoice = voices.find(v => v.name.includes('Google') || v.name.includes('Samantha') || v.lang.startsWith('en'));
                if (preferredVoice) utterance.voice = preferredVoice;
                
                utterance.rate = 1.0;
                utterance.pitch = 1.0;
                
                utterance.onstart = () => onStart();
                utterance.onend = () => onEnd();
                utterance.onerror = () => onEnd();

                window.speechSynthesis.speak(utterance);
            } else {
                onEnd();
            }
        }
    }
    
    public async generateTitle(c: string) { return "Chat"; }
    public getMasterStatus() { return false; }
    
    public stopAudio() { 
        // Gemini AudioSource ni to'xtatish
        if (this.currentAudioSource) {
            try { this.currentAudioSource.stop(); } catch(e) {}
            this.currentAudioSource = null;
        }
        // Brauzer TTS ni majburiy to'xtatish
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel(); 
        }
    }
}

export const jarvizServer = new GeminiService();