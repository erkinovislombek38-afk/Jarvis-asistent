import screenshot from 'screenshot-desktop'; // Buni boshqa importlar yoniga qo'sh
import express from 'express';
import { exec } from 'child_process';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import ks from 'node-key-sender';

// Jarviz yozayotganini to'xtatish uchun maxsus o'zgaruvchi
let isTyping = false;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
app.use(cors());
app.use(express.json());
// Simple request logger to help debug frontend <-> backend connectivity
app.use((req, res, next) => {
    console.log(`[SERVER] ${new Date().toISOString()} ${req.method} ${req.url}`);
    if (Object.keys(req.body || {}).length) console.log('[SERVER] body:', req.body);
    next();
});
// --- MUSIQA PAPKASINI ULASH ---
const musicFolder = path.join(__dirname, 'music');
if (!fs.existsSync(musicFolder)) fs.mkdirSync(musicFolder);
app.use('/music', express.static(musicFolder));

app.get('/api/songs', (req, res) => {
    try {
        const files = fs.readdirSync(musicFolder);
        const songs = files.filter(f => f.endsWith('.mp3') || f.endsWith('.wav'));
        res.json({ songs });
    } catch (e) {
        res.json({ songs: [] });
    }
});
// --- EKRANNI RASMGA OLISH API ---
app.get('/api/screenshot', async (req, res) => {
    try {
        const img = await screenshot({ format: 'jpg' });
        const base64Image = img.toString('base64');
        res.json({ success: true, image: `data:image/jpeg;base64,${base64Image}` });
    } catch (err) {
        console.error("Screenshot xatosi:", err);
        res.status(500).json({ success: false, error: "Screenshot olishda xato" });
    }
});
// ==========================================
// WORD DASTURINI BOSHQARISH UCHUN KODLAR (node-key-sender)
// ==========================================
// 1. Word dasturini ochish (Oq qog'oz bilan)
app.post('/api/word/open', (req, res) => {
    const vbs = `
Set WshShell = WScript.CreateObject("WScript.Shell")
WshShell.Run "winword"
WScript.Sleep 3500
WshShell.SendKeys "{ENTER}"
    `;
    runVBS(vbs);
    res.json({ success: true });
});

// 2. Wordga matn yozish (Uzun matnlar va Enter'larni tushunadi)
app.post('/api/word/type', (req, res) => {
    const { text } = req.body;
    const isMath = text.includes('\\') || text.includes('^') || text.includes('_');
    
    let safeText = text
        .replace(/\\/g, "\\\\")
        .replace(/\{/g, "{{}")
        .replace(/\}/g, "{}}")
        .replace(/\+/g, "{+}")
        .replace(/\^/g, "{^}")
        .replace(/%/g, "{%}")
        .replace(/~/g, "{~}")
        .replace(/\(/g, "{(}")
        .replace(/\)/g, "{)}")
        .replace(/\[/g, "{[}")
        .replace(/\]/g, "{]}")
        .replace(/"/g, '""')
        .replace(/\n/g, "{ENTER}"); // Katta matnlardagi abzaslarni tushunishi uchun

   let keysToSend = isMath ? `%{=}${safeText}{ENTER}` : `${safeText} `;

    const vbs = `
Set WshShell = WScript.CreateObject("WScript.Shell")
WshShell.AppActivate "Document"
WScript.Sleep 500
WshShell.SendKeys "${keysToSend}"
    `;
    runVBS(vbs);
    res.json({ success: true });
});

// 3. O'chirib yuborish (Ctrl + A va Delete)
app.post('/api/word/clear', (req, res) => {
    const vbs = `
Set WshShell = WScript.CreateObject("WScript.Shell")
WshShell.AppActivate "Document"
WScript.Sleep 500
WshShell.SendKeys "^a"
WScript.Sleep 200
WshShell.SendKeys "{DELETE}"
    `;
    runVBS(vbs);
    res.json({ success: true });
});

// 4. Yangi fayl ochish (Ctrl + N)
app.post('/api/word/newpage', (req, res) => {
    const vbs = `
Set WshShell = WScript.CreateObject("WScript.Shell")
WshShell.AppActivate "Document"
WScript.Sleep 500
WshShell.SendKeys "^n"
    `;
    runVBS(vbs);
    res.json({ success: true });
});

// 5. SAQLASH (Ctrl + S) - YANGI QO'SHILDI
app.post('/api/word/save', (req, res) => {
    const vbs = `
Set WshShell = WScript.CreateObject("WScript.Shell")
WshShell.AppActivate "Document"
WScript.Sleep 500
WshShell.SendKeys "^s"
    `;
    runVBS(vbs);
    res.json({ success: true });
});

// 6. YOPISH (Alt + F4) - YANGI QO'SHILDI
app.post('/api/word/close', (req, res) => {
    const vbs = `
Set WshShell = WScript.CreateObject("WScript.Shell")
WshShell.AppActivate "Document"
WScript.Sleep 500
WshShell.SendKeys "%{F4}"
    `;
    runVBS(vbs);
    res.json({ success: true });
});

// 7. Yozishni to'xtatish
app.post('/api/word/stop', (req, res) => {
    res.json({ success: true });
});
// ==========================================
// ------------------------------
function runVBS(script) {
    const filename = 'temp_ghost_' + Date.now() + '.vbs';
    try {
        fs.writeFileSync(filename, script);
        console.log('[SERVER] Running VBS:', filename);
        exec(`cscript //nologo ${filename}`, (err, stdout, stderr) => {
            if (err) console.error("VBS xatosi:", err);
            if (stdout) console.log('[VBS stdout]', stdout.toString());
            if (stderr) console.error('[VBS stderr]', stderr.toString());
            try { fs.unlinkSync(filename); } catch(e) { console.warn('Could not remove temp vbs', e); }
        });
    } catch (e) {
        console.error('[SERVER] runVBS exception', e);
    }
}

app.post('/command', (req, res) => {
    const { type, payload } = req.body;

   // 1. TELEGRAMDAN XABAR YUBORISH
    if (type === 'telegram_msg') {
        const { contact, message, chatType } = payload;
        const safeContact = contact.replace(/"/g, "");
        const safeMessage = message.replace(/"/g, "").replace(/\n/g, ' ');

        // Chat turiga qarab papkani tanlaymiz (Sizning Telegramingizga moslangan!)
        let folderKey = "^1"; // Default: Barcha chatlar
        if (chatType === 'shaxsiy' || chatType === 'bot') folderKey = "^2"; // Shaxsiy papka
        if (chatType === 'guruh') folderKey = "^3"; // Gruppalar papkasi
        if (chatType === 'kanal') folderKey = "^4"; // Channels papkasi

        const vbs = `
Set WshShell = WScript.CreateObject("WScript.Shell")
WshShell.Run "tg://"
WScript.Sleep 2000
WshShell.AppActivate "Telegram"
WScript.Sleep 1000

' 1. Oldingi qidiruvlarni tozalash
WshShell.SendKeys "{ESC}"
WScript.Sleep 200
WshShell.SendKeys "{ESC}"
WScript.Sleep 500

' 2. KERAKLI PAPKAGA O'TISH (Lichka, Guruh yoki Kanal)
WshShell.SendKeys "${folderKey}"
WScript.Sleep 500

' 3. Qidiruvni ochish
WshShell.SendKeys "^f"
WScript.Sleep 1000

' 4. Kontaktni yozish
WshShell.SendKeys "${safeContact}"

' 5. Telegram qidirib topishi uchun KUTAMIZ
WScript.Sleep 4000

' 6. Topilgan kontaktga kirish (Enter)
WshShell.SendKeys "~"

' 7. Chat ochilishini kutish
WScript.Sleep 2000

' 8. Xabarni yozish
WshShell.SendKeys "${safeMessage}"
WScript.Sleep 1000

' 9. Xabarni jo'natish
WshShell.SendKeys "~"

' 10. Qaytib "Barcha chatlar" papkasiga o'tib qo'yish
WScript.Sleep 500
WshShell.SendKeys "^1"
        `;
        runVBS(vbs);
        res.json({ success: true });
    }
    // 2. SHUNCHAKI TELEGRAMNI OCHISH
    else if (type === 'open_telegram') {
        exec('start tg://');
        res.json({ success: true });
    }
    // 3. TELEGRAMNI YOPISH
    else if (type === 'close_telegram') {
        const vbs = `
Set WshShell = WScript.CreateObject("WScript.Shell")
WshShell.AppActivate "Telegram"
WScript.Sleep 500
WshShell.SendKeys "%{F4}"
        `;
        runVBS(vbs);
        res.json({ success: true });
    }
    // 4. YOUTUBE QIDIRISH VA QO'YISH (Orqa fonda qidirib, to'g'ridan-to'g'ri videoni ochish)
    else if (type === 'youtube_search') {
        const { query } = payload;
        const encodedQuery = encodeURIComponent(query);
        
        // 1. Orqa fonda YouTube'dan qidiramiz va birinchi video linkini topamiz
        fetch(`https://www.youtube.com/results?search_query=${encodedQuery}`)
            .then(response => response.text())
            .then(html => {
                // HTML ichidan birinchi videoning ID sini qirqib olamiz
                const match = html.match(/\/watch\?v=([a-zA-Z0-9_-]{11})/);
                
                if (match) {
                    const videoUrl = `https://www.youtube.com${match[0]}`;
                    
                    // 2. Topilgan aniq videoni brauzerga beramiz
                    const vbs = `
Set WshShell = WScript.CreateObject("WScript.Shell")

If WshShell.AppActivate("YouTube") Then
    ' Agar YouTube ochiq bo'lsa, manzil qatoriga (Ctrl+L) yangi videoni yozamiz
    WScript.Sleep 500
    WshShell.SendKeys "^l"
    WScript.Sleep 300
    WshShell.SendKeys "${videoUrl}"
    WScript.Sleep 300
    WshShell.SendKeys "~"
Else
    ' Agar ochiq bo'lmasa, to'g'ridan-to'g'ri videoni ochamiz
    WshShell.Run "${videoUrl}"
End If
                    `;
                    runVBS(vbs);
                    res.json({ success: true });
                } else {
                    res.json({ success: false, error: "Video topilmadi" });
                }
            })
            .catch(err => {
                res.json({ success: false, error: err.message });
            });
    }
   else if (type === 'search_google') {
        const { exec } = require('child_process');
        const query = payload.query || "hi"; 
        const url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
        exec(`start chrome "${url}"`, (err) => {
            if(err) exec(`start "" "${url}"`); 
        });
        res.json({ success: true });
    }
    else if (type === 'close_browser') {
        const { exec } = require('child_process');
        exec(`taskkill /F /IM chrome.exe`, (err) => {
            if(err) console.error("Brauzer topilmadi yoki allaqachon yopiq.");
        });
        res.json({ success: true });
    }
    // 5. YOUTUBE MEDIA BOSHQARUVI (Play, Pause, Next, Close)
    else if (type === 'youtube_control') {
        const { action } = payload;
        let keys = "";
        
        // YouTube klaviatura sirlari:
        if (action === 'pause' || action === 'play') keys = "k"; // K harfi play/pause qiladi
        else if (action === 'next') keys = "+n"; // Shift + N keyingi videoga o'tkazadi
        else if (action === 'close') keys = "^w"; // Ctrl + W oynani yopadi
        
        const vbs = `
Set WshShell = WScript.CreateObject("WScript.Shell")
' YouTube oynasini topib, faollashtiramiz
WshShell.AppActivate "YouTube"
WScript.Sleep 500
WshShell.SendKeys "${keys}"
        `;
        runVBS(vbs);
        res.json({ success: true });
    }
    else {
        res.status(400).json({ error: "Noma'lum buyruq" });
    }
});

const PORT = 3001;
app.listen(PORT, () => {
    console.log("✅ JARVIZ MIYASI (Server) 3001-portda ishga tushdi!");
    console.log("✅ Telegram Agent rejimi 100% tayyor...");
});