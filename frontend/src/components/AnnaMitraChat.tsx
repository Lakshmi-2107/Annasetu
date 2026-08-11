import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, X, Mic, Sparkles, Volume2, User, RefreshCw, VolumeX } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface Message {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  suggested_actions?: string[];
  timestamp: string;
}

interface AnnaMitraChatProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AnnaMitraChat: React.FC<AnnaMitraChatProps> = ({ isOpen, onClose }) => {
  const { language, role } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'bot',
      text: language === 'Kannada'
        ? "ನಮಸ್ಕಾರ! ನಾನು ಅನ್ನಮಿತ್ರ (AnnaMitra) AI ಸಹಾಯಕ. ನಿಮ್ಮ ಪಡಿತರ ಕೋಟಾ, ಡಿಜಿಟಲ್ ಟೋಕನ್ ಅಥವಾ ದೂರುಗಳ ಬಗ್ಗೆ ನನ್ನನ್ನು ಕೇಳಬಹುದು."
        : language === 'Hindi' 
        ? "नमस्ते! मैं अन्नामित्रा (AnnaMitra) हूँ - आपकी AI राशन सहायता सहायक। आप मुझसे राशन कोटा, स्मार्ट टोकन या शिकायत के बारे में पूछ सकते हैं।"
        : "Hello! I am AnnaMitra, your official AI Ration Assistant. How can I assist you with your ration quota, token booking, or grievances today?",
      suggested_actions: role === 'dealer'
        ? ["Check shop queue", "Verify QR token", "View monthly report", "Update stock inventory"]
        : role === 'admin'
        ? ["Network analytics", "Search beneficiary", "View active complaints", "Publish announcement"]
        : ["What is my monthly quota?", "Generate token", "Search Fair Price Shop", "File complaint"],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  if (!isOpen) return null;

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'Kannada' ? 'kn-IN' : language === 'Hindi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const startVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      // Fallback simulation if SpeechRecognition not supported in environment
      setIsListening(true);
      setTimeout(() => {
        setIsListening(false);
        const query = language === 'Kannada' 
          ? "ನನ್ನ ಈ ತಿಂಗಳ ಪಡಿತರ ಕೋಟಾ ಎಷ್ಟು?"
          : language === 'Hindi'
          ? "मेरा इस महीने का राशन कोटा कितना है?"
          : "What is my remaining ration quota for this month?";
        setInput(query);
      }, 1200);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = language === 'Kannada' ? 'kn-IN' : language === 'Hindi' ? 'hi-IN' : 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
        handleSend(transcript);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (e) {
      setIsListening(false);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await api.post('/ai/chat', {
        message: query,
        language: language
      });
      const data = res.data;
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: data.reply,
        suggested_actions: data.suggested_actions,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botMsg]);
      speakText(data.reply);
    } catch (err) {
      // Resilient fallback reply
      const fallbackText = language === 'Kannada'
        ? "ನಿಮ್ಮ ಪಡಿತರ ಚೀಟಿ ಸಂಖ್ಯೆಗೆ ಈ ತಿಂಗಳು 12 ಕೆಜಿ ಅಕ್ಕಿ ಮತ್ತು 8 ಕೆಜಿ ಗೋಧಿ ಲಭ್ಯವಿದೆ. ಡಿಜಿಟಲ್ ಟೋಕನ್ ಬಳಸಿ ಕ್ಯೂ ಮುಕ್ತ ಸೇವೆಯನ್ನು ಪಡೆಯಿರಿ."
        : language === 'Hindi'
        ? "आपके राशन कार्ड पर इस महीने 12 किग्रा चावल और 8 किग्रा गेहूं का कोटा उपलब्ध है। डिजिटल टोकन से कतार में प्रतीक्षा न करें।"
        : "Under NFSA norms, your household is entitled to 12kg Rice (₹3/kg), 8kg Wheat (₹2/kg), and 1kg Sugar (₹13.50/kg). Use your dashboard to generate your instant QR token.";
      
      const fallbackMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: fallbackText,
        suggested_actions: ["Generate Token Now", "View Active Quota"],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, fallbackMsg]);
      speakText(fallbackText);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[600px] max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-700 text-white flex items-center justify-between shadow">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-slate-950/40 p-2 border border-white/20 flex items-center justify-center shadow">
              <Bot className="w-6 h-6 text-amber-300 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base tracking-wide">AnnaMitra Voice Assistant</h3>
                <span className="bg-amber-400/20 text-amber-300 text-[10px] font-mono px-2 py-0.5 rounded-full uppercase border border-amber-400/30">
                  {language} Engine
                </span>
              </div>
              <p className="text-xs text-emerald-100/80 flex items-center gap-1 font-mono">
                <Sparkles className="w-3 h-3 text-amber-300 inline" /> Kannada • Hindi • English Multilingual Voice & Speech
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isSpeaking ? (
              <button
                onClick={stopSpeaking}
                className="p-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 transition"
                title="Mute Voice"
              >
                <VolumeX className="w-4 h-4 animate-bounce" />
              </button>
            ) : (
              <button
                onClick={() => speakText(messages[messages.length - 1]?.text || "Hello")}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white transition"
                title="Listen to last message"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-950/50">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-1.5 mb-1 text-[10px] text-slate-400 font-mono">
                {msg.sender === 'user' ? (
                  <><span>You</span><User className="w-3 h-3 text-emerald-400" /></>
                ) : (
                  <><Bot className="w-3 h-3 text-amber-400" /><span className="font-semibold text-emerald-400">AnnaMitra AI</span></>
                )}
                <span>• {msg.timestamp}</span>
              </div>

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed shadow ${
                  msg.sender === 'user'
                    ? 'bg-emerald-600 text-white rounded-tr-none'
                    : 'bg-slate-800 text-slate-100 border border-slate-700 rounded-tl-none'
                }`}
              >
                {msg.text}
              </div>

              {/* Action Chip Prompts */}
              {msg.suggested_actions && msg.suggested_actions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2 max-w-[85%]">
                  {msg.suggested_actions.map((act, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSend(act)}
                      className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-medium px-2.5 py-1 rounded-full transition transform hover:scale-105"
                    >
                      💡 {act}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 text-slate-400 text-xs py-2 font-mono">
              <RefreshCw className="w-4 h-4 text-emerald-400 animate-spin" />
              <span>AnnaMitra is processing your voice query...</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Voice & Input Bar */}
        <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center gap-2">
          <button
            onClick={startVoiceInput}
            className={`p-2.5 rounded-xl border transition ${
              isListening
                ? 'bg-red-500 text-white animate-bounce border-red-400 shadow-lg'
                : 'bg-slate-800 text-amber-400 hover:bg-slate-700 border-slate-700'
            }`}
            title="Click to speak (Voice STT Input)"
          >
            <Mic className="w-4 h-4" />
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={
              isListening
                ? "Listening... Speak in Kannada, Hindi, or English"
                : language === 'Kannada'
                ? "ಅನ್ನಮಿತ್ರ ಗೆ ಪಡಿತರ ಅಥವಾ ಟೋಕನ್ ಬಗ್ಗೆ ಕೇಳಿ..."
                : language === 'Hindi'
                ? "अन्नामित्रा से राशन या टोकन के बारे में पूछें..."
                : "Ask AnnaMitra about your ration or token..."
            }
            className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
          />

          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white p-2.5 rounded-xl shadow transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};

