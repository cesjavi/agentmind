import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { Plus, Play, History, CheckCircle2, XCircle, Clock, Search } from "lucide-react";
import { motion } from "motion/react";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const { token } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await api.get("/projects", token!);
        setProjects(data);
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    };
    fetchData();
  }, [token]);

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <header className="flex justify-between items-end mb-12">
        <div>
          <h2 className="text-4xl font-bold tracking-tight mb-2 uppercase">Platform Overview</h2>
          <p className="text-[#141414]/60 font-mono italic">System ready. Agents idling.</p>
        </div>
        <button 
          onClick={() => navigate("/projects")}
          className="bg-[#141414] text-[#E4E3E0] px-6 py-3 flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-transform font-bold uppercase tracking-wider"
        >
          <Plus className="w-5 h-5" />
          New Project
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="border border-[#141414] p-6 flex flex-col justify-between h-40 group hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors cursor-pointer">
          <p className="font-mono text-sm opacity-50 uppercase tracking-widest">Active Agents</p>
          <div className="flex justify-between items-baseline">
            <span className="text-6xl font-bold">03</span>
            <span className="text-xs italic bg-[#141414]/10 px-2 py-1 group-hover:bg-[#E4E3E0]/20">STABLE</span>
          </div>
        </div>
        <div className="border border-[#141414] p-6 flex flex-col justify-between h-40 group hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors cursor-pointer">
          <p className="font-mono text-sm opacity-50 uppercase tracking-widest">Total Executions</p>
          <div className="flex justify-between items-baseline">
            <span className="text-6xl font-bold">128</span>
            <span className="text-xs italic bg-green-500/10 text-green-700 px-2 py-1 group-hover:bg-green-500/20 group-hover:text-green-300">92% SUCCESS</span>
          </div>
        </div>
        <div className="border border-[#141414] p-6 flex flex-col justify-between h-40 group hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors cursor-pointer">
          <p className="font-mono text-sm opacity-50 uppercase tracking-widest">Memory Nodes</p>
          <div className="flex justify-between items-baseline">
            <span className="text-6xl font-bold">14k</span>
            <span className="text-xs italic bg-[#141414]/10 px-2 py-1 group-hover:bg-[#E4E3E0]/20">SEMANTIC</span>
          </div>
        </div>
      </div>

      <section>
        <div className="flex items-center justify-between border-b-2 border-[#141414] mb-6 pb-2">
          <h3 className="text-xl font-bold uppercase tracking-tight flex items-center gap-2">
            <History className="w-5 h-5" /> Recent Activity
          </h3>
          <div className="flex gap-4">
             <div className="flex items-center gap-2 text-xs font-bold opacity-40">
                <div className="w-2 h-2 rounded-full bg-green-600"></div> SUCCESS
             </div>
             <div className="flex items-center gap-2 text-xs font-bold opacity-40">
                <div className="w-2 h-2 rounded-full bg-red-600"></div> FAILED
             </div>
          </div>
        </div>

        <div className="space-y-1">
          {projects.length === 0 ? (
            <div className="p-12 border border-dashed border-[#141414]/30 rounded-lg text-center flex flex-col items-center gap-4">
               <Plus className="w-12 h-12 opacity-10" />
               <p className="opacity-50 font-mono italic">No projects found. Create one to begin.</p>
            </div>
          ) : (
            projects.map((proj: any) => (
              <div 
                key={proj.id}
                className="grid grid-cols-12 p-6 border border-[#141414]/20 hover:border-[#141414] transition-all cursor-pointer group hover:bg-white"
              >
                <div className="col-span-5">
                  <h4 className="font-bold text-lg group-hover:underline">{proj.name}</h4>
                  <p className="text-xs opacity-50 tracking-wide uppercase font-mono">ID: {proj.id.substring(0,8)}</p>
                </div>
                <div className="col-span-3 flex items-center">
                   <Clock className="w-4 h-4 mr-2 opacity-30" />
                   <span className="text-sm">2 hours ago</span>
                </div>
                <div className="col-span-2 flex items-center">
                  <span className="bg-green-100 text-green-800 text-[10px] px-2 py-0.5 rounded-full font-bold">COMPLETED</span>
                </div>
                <div className="col-span-2 flex justify-end items-center">
                  <button className="p-2 hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors rounded-full border border-black/10">
                    <Play className="w-4 h-4 fill-current" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
