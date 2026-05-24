import React, { useState, useRef, useEffect } from 'react';
import { Send, Camera } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { jarviz } from './services/jarvizCore';

interface Message { role: 'user' | 'ai'; text: string; image?: string; }

function App() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const handleSend = async () => {
    if (!input.trim() && !image) return;
    
    const userMsg = { role: 'user' as const, text: input, image: image || undefined };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsProcessing(true);

    const media = image ? [{ mimeType: 'image/jpeg', data: image }] : [];
    const response = await jarviz.processCommand(input, media);
    
    setMessages(prev => [...prev, { role: 'ai', text: response }]);
    jarviz.speak(response);
    
    setIsProcessing(false);
    setImage(null);
  };

  const startCamera = async () => {
    setCameraOpen(true);
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    if (videoRef.current) videoRef.current.srcObject = stream;
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    setImage(canvas.toDataURL('image/jpeg'));
    
    const stream = videoRef.current.srcObject as MediaStream;
    stream?.getTracks().forEach(t => t.stop());
    setCameraOpen(false);
  };

  return (
    <div className="app-container">
      <div className="chat-area">
        {messages.length === 0 && <div className="welcome">JARVIZ TAYYOR</div>}
        
        {messages.map((m, i) => (
          <div key={i} className={`message ${m.role}`}>
            {m.image && <img src={m.image} className="msg-img" />}
            <div className="text-content"><ReactMarkdown>{m.text}</ReactMarkdown></div>
          </div>
        ))}
        {isProcessing && <div className="loading">Yozmoqda...</div>}
        <div ref={messagesEndRef} />
      </div>

      {cameraOpen && (
        <div className="camera-overlay">
          <video ref={videoRef} autoPlay playsInline muted />
          <button className="capture-btn" onClick={capturePhoto}></button>
          <button className="close-btn" onClick={() => setCameraOpen(false)}>X</button>
        </div>
      )}

      <div className="control-capsule">
        {image && <div className="preview-img"><img src={image} /><button onClick={() => setImage(null)}>x</button></div>}
        <button onClick={startCamera} className="icon-btn"><Camera size={24} /></button>
        <input 
          type="text" 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Jarvizga yozing..."
        />
        <button onClick={handleSend} className="send-btn" disabled={isProcessing}><Send size={20} /></button>
      </div>
    </div>
  );
}

export default App;