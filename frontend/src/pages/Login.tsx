import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Book } from 'lucide-react';
import { API_BASE } from '../api';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Login failed');
      }

      // Save secure data to localStorage
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('role', data.role);
      localStorage.setItem('role_id', data.role_id);
      localStorage.setItem('user_id', data.user_id);

      // Redirect based on backend role resolution
      if (data.role === 'teacher') {
        navigate('/teacher');
      } else if (data.role === 'student') {
        navigate('/student'); // pending implementation
      } else if (data.role === 'admin') {
        navigate('/admin'); // pending implementation
      } else {
        setError('Unknown role');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-primary-base flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md bg-primary-panel p-8 rounded-2xl shadow-xl border border-white border-opacity-10">
        <div className="flex flex-col items-center mb-8">
          <Book className="text-accent-cyan mb-4" size={48} />
          <h1 className="text-3xl font-bold text-white tracking-wide">EduDash</h1>
          <p className="text-accent-muted text-sm mt-2">Sign in to your dashboard</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500 bg-opacity-10 border border-red-500 rounded-lg text-red-500 text-sm text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-accent-muted text-xs uppercase tracking-wider font-semibold mb-1.5" htmlFor="email">Email Address</label>
            <input 
              id="email"
              type="email" 
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-primary-base border border-opacity-30 border-accent-muted text-white py-3 px-4 rounded-lg focus:outline-none focus:ring-1 focus:ring-accent-cyan transition-shadow shadow-sm hover:shadow-md"
              placeholder="e.g. teacher1@school.com"
            />
          </div>
          
          <div>
            <label className="block text-accent-muted text-xs uppercase tracking-wider font-semibold mb-1.5" htmlFor="password">Password</label>
            <input 
              id="password"
              type="password" 
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-primary-base border border-opacity-30 border-accent-muted text-white py-3 px-4 rounded-lg focus:outline-none focus:ring-1 focus:ring-accent-cyan transition-shadow shadow-sm hover:shadow-md"
              placeholder="••••••••"
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3 mt-4 rounded-lg bg-accent-cyan text-primary-base font-bold text-lg hover:bg-opacity-90 transition-all flex justify-center items-center shadow-md"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-base"></div>
            ) : "Secure Login"}
          </button>
        </form>
        
        <div className="mt-6 text-center text-xs text-accent-muted">
          System Authorized Access Only
        </div>
      </div>
    </div>
  );
}
