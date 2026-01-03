import { useState, useEffect } from 'react'
import ChatInterface from './components/ChatInterface'
import { Calendar } from 'lucide-react'

function App() {
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        // Check URL params for auth success (simple demo approach)
        const params = new URLSearchParams(window.location.search);
        if (params.get('auth') === 'success') {
            setIsAuthenticated(true);
            // Clean URL
            window.history.replaceState({}, document.title, "/");
        }
    }, []);

    const handleLogin = () => {
        window.location.href = `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/auth/google`;
    };

    if (isAuthenticated) {
        return <ChatInterface />;
    }

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-background text-primary p-4">
            <div className="max-w-md w-full text-center space-y-8">
                <div className="flex justify-center mb-8">
                    <div className="p-4 bg-accent/20 rounded-full animate-bounce-slow">
                        <Calendar className="w-16 h-16 text-accent" />
                    </div>
                </div>

                <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
                    Smart Calendar Assistant
                </h1>

                <p className="text-zinc-400 text-lg">
                    Connect your Google Calendar to manage tasks, schedule meetings, and organize your day with AI.
                </p>

                <button
                    onClick={handleLogin}
                    className="w-full group mt-8 relative inline-flex items-center justify-center px-8 py-4 text-base font-semibold text-white transition-all duration-200 bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 hover:border-zinc-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zinc-900"
                >
                    <img
                        src="https://www.svgrepo.com/show/475656/google-color.svg"
                        className="w-6 h-6 mr-3"
                        alt="Google"
                    />
                    Sign in with Google
                </button>

                <p className="text-xs text-zinc-600 mt-8">
                    By connecting, you agree to grant access to your Calendar events for scheduling purposes.
                </p>
            </div>
        </div>
    )
}

export default App
