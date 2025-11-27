import React, { useState, useEffect, useRef } from 'react';
import { sendMessageToGemini } from './services/geminiService';
import { INITIAL_GAME_STATE } from './constants';
import { GameState, ChatMessage } from './types';
import MarkdownText from './components/MarkdownText';

// SVG Icons for the UI
const ScrollIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2z"></path><path d="M15 14a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2"></path><path d="M12 11v5"></path><path d="M12 2v4"></path><path d="M12 18v2"></path></svg>
);

const SwordIcon = () => (
   <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"></polyline><line x1="13" y1="19" x2="19" y2="13"></line><line x1="16" y1="16" x2="20" y2="20"></line><line x1="19" y1="21" x2="21" y2="19"></line></svg>
);

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(INITIAL_GAME_STATE);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Initial greeting
  useEffect(() => {
    const startObj: ChatMessage = {
        id: 'init',
        role: 'model',
        content: "Saudações, aventureiro. O Mestre Supremo D&D 5E desperta. O destino aguarda sua criação. \n\nDigite **Iniciar** para começar a criação do seu personagem (Fase Zero).",
        timestamp: Date.now()
    };
    setMessages([startObj]);
  }, []);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    const currentInput = inputValue;
    setInputValue('');
    setIsLoading(true);

    try {
      const { gameState: newState, narrative } = await sendMessageToGemini(currentInput);
      
      if (newState) {
        setGameState(prev => {
          // Merge logic to prevent partial updates from crashing the app
          return {
            ...prev,
            ...newState,
            PC_STATUS: newState.PC_STATUS ? {
               ...prev.PC_STATUS,
               ...newState.PC_STATUS,
               // Deep merge specific nested objects if they exist in both
               RECURSOS_CLASSE: {
                  ...(prev.PC_STATUS?.RECURSOS_CLASSE || {}),
                  ...(newState.PC_STATUS.RECURSOS_CLASSE || {})
               },
               ESTATISTICAS_COMBATE: {
                  ...(prev.PC_STATUS?.ESTATISTICAS_COMBATE || {}),
                  ...(newState.PC_STATUS.ESTATISTICAS_COMBATE || {})
               }
            } : prev.PC_STATUS,
            ENCONTRO_ATUAL: newState.ENCONTRO_ATUAL ? {
              ...prev.ENCONTRO_ATUAL,
              ...newState.ENCONTRO_ATUAL
            } : prev.ENCONTRO_ATUAL
          };
        });
      }

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: narrative || "...",
        rawState: newState || undefined,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      console.error(error);
      const errorMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          content: "Ocorreu um erro na comunicação arcana. Tente novamente.",
          timestamp: Date.now()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Helper to render object or string for stats
  const renderValue = (val: any) => {
      if (typeof val === 'string' || typeof val === 'number') return val;
      return JSON.stringify(val, null, 2);
  };

  const pcStatus = gameState.PC_STATUS || INITIAL_GAME_STATE.PC_STATUS;
  const combatStats = pcStatus.ESTATISTICAS_COMBATE || INITIAL_GAME_STATE.PC_STATUS.ESTATISTICAS_COMBATE;
  const resources = pcStatus.RECURSOS_CLASSE || INITIAL_GAME_STATE.PC_STATUS.RECURSOS_CLASSE;
  const encounter = gameState.ENCONTRO_ATUAL || INITIAL_GAME_STATE.ENCONTRO_ATUAL;

  return (
    <div className="flex h-screen bg-fantasy-900 text-fantasy-parchment overflow-hidden font-sans">
      {/* Sidebar - Character Sheet (Desktop) */}
      <aside className="w-96 bg-fantasy-800 border-r border-fantasy-700 flex flex-col hidden lg:flex shadow-xl z-10">
        <div className="p-5 border-b border-fantasy-700 bg-fantasy-900/50 backdrop-blur-sm">
          <h2 className="text-2xl font-serif text-fantasy-gold flex items-center gap-2">
            <ScrollIcon /> Grimório
          </h2>
        </div>
        
        <div className="flex-1 overflow-y-auto p-5 space-y-8 custom-scrollbar">
          {/* Character Header */}
          <section>
            <div className="bg-fantasy-900 p-4 rounded-lg border border-fantasy-700 shadow-inner">
              <div className="text-xl font-bold text-white font-serif tracking-wide">{pcStatus.NOME || "Desconhecido"}</div>
              <div className="text-sm text-fantasy-gold uppercase tracking-wider mt-1">{pcStatus.CLASSE || "Classe Desconhecida"}</div>
              <div className="flex gap-4 mt-4 text-sm font-bold">
                <div className="flex-1 bg-fantasy-800 p-2 rounded text-center border border-fantasy-700/50">
                    <span className="block text-xs text-gray-500 font-normal">HP</span>
                    <span className="text-green-400 text-lg">{pcStatus.HP || 0}</span>
                </div>
                <div className="flex-1 bg-fantasy-800 p-2 rounded text-center border border-fantasy-700/50">
                    <span className="block text-xs text-gray-500 font-normal">AC</span>
                    <span className="text-blue-400 text-lg">{pcStatus.CA || 10}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Stats Grid */}
          <section>
             <h3 className="text-xs uppercase tracking-wider text-gray-500 mb-3 border-b border-fantasy-700 pb-1">Atributos</h3>
             <div className="bg-fantasy-900/30 p-3 rounded border border-fantasy-700/30 text-sm font-mono whitespace-pre-wrap text-gray-300 leading-relaxed">
               {renderValue(combatStats.MODIFICADORES_ATRIBUTO)}
             </div>
             <div className="grid grid-cols-2 gap-2 mt-2">
                <div className="bg-fantasy-900/30 p-2 rounded border border-fantasy-700/30">
                    <div className="text-xs text-gray-500">Bônus Ataque</div>
                    <div className="text-fantasy-gold font-bold">{combatStats.BONUS_ATAQUE_MAIOR}</div>
                </div>
                <div className="bg-fantasy-900/30 p-2 rounded border border-fantasy-700/30">
                    <div className="text-xs text-gray-500">DC Habilidade</div>
                    <div className="text-fantasy-gold font-bold">{combatStats.DC_HABILIDADE_MAIOR}</div>
                </div>
             </div>
          </section>

           {/* Resources */}
           <section>
             <h3 className="text-xs uppercase tracking-wider text-gray-500 mb-3 border-b border-fantasy-700 pb-1">Recursos & Habilidades</h3>
             <div className="space-y-3">
                <div className="bg-fantasy-900/30 p-3 rounded border border-fantasy-700/30">
                    <strong className="text-gray-400 text-xs block mb-1">Slots de Magia</strong>
                    <div className="text-xs text-gray-300 font-mono">
                      {resources.SLOTS_MAGIA && Object.keys(resources.SLOTS_MAGIA).length > 0 
                        ? JSON.stringify(resources.SLOTS_MAGIA, null, 2)
                        : <span className="text-gray-600 italic">Nenhum</span>
                      }
                    </div>
                </div>
                 <div className="bg-fantasy-900/30 p-3 rounded border border-fantasy-700/30">
                    <strong className="text-gray-400 text-xs block mb-1">Habilidades Chave</strong>
                    <div className="text-sm text-gray-300 space-y-1">
                       {typeof resources.HABILIDADES_CHAVE === 'string'
                        ? <p>{resources.HABILIDADES_CHAVE}</p>
                        : Object.entries(resources.HABILIDADES_CHAVE || {}).map(([k,v]) => (
                            <div key={k} className="border-l-2 border-fantasy-gold pl-2">
                                <span className="text-fantasy-gold font-bold block text-xs">{k}</span> 
                                <span className="text-xs leading-tight">{String(v)}</span>
                            </div>
                        ))
                       }
                    </div>
                </div>
             </div>
          </section>

          {/* World State */}
          <section>
            <h3 className="text-xs uppercase tracking-wider text-gray-500 mb-3 border-b border-fantasy-700 pb-1">Estado do Mundo</h3>
            <div className="bg-fantasy-900/30 p-3 rounded border border-fantasy-700/30 text-sm space-y-2">
               <div><span className="text-gray-500 text-xs block">Contexto</span> <span className="text-fantasy-parchment">{gameState.CONTEXTO_ATUAL || "..."}</span></div>
               <div><span className="text-gray-500 text-xs block">Nível de Caos</span> 
                 <div className="w-full bg-gray-800 h-2 rounded mt-1 overflow-hidden">
                    <div className="bg-red-500 h-full" style={{ width: `${Math.min((gameState.CAOS_RATING || 0) * 10, 100)}%` }}></div>
                 </div>
                 <span className="text-xs text-right block text-gray-500">{gameState.CAOS_RATING || 0}/10</span>
               </div>
               <div><span className="text-gray-500 text-xs block">Inimigos</span> <span className="text-red-300">{encounter.INIMIGOS}</span></div>
            </div>
          </section>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col h-full relative bg-fantasy-900">
        <header className="h-16 border-b border-fantasy-700 flex items-center px-6 bg-fantasy-900/90 backdrop-blur z-20 justify-between shadow-md">
           <h1 className="text-2xl font-serif text-fantasy-gold tracking-widest drop-shadow-md">
               D&D 5E <span className="text-xs text-gray-500 ml-2 tracking-normal align-middle font-sans opacity-70">GM SUPREMO</span>
           </h1>
           {/* Mobile indicator that sheet exists */}
           <div className="lg:hidden text-gray-500 text-xs">
              (Use Desktop for Char Sheet)
           </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8 custom-scrollbar">
           {messages.map((msg) => (
             <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
               <div className={`max-w-4xl rounded-xl p-5 md:p-6 shadow-2xl relative ${
                 msg.role === 'user' 
                   ? 'bg-fantasy-800 border border-fantasy-700 text-gray-100 rounded-br-none ml-12' 
                   : 'bg-fantasy-900/60 border border-fantasy-700/30 text-gray-200 rounded-bl-none mr-12'
               }`}>
                  {msg.role === 'model' && (
                     <div className="flex items-center gap-2 mb-4 border-b border-fantasy-700/30 pb-2">
                        <div className="w-6 h-6 rounded-full bg-fantasy-gold/20 flex items-center justify-center text-fantasy-gold">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                        </div>
                        <span className="text-fantasy-gold font-serif italic text-sm">Mestre Supremo</span>
                     </div>
                  )}
                  <MarkdownText content={msg.content} />
               </div>
             </div>
           ))}
           
           {isLoading && (
             <div className="flex justify-start animate-pulse">
               <div className="bg-fantasy-900/40 border border-fantasy-700/30 rounded-xl rounded-bl-none p-4 flex gap-2 items-center">
                 <div className="text-xs text-fantasy-gold font-serif italic mr-2">O Mestre está pensando</div>
                 <div className="w-1.5 h-1.5 bg-fantasy-gold rounded-full typing-dot"></div>
                 <div className="w-1.5 h-1.5 bg-fantasy-gold rounded-full typing-dot"></div>
                 <div className="w-1.5 h-1.5 bg-fantasy-gold rounded-full typing-dot"></div>
               </div>
             </div>
           )}
           <div ref={messagesEndRef} className="h-4" />
        </div>

        <div className="p-4 md:p-6 bg-fantasy-900 border-t border-fantasy-700 z-20">
          <div className="max-w-4xl mx-auto relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-fantasy-gold/20 to-fantasy-800/20 rounded-lg blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
            <textarea
              className="relative w-full bg-fantasy-800 text-gray-200 border border-fantasy-700 rounded-lg pl-4 pr-14 py-4 focus:outline-none focus:border-fantasy-gold focus:ring-1 focus:ring-fantasy-gold resize-none shadow-inner font-sans text-base"
              rows={2}
              placeholder="Descreva suas ações..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button 
              onClick={handleSendMessage}
              disabled={isLoading || !inputValue.trim()}
              className="absolute right-3 top-4 text-fantasy-gold hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all p-2 rounded hover:bg-fantasy-700/50"
              title="Enviar Ação"
            >
              <SwordIcon />
            </button>
          </div>
          <div className="text-center mt-2 text-xs text-gray-600 font-serif italic">
              "O dado é lançado, o destino é selado."
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;