import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../services/api";
import { useNavigate } from "react-router-dom";
import { BrainCircuit, Loader2 } from "lucide-react";
import { motion } from "motion/react";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    
    try {
      const endpoint = isLogin ? "/auth/login" : "/auth/register";
      const body = isLogin ? { email, password } : { email, password, name };
      const data = await api.post(endpoint, body);
      login(data.token, data.user);
      navigate("/");
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] flex flex-col items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-[#141414] rounded-sm flex items-center justify-center mb-4">
            <BrainCircuit className="text-[#E4E3E0] w-10 h-10" />
          </div>
          <h1 className="text-3xl font-bold tracking-tighter uppercase mb-1">AgentMind</h1>
          <p className="text-sm opacity-50 italic">The Next Evolution of AI Orchestration</p>
        </div>

        <form 
          onSubmit={handleSubmit}
          className="bg-white border-2 border-[#141414] p-8 space-y-6 shadow-[8px_8px_0px_#141414]"
        >
          <div className="flex border-b border-[#141414]">
            <button
              type="button"
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-3 text-sm font-bold uppercase transition-colors ${isLogin ? 'bg-[#141414] text-white' : 'hover:bg-[#141414]/5'}`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-3 text-sm font-bold uppercase transition-colors ${!isLogin ? 'bg-[#141414] text-white' : 'hover:bg-[#141414]/5'}`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-100 border border-red-500 text-red-700 text-xs font-bold uppercase tracking-tight">
              {error}
            </div>
          )}

          {!isLogin && (
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase opacity-50 tracking-widest pl-1">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border-b-2 border-[#141414] p-2 focus:outline-none focus:bg-[#141414]/5 transition-colors"
                placeholder="Agent Smith"
                required
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase opacity-50 tracking-widest pl-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border-b-2 border-[#141414] p-2 focus:outline-none focus:bg-[#141414]/5 transition-colors"
              placeholder="operator@nexus.core"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase opacity-50 tracking-widest pl-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border-b-2 border-[#141414] p-2 focus:outline-none focus:bg-[#141414]/5 transition-colors"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#141414] text-white py-4 font-bold uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-transform flex justify-center items-center gap-3 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : isLogin ? "Initialize Session" : "Deploy Operator"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
