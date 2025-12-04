import React, { useState, useEffect } from 'react';
import { Chat } from '@google/genai';
import { AppState, InterviewContext, Message } from './types';
import SetupForm from './components/SetupForm';
import ChatInterface from './components/ChatInterface';
import FeedbackReport from './components/FeedbackReport';
import { startInterviewChat, sendMessageToChat, generateFeedbackAnalysis } from './services/geminiService';
import { Loader2, AlertTriangle } from 'lucide-react';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.SETUP);
  const [context, setContext] = useState<InterviewContext | null>(null);
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [analysis, setAnalysis] = useState<string | null>(null);
  
  // Loading states
  const [isInitializing, setIsInitializing] = useState(false);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const handleStartInterview = async (ctx: InterviewContext) => {
    setIsInitializing(true);
    setSetupError(null);
    setContext(ctx);
    try {
      if (!ctx.resumeBase64 || !ctx.resumeMimeType) {
        throw new Error("Resume data missing");
      }

      const { chat, initialMessage } = await startInterviewChat(
        ctx.jobDescription,
        ctx.resumeBase64,
        ctx.resumeMimeType
      );

      setChatSession(chat);
      setMessages([
        {
          id: 'init-1',
          role: 'model',
          content: initialMessage,
          timestamp: new Date()
        }
      ]);
      setAppState(AppState.INTERVIEW);
    } catch (error: any) {
      console.error("Setup Error:", error);
      let errorMessage = "Failed to start interview.";
      if (error.message) errorMessage += ` ${error.message}`;
      setSetupError(errorMessage + " Please check your Internet connection or try a smaller Resume file.");
    } finally {
      setIsInitializing(false);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!chatSession) return;

    const newUserMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, newUserMsg]);
    setIsSendingMessage(true);

    try {
      const responseText = await sendMessageToChat(chatSession, text);
      const newBotMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: responseText,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, newBotMsg]);
    } catch (error) {
      console.error("Failed to send message", error);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleEndInterview = async () => {
    if (!context) return;
    setAppState(AppState.FEEDBACK);
    setIsGeneratingFeedback(true);
    
    try {
      const result = await generateFeedbackAnalysis(context.jobDescription, messages);
      setAnalysis(result);
    } catch (error) {
      console.error("Failed to generate report", error);
      setAnalysis("An error occurred while generating the feedback report. Please try again.");
    } finally {
      setIsGeneratingFeedback(false);
    }
  };

  const handleRestart = () => {
    setAppState(AppState.SETUP);
    setContext(null);
    setChatSession(null);
    setMessages([]);
    setAnalysis(null);
    setSetupError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Navbar / Header */}
      <header className="bg-white border-b border-slate-200 py-4 px-6 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center gap-2">
          <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-md">
            AI
          </div>
          <span className="text-xl font-bold text-slate-900 tracking-tight">Interviewer Pro</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8 h-[calc(100vh-65px)]">
        {appState === AppState.SETUP && (
          <div className="h-full flex flex-col items-center justify-center">
            <SetupForm onStart={handleStartInterview} isLoading={isInitializing} />
            
            {setupError && (
              <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 flex items-center gap-3 max-w-lg animate-in fade-in slide-in-from-bottom-2">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <p className="text-sm">{setupError}</p>
              </div>
            )}
          </div>
        )}

        {appState === AppState.INTERVIEW && (
          <div className="h-full max-w-4xl mx-auto">
            <ChatInterface 
              messages={messages} 
              onSendMessage={handleSendMessage} 
              onEndInterview={handleEndInterview}
              isSending={isSendingMessage}
            />
          </div>
        )}

        {appState === AppState.FEEDBACK && (
          <div className="h-full">
            {isGeneratingFeedback ? (
               <div className="h-full flex flex-col items-center justify-center space-y-6">
                 <div className="relative">
                   <div className="w-20 h-20 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
                   <div className="absolute inset-0 flex items-center justify-center font-bold text-slate-400">AI</div>
                 </div>
                 <div className="text-center">
                   <h2 className="text-2xl font-bold text-slate-800 mb-2">Generating Performance Report</h2>
                   <p className="text-slate-500 max-w-md mx-auto">
                     Vikram is compiling your feedback, analyzing your answers against the Job Description, and identifying correct solutions...
                   </p>
                 </div>
               </div>
            ) : (
              <FeedbackReport analysis={analysis || ""} onRestart={handleRestart} />
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
