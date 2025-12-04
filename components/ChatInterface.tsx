import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, User, Bot, StopCircle, Loader2, Volume2, VolumeX, Mic } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../types';

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (text: string) => void;
  onEndInterview: () => void;
  isSending: boolean;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  messages,
  onSendMessage,
  onEndInterview,
  isSending
}) => {
  const [input, setInput] = useState('');
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // TTS State
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending]);

  // --- TTS Setup: Find an Indian English Male-sounding voice ---
  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      
      // Attempt 1: Look for "India" or "IN" in lang/name
      // "Google English (India)" or "Microsoft Ravi"
      const indianVoices = voices.filter(v => 
        v.lang.includes('IN') || v.name.includes('India') || v.lang === 'en-IN'
      );

      // Attempt 2: specifically look for known male names if possible, or just pick the first Indian voice
      // We will adjust pitch later to ensure it sounds male even if the base voice is female-leaning
      const selectedVoice = indianVoices[0] || voices.find(v => v.lang.startsWith('en')) || null;
      
      setVoice(selectedVoice);
    };

    // Chrome loads voices asynchronously
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, []);

  const speakText = useCallback((text: string) => {
    if (!isAudioEnabled) return;
    
    // Cancel previous speech
    window.speechSynthesis.cancel();

    // Strip markdown symbols for smoother reading
    const cleanText = text.replace(/[*#_`]/g, '');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    if (voice) {
      utterance.voice = voice;
    }
    
    // Male Indian English Persona Tuning
    // Pitch < 1.0 deepens the voice (Male)
    // Rate > 1.0 makes it sound fluent/professional
    utterance.pitch = 0.85; 
    utterance.rate = 1.05; 

    window.speechSynthesis.speak(utterance);
  }, [isAudioEnabled, voice]);

  // Trigger speech when a new MODEL message arrives
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage && lastMessage.role === 'model' && !isSending) {
      speakText(lastMessage.content);
    }
  }, [messages, isSending, speakText]);

  const toggleAudio = () => {
    const newState = !isAudioEnabled;
    setIsAudioEnabled(newState);
    if (!newState) {
      window.speechSynthesis.cancel();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isSending) {
      // Stop interviewer from speaking when user replies
      window.speechSynthesis.cancel();
      onSendMessage(input);
      setInput('');
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-xl shadow-xl overflow-hidden border border-slate-200">
      {/* Header */}
      <div className="bg-slate-900 p-4 flex justify-between items-center text-white shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg relative overflow-hidden">
             <Bot className="w-6 h-6 text-white relative z-10" />
             <div className="absolute inset-0 bg-gradient-to-tr from-blue-700 to-blue-500 opacity-50"></div>
          </div>
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              Vikram
              <span className="bg-blue-800 text-blue-200 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold">Interviewer</span>
            </h2>
            <div className="flex items-center gap-2">
              {isAudioEnabled && (
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
              )}
              <p className="text-xs text-slate-400">Live Audio Session</p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={toggleAudio}
            className={`p-2 rounded-lg transition-colors border border-slate-700 ${isAudioEnabled ? 'bg-slate-800 text-green-400' : 'bg-slate-800 text-slate-500'}`}
            title={isAudioEnabled ? "Mute Voice" : "Enable Voice"}
          >
            {isAudioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={onEndInterview}
            className="flex items-center gap-2 px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm font-medium rounded-lg border border-red-500/30 transition-colors"
          >
            <StopCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Conclude Interview</span>
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50 scrollbar-hide">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
          >
            <div className={`
              w-9 h-9 rounded-full flex items-center justify-center shrink-0 border-2
              ${msg.role === 'user' ? 'bg-indigo-600 border-indigo-200 text-white' : 'bg-white border-blue-100 text-blue-600'}
            `}>
              {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
            </div>
            
            <div className={`
              max-w-[85%] rounded-2xl p-5 text-sm leading-relaxed shadow-sm
              ${msg.role === 'user' 
                ? 'bg-indigo-600 text-white rounded-tr-none' 
                : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none'}
            `}>
              {msg.role === 'user' ? (
                <p className="whitespace-pre-wrap">{msg.content}</p>
              ) : (
                <div className="prose prose-sm max-w-none prose-p:my-1 prose-headings:text-slate-900 prose-ul:list-disc prose-ul:pl-4 prose-strong:font-bold">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        ))}
        
        {isSending && (
          <div className="flex gap-4">
            <div className="w-9 h-9 rounded-full bg-white border-2 border-blue-100 flex items-center justify-center shrink-0 text-blue-600">
               <Bot className="w-5 h-5" />
            </div>
            <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-slate-100 shadow-sm flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400 mr-2">Vikram is thinking</span>
              <span className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-slate-100 shrink-0">
        <form onSubmit={handleSubmit} className="relative flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your answer..."
            className="flex-1 p-3 pl-4 pr-12 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-800 placeholder-slate-400 transition-all"
            disabled={isSending}
            autoFocus
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            className="absolute right-2 top-1.5 bottom-1.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-lg transition-colors shadow-sm flex items-center justify-center"
          >
            {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
        <div className="text-center mt-2">
             <p className="text-[10px] text-slate-400">Vikram speaks with a Natural Indian English accent.</p>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
