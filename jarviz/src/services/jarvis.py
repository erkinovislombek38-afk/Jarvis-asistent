import speech_recognition as sr
import pyttsx3
import os
import pyautogui
import time
import urllib.parse
from datetime import datetime

# 1. Ovozli javob
engine = pyttsx3.init()
engine.setProperty('rate', 180) 

def gapir(matn):
    print(f"\n[JARVIS]: {matn}")
    engine.say(matn)
    engine.runAndWait()

# 2. Eshitish (Sabrli va uzoqroq tinglaydigan)
def eshit():
    r = sr.Recognizer()
    with sr.Microphone() as source:
        # Shovqinni tozalash
        r.adjust_for_ambient_noise(source, duration=1)
        print("\n>>> Sizni diqqat bilan eshityapman (Gapiravering)...")
        try:
            # 15 soniyagacha gapirishingizni kutadi
            audio = r.listen(source, timeout=10, phrase_time_limit=15)
            matn = r.recognize_google(audio, language="uz-UZ")
            print(f">>> Men eshitdim: {matn}")
            return matn.lower()
        except:
            # Hech narsa eshitilmasa, jim turadi
            return ""

# 3. Asosiy dastur
os.system("cls")
gapir("Jarvis v3.5 tayyor. Endi men sizni uzoqroq tinglayman.")

while True:
    buyruq = eshit()
    
    if buyruq == "":
        continue

    if "soat" in buyruq:
        vaqt = datetime.now().strftime("%H:%M")
        gapir(f"Hozir soat {vaqt}")
    
    elif "chiqish" in buyruq or "yop" in buyruq:
        gapir("Xayr, dam oling!")
        break

    else:
        # YouTube qidiruv (Manzilni toshdek mustahkam yasash)
        qidiruv = buyruq.replace("jarvis", "").replace("qo'y", "").replace("top", "").strip()
        
        if qidiruv:
            gapir(f"Tushunarlu, YouTube'dan '{qidiruv}' qidirilmoqda...")
            query = urllib.parse.quote(qidiruv)
            
            # MANA BU YERDA SLASH (/) VA QIDIRUV BUYRUG'I ANIQ QO'SHILDI
            base_url = "https://www.youtube.com"
            full_url = base_url + query
            
            # Windows orqali brauzerni ochish
            os.system(f'start "" "{full_url}"')
            
            # Sayt yuklanishini kutamiz
            time.sleep(8)
            
            # Birinchi videoni qo'yish (Enter)
            pyautogui.press('enter') 
        else:
            # Hech narsa tushunmasa, qayta so'raydi
            pass
