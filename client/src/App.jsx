import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { ShieldCheck, User, Activity } from 'lucide-react';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Admin from './pages/Admin';

function Navbar() {
  return (
    <nav className="glass-card shadow-sm sticky top-0 z-50 rounded-b-2xl border-x-0 border-t-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <Link to="/" className="flex-shrink-0 flex items-center gap-2 group">
              <div className="bg-primary-500/20 p-2 rounded-xl group-hover:bg-primary-500/30 transition-colors">
                <ShieldCheck className="h-6 w-6 text-primary-400" />
              </div>
              <span className="font-bold text-xl tracking-tight text-white">GigShield<span className="text-primary-400">Pro</span></span>
            </Link>
          </div>
          <div className="flex items-center space-x-6">
            <Link to="/" className="text-gray-300 hover:text-white transition-colors flex items-center gap-2">
              <User className="h-4 w-4" /> <span className="hidden sm:inline">Worker</span>
            </Link>
            <Link to="/admin" className="text-gray-300 hover:text-white transition-colors flex items-center gap-2">
              <Activity className="h-4 w-4" /> <span className="hidden sm:inline">Admin</span>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

function App() {
  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-background text-gray-100">
        <Navbar />
        <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
          <Routes>
            <Route path="/" element={<Onboarding />} />
            <Route path="/dashboard/:workerId" element={<Dashboard />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
