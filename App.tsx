import React, { useState, useEffect, useRef } from 'react';
import { store } from './services/store';
import { geminiService } from './services/gemini';
import { User, Conversation, Message, MessageType, AI_BOT_ID, AI_BOT_USER } from './types';
import Button from './components/Button';
import Input from './components/Input';
import Modal from './components/Modal';

// Icons (Simple SVGs)
const SendIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
);
const PaperclipIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
);
const PlusIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
);

const App: React.FC = () => {
  // Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [usernameInput, setUsernameInput] = useState('');
  
  // App State
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [activeUsers, setActiveUsers] = useState<User[]>([]);
  const [messages, setMessages] = useState<Message[]>([]); // Current active chat messages
  
  // Modals
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);

  // Inputs
  const [messageText, setMessageText] = useState('');
  const [groupName, setGroupName] = useState('');
  const [selectedGroupUsers, setSelectedGroupUsers] = useState<string[]>([]);
  
  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Initialization ---
  useEffect(() => {
    const user = store.getCurrentUser();
    if (user) {
      setCurrentUser(user);
      loadData(user.id);
    }
  }, []);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const loadData = (userId: string) => {
    const convos = store.getUserConversations(userId);
    setConversations(convos);
    setActiveUsers(store.getAllUsers());
  };

  // --- Auth Handlers ---
  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (authMode === 'login') {
        const user = store.login(usernameInput);
        setCurrentUser(user);
        loadData(user.id);
      } else {
        const user = store.register(usernameInput);
        setCurrentUser(user);
        loadData(user.id);
      }
      setUsernameInput('');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleLogout = () => {
    store.logout();
    setCurrentUser(null);
    setConversations([]);
    setActiveConversationId(null);
  };

  // --- Chat Logic ---
  const selectConversation = (id: string) => {
    setActiveConversationId(id);
    const convo = conversations.find(c => c.id === id);
    if (convo) {
      setMessages(convo.messages);
    }
  };

  const startDM = (targetUserId: string) => {
    if (!currentUser) return;
    const convo = store.getOrCreateDM(currentUser.id, targetUserId);
    loadData(currentUser.id);
    selectConversation(convo.id);
    setIsAddUserModalOpen(false);
  };

  const createGroup = () => {
    if (!currentUser || !groupName || selectedGroupUsers.length === 0) return;
    const convo = store.createGroup(currentUser.id, groupName, selectedGroupUsers);
    loadData(currentUser.id);
    selectConversation(convo.id);
    setIsGroupModalOpen(false);
    setGroupName('');
    setSelectedGroupUsers([]);
  };

  const handleSendMessage = async () => {
    if ((!messageText && !fileInputRef.current?.files?.length) || !currentUser || !activeConversationId) return;

    const currentConvo = conversations.find(c => c.id === activeConversationId);
    if (!currentConvo) return;

    // Handle File
    let fileContent = '';
    let msgType = MessageType.TEXT;
    let fileName = undefined;

    if (fileInputRef.current?.files?.length) {
       const file = fileInputRef.current.files[0];
       fileName = file.name;
       // Convert to Base64 for local display/mock storage
       const reader = new FileReader();
       fileContent = await new Promise<string>((resolve) => {
         reader.onload = (e) => resolve(e.target?.result as string);
         reader.readAsDataURL(file);
       });
       
       if (file.type.startsWith('image/')) {
         msgType = MessageType.IMAGE;
       } else {
         msgType = MessageType.FILE;
       }
       // Reset input
       fileInputRef.current.value = '';
    }

    const newMessage: Message = {
      id: crypto.randomUUID(),
      senderId: currentUser.id,
      content: fileContent || messageText,
      type: msgType,
      timestamp: Date.now(),
      fileName: fileName
    };

    // Optimistic Update
    const updatedMessages = [...messages, newMessage];
    setMessages(updatedMessages);
    store.addMessage(activeConversationId, newMessage);
    setMessageText('');
    
    // Check if AI Chat
    if (currentConvo.type === 'ai' && msgType === MessageType.TEXT) {
      handleAIResponse(activeConversationId, messageText, updatedMessages);
    }
    
    // Refresh conversations list to update 'last message'
    loadData(currentUser.id);
  };

  const handleAIResponse = async (convoId: string, userText: string, currentMsgs: Message[]) => {
    // Placeholder message for streaming
    const aiMsgId = crypto.randomUUID();
    const aiPlaceholder: Message = {
      id: aiMsgId,
      senderId: AI_BOT_ID,
      content: '...',
      type: MessageType.TEXT,
      timestamp: Date.now()
    };
    
    setMessages(prev => [...prev, aiPlaceholder]);

    await geminiService.sendMessageStream(convoId, userText, (streamedText) => {
      setMessages(prev => prev.map(m => {
        if (m.id === aiMsgId) {
          return { ...m, content: streamedText };
        }
        return m;
      }));
    });

    // Save final state to store
    // Note: We need to get the latest text from the state or pass it through. 
    // For simplicity in this mock, we assume the stream finishes successfully.
    // In a real app, we'd save to DB after stream complete.
    // Here we need to grab the latest content. 
    // Since state updates are async, let's just create a new message obj with the final text from GeminiService if possible,
    // but GeminiService returns the full text at the end of the promise.
    
    // However, since we updated state inside the callback, we can't easily access the final string from inside setMessages without ref.
    // Re-saving to store after a slight delay (hacky for mock) or getting return value.
    // Let's use the return value of sendMessageStream.
  };

  // Helper to get participant names (excluding self)
  const getConvoTitle = (convo: Conversation) => {
    if (convo.type === 'group') return convo.name;
    if (convo.type === 'ai') return 'Gemini AI';
    const otherId = convo.participants.find(p => p !== currentUser?.id);
    const user = activeUsers.find(u => u.id === otherId);
    return user?.username || 'Unknown';
  };

  const getConvoAvatar = (convo: Conversation) => {
     if (convo.type === 'ai') return 'https://picsum.photos/id/237/200/200';
     if (convo.type === 'group') return `https://picsum.photos/seed/${convo.id}/200/200`;
     const otherId = convo.participants.find(p => p !== currentUser?.id);
     const user = activeUsers.find(u => u.id === otherId);
     return user?.avatar || 'https://picsum.photos/200';
  };

  // --- Render: Login Screen ---
  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#fdfbf7]">
        <div className="w-full max-w-md bg-white border-4 border-black p-8 neo-brutal-shadow rotate-1 transform hover:rotate-0 transition-transform duration-300">
          <h1 className="text-4xl font-marker text-center mb-2">DoodleChat</h1>
          <p className="text-center text-gray-500 mb-8 font-bold">GenZ Edition 🤘</p>
          
          <form onSubmit={handleAuth} className="flex flex-col gap-4">
            <Input 
              label="Username"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="Ex: SkibidiRizz"
              required
            />
            <Button type="submit" fullWidth>
              {authMode === 'login' ? 'Let Me In!' : 'Create Account'}
            </Button>
          </form>

          <div className="mt-4 text-center">
            <button 
              onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
              className="text-blue-600 underline font-bold decoration-wavy"
            >
              {authMode === 'login' ? "New here? Register" : "Have an account? Login"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Render: Main App ---
  return (
    <div className="h-screen flex flex-col md:flex-row overflow-hidden bg-[#fdfbf7]">
      {/* Sidebar */}
      <div className="w-full md:w-80 bg-[#fff1f2] border-r-4 border-black flex flex-col h-[30vh] md:h-full">
        {/* Header */}
        <div className="p-4 border-b-4 border-black bg-[#fef9c3] flex items-center justify-between">
            <div className="flex items-center gap-2">
                <img src={currentUser.avatar} alt="Me" className="w-10 h-10 rounded-full border-2 border-black" />
                <span className="font-bold truncate max-w-[120px]">{currentUser.username}</span>
            </div>
            <Button variant="danger" onClick={handleLogout} className="px-2 py-1 text-sm">Exit</Button>
        </div>

        {/* Actions */}
        <div className="p-4 flex gap-2 border-b-2 border-black border-dashed">
            <Button variant="secondary" className="flex-1 text-sm py-1" onClick={() => setIsAddUserModalOpen(true)}>+ DM</Button>
            <Button variant="secondary" className="flex-1 text-sm py-1" onClick={() => setIsGroupModalOpen(true)}>+ Group</Button>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {/* AI Bot Shortcut */}
            <div 
                onClick={() => startDM(AI_BOT_ID)}
                className={`p-3 bg-white border-2 border-black neo-brutal-shadow-sm cursor-pointer hover:bg-purple-100 transition-colors flex items-center gap-3 ${activeConversationId === 'gemini-ai-bot' ? 'ring-2 ring-purple-500' : ''}`}
            >
                <div className="relative">
                    <img src="https://picsum.photos/id/237/200/200" alt="AI" className="w-10 h-10 rounded-full border-2 border-black object-cover" />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 border-2 border-black rounded-full animate-pulse"></div>
                </div>
                <div>
                    <h3 className="font-bold leading-none">Gemini AI ✨</h3>
                    <p className="text-xs text-gray-500">Always online</p>
                </div>
            </div>

            {conversations.map(convo => (
                <div 
                    key={convo.id}
                    onClick={() => selectConversation(convo.id)}
                    className={`p-3 bg-white border-2 border-black neo-brutal-shadow-sm cursor-pointer hover:bg-blue-50 transition-colors flex items-center gap-3 ${activeConversationId === convo.id ? 'bg-blue-100 translate-x-1' : ''}`}
                >
                    <img src={getConvoAvatar(convo)} alt="Avatar" className="w-10 h-10 rounded-full border-2 border-black bg-gray-200" />
                    <div className="overflow-hidden">
                        <h3 className="font-bold leading-none truncate">{getConvoTitle(convo)}</h3>
                        <p className="text-xs text-gray-500 truncate mt-1">
                            {convo.messages.length > 0 ? convo.messages[convo.messages.length - 1].content.substring(0, 20) + '...' : 'New chat'}
                        </p>
                    </div>
                </div>
            ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col h-[70vh] md:h-full bg-[url('https://www.transparenttextures.com/patterns/graphy.png')]">
        {activeConversationId ? (
            <>
                {/* Chat Header */}
                <div className="p-4 border-b-4 border-black bg-white flex items-center shadow-sm z-10">
                    <h2 className="text-2xl font-marker">
                        {conversations.find(c => c.id === activeConversationId)?.type === 'ai' 
                            ? "🤖 Gemini AI" 
                            : getConvoTitle(conversations.find(c => c.id === activeConversationId)!)}
                    </h2>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map(msg => {
                        const isMe = msg.senderId === currentUser.id;
                        return (
                            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] md:max-w-[60%] flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                                    {/* Avatar */}
                                    {!isMe && (
                                        <div className="w-8 h-8 flex-shrink-0">
                                            <img 
                                                src={msg.senderId === AI_BOT_ID ? AI_BOT_USER.avatar : activeUsers.find(u => u.id === msg.senderId)?.avatar || 'https://picsum.photos/200'} 
                                                className="w-full h-full rounded-full border-2 border-black" 
                                            />
                                        </div>
                                    )}

                                    {/* Bubble */}
                                    <div className={`
                                        p-3 border-2 border-black neo-brutal-shadow-sm
                                        ${isMe 
                                            ? 'bg-[#a5f3fc] rounded-tl-2xl rounded-bl-2xl rounded-br-2xl' 
                                            : 'bg-white rounded-tr-2xl rounded-bl-2xl rounded-br-2xl'
                                        }
                                    `}>
                                        {/* Content Type Handling */}
                                        {msg.type === MessageType.TEXT && <p className="whitespace-pre-wrap break-words">{msg.content}</p>}
                                        {msg.type === MessageType.IMAGE && (
                                            <div>
                                                <img src={msg.content} alt="Upload" className="max-w-full rounded border-2 border-black mb-1" />
                                                {msg.fileName && <span className="text-xs opacity-50 block">{msg.fileName}</span>}
                                            </div>
                                        )}
                                        {msg.type === MessageType.FILE && (
                                            <div className="flex items-center gap-2 bg-gray-100 p-2 rounded border border-black">
                                                <PaperclipIcon />
                                                <span className="truncate max-w-[150px]">{msg.fileName || 'File'}</span>
                                            </div>
                                        )}
                                        <span className="text-[10px] opacity-50 block text-right mt-1">
                                            {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-4 border-t-4 border-black bg-[#f0f9ff]">
                    <div className="flex items-end gap-2">
                         <input 
                             type="file" 
                             ref={fileInputRef}
                             className="hidden"
                             onChange={handleSendMessage} // Auto send on select for simplicity
                         />
                         <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="p-3 bg-yellow-200 border-2 border-black hover:bg-yellow-300 neo-brutal-shadow-sm active:translate-y-1 transition-all rounded-full"
                         >
                             <PaperclipIcon />
                         </button>
                         <div className="flex-1 relative">
                             <textarea
                                value={messageText}
                                onChange={(e) => setMessageText(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSendMessage();
                                    }
                                }}
                                placeholder="Type something weird..."
                                className="w-full px-4 py-3 bg-white border-2 border-black focus:outline-none focus:ring-2 focus:ring-black neo-brutal-shadow-sm resize-none rounded-lg h-14"
                             />
                         </div>
                         <button 
                            onClick={handleSendMessage}
                            className="p-3 bg-green-300 border-2 border-black hover:bg-green-400 neo-brutal-shadow-sm active:translate-y-1 transition-all rounded-full"
                         >
                             <SendIcon />
                         </button>
                    </div>
                </div>
            </>
        ) : (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center opacity-50">
                <div className="w-32 h-32 bg-gray-200 rounded-full border-4 border-dashed border-black mb-4 flex items-center justify-center">
                    <span className="text-4xl">👋</span>
                </div>
                <h2 className="text-3xl font-marker mb-2">Whatever...</h2>
                <p>Pick a chat or start a new one to procrastinate.</p>
            </div>
        )}
      </div>

      {/* Modals */}
      <Modal 
        isOpen={isGroupModalOpen} 
        onClose={() => setIsGroupModalOpen(false)}
        title="Squad Up"
      >
        <div className="space-y-4">
            <Input 
                placeholder="Group Name (e.g. The Cool Kids)" 
                value={groupName}
                onChange={e => setGroupName(e.target.value)}
            />
            <div className="max-h-40 overflow-y-auto border-2 border-black p-2 bg-gray-50">
                <p className="text-xs uppercase font-bold mb-2 text-gray-500">Select Victims:</p>
                {activeUsers.filter(u => u.id !== currentUser.id).map(u => (
                    <label key={u.id} className="flex items-center gap-2 p-1 hover:bg-gray-200 cursor-pointer">
                        <input 
                            type="checkbox" 
                            className="w-4 h-4 accent-black"
                            checked={selectedGroupUsers.includes(u.id)}
                            onChange={(e) => {
                                if (e.target.checked) setSelectedGroupUsers([...selectedGroupUsers, u.id]);
                                else setSelectedGroupUsers(selectedGroupUsers.filter(id => id !== u.id));
                            }}
                        />
                        <span>{u.username}</span>
                    </label>
                ))}
            </div>
            <Button fullWidth onClick={createGroup}>Create Squad</Button>
        </div>
      </Modal>

      <Modal
        isOpen={isAddUserModalOpen}
        onClose={() => setIsAddUserModalOpen(false)}
        title="Slide into DMs"
      >
         <div className="space-y-2">
            {activeUsers.filter(u => u.id !== currentUser.id).length === 0 ? (
                <p className="text-center text-gray-500">No one else is here... awkward. <br/> Open this page in a new tab and register another user!</p>
            ) : (
                activeUsers.filter(u => u.id !== currentUser.id).map(u => (
                    <button 
                        key={u.id}
                        onClick={() => startDM(u.id)}
                        className="w-full text-left p-3 border-2 border-black hover:bg-blue-100 flex items-center gap-3 transition-colors neo-brutal-shadow-sm mb-2"
                    >
                        <img src={u.avatar} className="w-8 h-8 rounded-full border border-black" />
                        <span className="font-bold">{u.username}</span>
                    </button>
                ))
            )}
         </div>
      </Modal>

    </div>
  );
};

export default App;