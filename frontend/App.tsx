
import React, { useState, useEffect } from 'react';
import { useChatStore } from './hooks/useChatStore';
import { MODELS, DEFAULT_MODEL } from './constants';
import { getUnifiedAIResponse } from './services/aiBridge';
import { Message, Attachment, MessagePart, User, ChatSession } from './types';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import InputArea from './components/InputArea';
import Auth from './components/Auth';
import UserDashboard from './components/UserDashboard';
import { translations, Language } from './translations';
import { AlertCircle, Snowflake, Wallet } from 'lucide-react';
import { db } from './services/db';

const App: React.FC = () => {
  const [language, setLanguage] = useState<Language>(() => {
    return (localStorage.getItem('multichat_lang') as Language) || 'ru';
  });

  const t = translations[language];

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = sessionStorage.getItem('multichat_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [selectedModelId, setSelectedModelId] = useState<string>(DEFAULT_MODEL);

  const {
    chats,
    activeChat,
    createChat,
    deleteChat,
    setActiveChat,
    addMessage,
    updateChatModel,
  } = useChatStore(currentUser?.login);

  useEffect(() => {
    localStorage.setItem('multichat_lang', language);
  }, [language]);

  // Sync selectedModelId with active chat when it changes
  useEffect(() => {
    if (activeChat) {
      setSelectedModelId(activeChat.modelId);
    }
  }, [activeChat?.id, activeChat?.modelId]);

  const handleAuthSuccess = (user: User) => {
    sessionStorage.setItem('multichat_current_user', JSON.stringify(user));
    setCurrentUser(user);
    setShowDashboard(true);
  };

  const handleProceedFromDashboard = (updatedUser: User) => {
    db.updateApiKey(updatedUser.login, updatedUser.apiKey);
    sessionStorage.setItem('multichat_current_user', JSON.stringify(updatedUser));
    setCurrentUser(updatedUser);
    setShowDashboard(false);
  };

  const handleGlobalLogout = () => {
    sessionStorage.removeItem('multichat_current_user');
    setCurrentUser(null);
    setShowDashboard(false);
  };

  const handleSendMessage = async (text: string, attachments: Attachment[], targetChat?: ChatSession) => {
    const chatToUse = targetChat || activeChat;
    if (!chatToUse || !currentUser) return;

    setError(null);
    const userMessageId = crypto.randomUUID();
    const currentParts: MessagePart[] = [];
    if (text.trim()) currentParts.push({ text: text.trim() });
    
    attachments.forEach(att => {
      currentParts.push({
        inlineData: { mimeType: att.mimeType, data: att.data }
      });
    });

    if (currentParts.length === 0) return;

    const userMsg: Message = {
      id: userMessageId,
      role: 'user',
      parts: currentParts,
      timestamp: Date.now(),
    };

    addMessage(chatToUse.id, userMsg);
    setIsLoading(true);

    try {
      const response = await getUnifiedAIResponse(
        chatToUse.modelId,
        chatToUse.messages,
        currentParts,
        currentUser.apiKey || ""
      );

      const aiMsg: Message = {
        id: crypto.randomUUID(),
        role: 'model',
        parts: [{ text: response.text }],
        timestamp: Date.now(),
      };

      addMessage(chatToUse.id, aiMsg, response.cost);

      const newLimit = Math.max(0, currentUser.usdLimit - response.cost);
      const updatedUser = db.updateUserLimit(currentUser.login, newLimit);
      
      setCurrentUser(updatedUser);
      sessionStorage.setItem('multichat_current_user', JSON.stringify(updatedUser));

    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const startNewChat = async (modelIdOverride?: string) => {
    const mid = modelIdOverride || selectedModelId;
    const newChat = createChat(mid);
    await handleSendMessage(t.hello, [], newChat);
  };

  const handleModelChange = (modelId: string) => {
    setSelectedModelId(modelId);
    // Directly start a new chat with the newly selected model ID
    startNewChat(modelId);
  };

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDashboard, setShowDashboard] = useState(false);

  if (!currentUser) {
    return <Auth language={language} setLanguage={setLanguage} onAuthSuccess={handleAuthSuccess} />;
  }

  if (showDashboard) {
    return <UserDashboard language={language} user={currentUser} onProceed={handleProceedFromDashboard} onLogout={handleGlobalLogout} />;
  }

  return (
    <div className="flex h-screen w-full bg-[#020617] overflow-hidden text-slate-100 selection:bg-blue-500/30">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-900/20 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-900/20 rounded-full blur-[120px] animate-pulse delay-1000"></div>
        <div className="snow-container absolute inset-0 opacity-30"></div>
      </div>

      <Sidebar 
        chats={chats} 
        activeChatId={activeChat?.id || null} 
        onCreateChat={() => startNewChat()} 
        onDeleteChat={deleteChat} 
        onSelectChat={setActiveChat}
        onShowDashboard={() => setShowDashboard(true)}
        user={currentUser}
        language={language}
        setLanguage={setLanguage}
        selectedModelId={selectedModelId}
        onModelChange={handleModelChange}
      />

      <main className="flex-1 flex flex-col relative z-10 bg-slate-950/20 backdrop-blur-[2px]">
        {activeChat ? (
          <>
            <div className="flex items-center justify-between px-8 py-5 border-b border-slate-800/60 bg-slate-900/40 backdrop-blur-md">
              <div className="flex flex-col">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
                  <h2 className="text-lg font-black tracking-tight truncate max-w-[300px]">{activeChat.title}</h2>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-4 px-5 py-3 bg-slate-950/50 rounded-3xl border border-white/5 shadow-inner group transition-all hover:bg-slate-900/70">
                   <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                     <Wallet className="w-5 h-5" />
                   </div>
                   <div className="flex flex-col justify-center">
                     <div className="flex items-baseline gap-2">
                       <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest w-12">{t.spentLabel}:</span>
                       <span className="text-xs font-black text-emerald-400 tracking-tighter tabular-nums">
                         ${activeChat.spent.toFixed(5)}
                       </span>
                     </div>
                     <div className="flex items-baseline gap-2 mt-0.5">
                       <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest w-12">{t.limitLabel}:</span>
                       <span className={`text-xs font-black tracking-tighter tabular-nums ${currentUser.usdLimit < 0.01 ? 'text-red-400 animate-pulse' : 'text-blue-400'}`}>
                         ${currentUser.usdLimit.toFixed(5)}
                       </span>
                     </div>
                   </div>
                </div>
              </div>
            </div>

            {error && (
              <div className="mx-8 mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 text-sm font-bold animate-in slide-in-from-top-2">
                <AlertCircle className="w-5 h-5" />
                {error}
                <button onClick={() => setError(null)} className="ml-auto text-[10px] uppercase font-black hover:text-white transition-colors">{t.dismiss}</button>
              </div>
            )}

            <ChatArea language={language} messages={activeChat.messages} isLoading={isLoading} />
            <InputArea language={language} onSend={handleSendMessage} isLoading={isLoading} />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
            <Snowflake className="w-20 h-20 mb-6 opacity-10 animate-spin-slow" />
            <h3 className="text-xl font-black text-slate-400 uppercase tracking-widest">{t.threadIdle}</h3>
            <p className="text-sm text-slate-600 mt-2">{t.threadIdleDesc}</p>
            <button 
              onClick={() => startNewChat()}
              className="mt-8 px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-900/20 transition-all"
            >
              {t.startNewLink}
            </button>
          </div>
        )}
      </main>
      <style>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 20s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default App;
