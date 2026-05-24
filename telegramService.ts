import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions";

const apiId = 31745691;
const apiHash = "eb5751e2454ea471f2cecf7316ed3d88";

const savedSession = localStorage.getItem("telegram_session") || "";
const stringSession = new StringSession(savedSession);

export const telegramClient = new TelegramClient(stringSession, apiId, apiHash, {
    connectionRetries: 5,
    deviceModel: "Jarviz Web",
    systemVersion: "1.0.0",
    appVersion: "1.0.0",
});

export const TelegramService = {
    async connect(phoneNumber: string, getCode: () => Promise<string>) {
        await telegramClient.start({
            phoneNumber: phoneNumber,
            password: async () => {
                const pass = prompt("Ikki bosqichli parol (agar o'rnatgan bo'lsangiz):");
                return pass || "";
            },
            phoneCode: getCode,
            onError: (err) => console.error("Telegram xatosi:", err),
        });

        const sessionString = telegramClient.session.save();
        localStorage.setItem("telegram_session", sessionString as unknown as string);
        console.log("Telegramga muvaffaqiyatli ulandi!");
    },

    async getDialogs() {
        // Agar uxlab qolgan bo'lsa, uyg'otamiz
        if (!telegramClient.connected) {
            await telegramClient.connect();
        }
        return await telegramClient.getDialogs();
    },

    async getSavedMessages() {
        // Agar uxlab qolgan bo'lsa, uyg'otamiz
        if (!telegramClient.connected) {
            await telegramClient.connect();
        }
        return await telegramClient.getMessages("me", { limit: 50 });
    },

    async downloadMedia(message: any) {
        if (!telegramClient.connected) {
            await telegramClient.connect();
        }
        return await telegramClient.downloadMedia(message, {});
    }
};