
import React from 'react';
import { ChatSession, User } from '../types';
import { Plus, Trash2, MessageSquare, Snowflake, Layers, Clock, User as UserIcon, ChevronRight, ChevronDown } from 'lucide-react';
import { MODELS } from '../constants';
import { translations, Language } from '../translations';

interface SidebarProps {
  chats: ChatSession[];
  activeChatId: string | null;
  onCreateChat: () => void;
  onDeleteChat: (id: string) => void;
  onSelectChat: (id: string) => void;
  onShowDashboard: () => void;
  user: User;
  language: Language;
  setLanguage: (lang: Language) => void;
  selectedModelId: string;
  onModelChange: (modelId: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  chats, 
  activeChatId, 
  onCreateChat, 
  onDeleteChat, 
  onSelectChat, 
  onShowDashboard, 
  user,
  language,
  setLanguage,
  selectedModelId,
  onModelChange
}) => {
  const t = translations[language];

  return (
    <aside className="w-80 bg-slate-950 border-r border-slate-800/80 flex flex-col h-full relative z-20 shadow-2xl">
      <div className="p-8 pb-4">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3 group cursor-default">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-900/40 group-hover:rotate-12 transition-transform">
              <Snowflake className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tighter text-white block">{t.brand}</span>
              <span className="text-[10px] text-blue-400 font-bold uppercase tracking-[0.2em]">{t.winterEdition}</span>
            </div>
          </div>
          
          <button 
            onClick={() => setLanguage(language === 'ru' ? 'en' : 'ru')}
            className="p-2 hover:bg-slate-800 rounded-xl transition-colors text-slate-500 hover:text-white"
          >
            <span className="text-[10px] font-black">{language.toUpperCase()}</span>
          </button>
        </div>

        {/* Model Selection UI */}
        <div className="mb-4 relative group/model">
          <button className="w-full flex items-center justify-between px-4 py-3 bg-slate-900/50 border border-slate-800 rounded-2xl hover:bg-slate-800/80 transition-all group">
            <div className="flex flex-col items-start overflow-hidden">
              <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest mb-0.5">Model</span>
              <span className="text-xs font-bold text-slate-100 truncate w-full text-left">
                {MODELS.find(m => m.id === selectedModelId)?.name || selectedModelId}
              </span>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-500 group-hover:text-blue-400 transition-colors" />
          </button>
          
          <div className="absolute left-0 right-0 top-full mt-2 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl opacity-0 invisible group-hover/model:opacity-100 group-hover/model:visible transition-all z-50 p-2 max-h-[400px] overflow-y-auto">
            {MODELS.map(m => (
              <button
                key={m.id}
                onClick={() => onModelChange(m.id)}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-[11px] font-bold transition-all mb-1 last:mb-0 ${selectedModelId === m.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
              >
                <div className="flex flex-col">
                  <span>{m.name}</span>
                  <span className="text-[8px] opacity-60 font-medium">{m.description}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
        
        <button 
          onClick={onCreateChat}
          className="w-full flex items-center justify-between py-4 px-5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl transition-all font-bold shadow-lg shadow-blue-950/50 group"
        >
          <span className="flex items-center gap-3">
            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
            {t.newThread}
          </span>
          <Layers className="w-4 h-4 opacity-50" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 space-y-2 pb-6">
        <div className="px-4 mb-2 flex items-center justify-between">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t.activeChannels}</span>
            <span className="text-[10px] font-black text-slate-700 bg-slate-900 px-2 py-0.5 rounded-full">{chats.length}</span>
        </div>
        {chats.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-800">
               <MessageSquare className="w-5 h-5 text-slate-700" />
            </div>
            <p className="text-xs font-medium text-slate-600">{t.noThreads}</p>
          </div>
        ) : (
          chats.map(chat => {
            const modelName = MODELS.find(m => m.id === chat.modelId)?.name || 'Gemini';
            return (
              <div 
                key={chat.id}
                onClick={() => onSelectChat(chat.id)}
                className={`
                  group relative flex items-center gap-4 px-5 py-4 rounded-2xl cursor-pointer transition-all border
                  ${activeChatId === chat.id 
                    ? 'bg-slate-900 text-white border-blue-500/30 shadow-xl shadow-black/40' 
                    : 'text-slate-500 hover:bg-slate-900/50 hover:text-slate-300 border-transparent'}
                `}
              >
                <div className={`
                  w-2 h-2 rounded-full flex-shrink-0 transition-all
                  ${activeChatId === chat.id ? 'bg-blue-500 scale-125 shadow-[0_0_8px_rgba(59,130,246,0.6)]' : 'bg-slate-800 group-hover:bg-slate-600'}
                `} />
                
                <div className="flex-1 truncate">
                  <span className="text-sm font-bold block truncate tracking-tight">{chat.title}</span>
                  <div className="flex items-center gap-2 mt-1">
                     <span className="text-[9px] font-black uppercase tracking-tighter text-blue-400/70">{modelName}</span>
                     <span className="text-[9px] text-slate-700">•</span>
                     <div className="flex items-center gap-1 text-[9px] text-slate-600 font-semibold">
                       <Clock className="w-2.5 h-2.5" />
                       {new Date(chat.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                     </div>
                  </div>
                </div>
                
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteChat(chat.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-2 hover:bg-red-500/10 hover:text-red-400 transition-all rounded-lg"
                  title="Purge thread"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })
        )}
      </div>

      <div className="p-6 bg-slate-950/80 border-t border-slate-900/50 mt-auto">
        <button 
          onClick={onShowDashboard}
          className="w-full bg-slate-900/40 p-5 rounded-[2rem] border border-slate-800/50 relative overflow-hidden group hover:bg-slate-800/60 transition-all text-left"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full -mr-12 -mt-12 blur-2xl group-hover:bg-blue-500/10 transition-colors" />
          
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-slate-800 to-slate-700 flex items-center justify-center text-blue-400 font-black text-lg border border-slate-700/50 shadow-inner group-hover:border-blue-500/30 transition-colors">
              <UserIcon className="w-6 h-6" />
            </div>
            <div className="flex flex-col flex-1 truncate">
              <span className="text-sm font-bold text-white truncate">{user.login}</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                 <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]" />
                 <span className="text-[8px] text-slate-500 font-black uppercase tracking-[0.1em]">{new Date(user.lastLoginDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-blue-400 group-hover:translate-x-1 transition-all" />
          </div>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
