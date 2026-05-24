// SIZNING KALIT
const API_KEY = "AIzaSyATKARdA-x2x_aKwMWpzjMcLmR1aaaNvDw";

export class JarvizBrain {
    
    public async processCommand(command: string, media: any[]): Promise<string> {
        try {
            // 1. Agar rasm bo'lsa - gemini-pro-vision ishlatamiz
            // 2. Faqat matn bo'lsa - gemini-pro ishlatamiz
            
            const isVision = media && media.length > 0;
            const MODEL = isVision ? "gemini-1.5-flash" : "gemini-pro"; 
            
            // Diqqat: gemini-pro faqat matn tushunadi. 
            // Agar rasm yuborsang va u ishlamasa, flashga o'tishga majburmiz.
            // Hozircha faqat matnni sinab ko'r.

            const parts: any[] = [{ text: command }];

            if (isVision) {
                media.forEach(m => {
                    const base64Data = m.data.includes(",") ? m.data.split(',')[1] : m.data;
                    parts.push({
                        inline_data: {
                            mime_type: m.mimeType,
                            data: base64Data
                        }
                    });
                });
            }

            // SO'ROV YUBORISH
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contents: [{ parts: parts }]
                    })
                }
            );

            const data = await response.json();

            if (data.error) {
                return `Google Xatosi (${MODEL}): ${data.error.message}`;
            }

            if (data.candidates && data.candidates.length > 0) {
                return data.candidates[0].content.parts[0].text;
            } else {
                return "Javob bo'sh.";
            }

        } catch (e: any) {
            return `Tizim xatosi: ${e.message}`;
        }
    }

    public speak(text: string) {
        if (!window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "uz-UZ"; 
        u.rate = 1.1; 
        window.speechSynthesis.speak(u);
    }
}

export const jarviz = new JarvizBrain();