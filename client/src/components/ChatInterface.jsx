import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, CalendarClock, RefreshCw } from 'lucide-react';

export default function ChatInterface() {
    const [messages, setMessages] = useState([
        { role: 'assistant', content: 'Hello! I am your Smart Calendar Assistant. How can I help you plan your day?' }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isRescheduling, setIsRescheduling] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const runWatcher = async () => {
        setIsRescheduling(true);
        try {
            const response = await fetch('http://localhost:3001/api/watcher/run', { method: 'POST' });
            const data = await response.json();
            if (data.success) {
                setMessages(prev => [...prev, {
                    role: 'assistant',
                    content: `✅ Successfully rescheduled ${data.rescheduled_count} overdue tasks to tomorrow at 9:00 AM.`
                }]);
            } else {
                setMessages(prev => [...prev, { role: 'assistant', content: "Failed to run task watcher." }]);
            }
        } catch (error) {
            console.error(error);
            setMessages(prev => [...prev, { role: 'assistant', content: "Error connecting to server." }]);
        } finally {
            setIsRescheduling(false);
        }
    };

    const sendMessage = async (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        const userMessage = input.trim();
        setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
        setInput('');
        setIsLoading(true);

        try {
            // Get timezone offset or explicit region if needed. 
            // For now we rely on server's default or hardcoded UB time.
            const response = await fetch('http://localhost:3001/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ message: userMessage }),
            });

            const data = await response.json();

            let aiResponseText = "Done!";
            if (data.ai) {
                if (data.ai.action === 'CREATE') {
                    if (data.ai.start_time) {
                        aiResponseText = `I've scheduled "${data.ai.task_name}" for ${new Date(data.ai.start_time).toLocaleString()}.`;
                    } else {
                        aiResponseText = `I've added "${data.ai.task_name}" to your tasks.`;
                    }
                } else if (data.ai.action === 'RESCHEDULE') {
                    aiResponseText = `Rescheduling "${data.ai.task_name}" to ${new Date(data.ai.start_time).toLocaleString()}.`;
                } else if (data.ai.action === 'QUERY') {
                    aiResponseText = `I found ${data.result ? data.result.length : 0} events.`;
                } else if (data.ai.action === 'REPLY') {
                    aiResponseText = data.ai.reply_text;
                } else {
                    aiResponseText = "I processed that for you.";
                }
            } else if (data.error) {
                aiResponseText = `Error: ${data.error}`;
            }

            setMessages(prev => [...prev, { role: 'assistant', content: aiResponseText }]);
        } catch (error) {
            setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I couldn't reach the server." }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-screen max-w-2xl mx-auto bg-background border-x border-zinc-800 shadow-2xl">
            {/* Header */}
            <div className="p-4 border-b border-zinc-800 bg-surface/50 backdrop-blur-md flex items-center gap-3 sticky top-0 z-10">
                <div className="p-2 bg-accent/10 rounded-xl">
                    <CalendarClock className="w-6 h-6 text-accent" />
                </div>
                <div>
                    <h1 className="font-bold text-lg">Calendar Assistant</h1>
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                        <span className="text-xs text-zinc-400">Online • Google Calendar Connected</span>
                    </div>
                </div>
                <button
                    onClick={runWatcher}
                    disabled={isRescheduling}
                    className="ml-auto p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-white"
                    title="Reschedule Overdue Tasks"
                >
                    <RefreshCw className={`w-5 h-5 ${isRescheduling ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-hide">
                {messages.map((msg, idx) => (
                    <div
                        key={idx}
                        className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                            }`}
                    >
                        <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-zinc-700' : 'bg-accent'
                                }`}
                        >
                            {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                        </div>

                        <div
                            className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${msg.role === 'user'
                                ? 'bg-zinc-800 text-zinc-100 rounded-tr-sm'
                                : 'bg-accent/10 text-zinc-100 border border-accent/20 rounded-tl-sm'
                                }`}
                        >
                            <p className="leading-relaxed text-sm">{msg.content}</p>
                        </div>
                    </div>
                ))}
                {isLoading && (
                    <div className="flex items-center gap-2 text-zinc-500 text-sm ml-12">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Thinking...</span>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 bg-surface/50 backdrop-blur-md border-t border-zinc-800">
                <form onSubmit={sendMessage} className="relative flex items-center gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Type a task (e.g., 'Meeting with Sarah tomorrow at 10am')..."
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-accent/50 transition-all placeholder:text-zinc-600"
                    />
                    <button
                        type="submit"
                        disabled={isLoading || !input.trim()}
                        className="absolute right-2 p-2 bg-accent text-white rounded-lg hover:bg-accent/90 disabled:opacity-50 disabled:hover:bg-accent transition-colors"
                    >
                        <Send size={16} />
                    </button>
                </form>
            </div>
        </div>
    );
}
