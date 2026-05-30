import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { Plus, Play, Trash2, Folder, Loader2 } from "lucide-react";
import { orchestrate } from "../services/orchestrator";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";

export default function Projects() {
  const { token, user } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState<string | null>(null);

  const fetchProjects = async () => {
    try {
      const data = await api.get("/projects", token!);
      setProjects(data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProjects();
  }, [token]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;
    try {
      await api.post("/projects", { name }, token!);
      setName("");
      fetchProjects();
    } catch (e) {
      console.error(e);
    }
  };

  const handleRunTask = async (projectId: string) => {
    const taskTitle = prompt("What task should the agents perform for this project?");
    if (!taskTitle) return;

    setExecuting(projectId);
    try {
      // 1. Create task
      const taskRes = await addDoc(collection(db, "tasks"), {
        projectId,
        title: taskTitle,
        status: "in_progress",
        userId: user!.id,
        createdAt: serverTimestamp(),
      });

      // 2. Create execution
      const executionRes = await addDoc(collection(db, "executions"), {
        taskId: taskRes.id,
        projectId,
        status: "running",
        userId: user!.id,
        createdAt: serverTimestamp(),
      });

      // 3. Start orchestration
      await orchestrate(taskTitle, {
        userId: user!.id,
        projectId,
        taskId: taskRes.id,
        executionId: executionRes.id,
      });

      alert("Execution started! You can view logs in the dashboard.");
    } catch (e) {
      console.error(e);
      alert("Failed to start execution");
    } finally {
      setExecuting(null);
    }
  };

  if (loading) return <div className="p-8 font-mono animate-pulse uppercase">Syncing with cluster...</div>;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h2 className="text-4xl font-bold tracking-tight mb-12 uppercase border-b-4 border-[#141414] pb-2 inline-block">Project Infrastructure</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Create Form */}
        <section className="bg-white border-2 border-[#141414] p-8 shadow-[8px_8px_0px_#141414]">
          <h3 className="text-xl font-bold uppercase mb-6 flex items-center gap-2">
            <Plus className="w-5 h-5" /> Provision New Project
          </h3>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase opacity-50 tracking-widest pl-1">Namespace / Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border-b-2 border-[#141414] p-2 focus:outline-none focus:bg-[#141414]/5 transition-colors"
                placeholder="Market Analysis 2024"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-[#141414] text-white py-3 font-bold uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-transform"
            >
              Initialize Project
            </button>
          </form>
        </section>

        {/* Project List */}
        <div className="space-y-4">
          {projects.map((proj) => (
            <div 
              key={proj.id}
              className="border-2 border-[#141414] bg-white p-6 relative group"
            >
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Folder className="w-4 h-4 text-[#141414]/40" />
                    <h4 className="font-bold text-lg uppercase tracking-tight">{proj.name}</h4>
                  </div>
                  <p className="text-[10px] font-mono opacity-50 uppercase tracking-widest">PROJ-{proj.id.substring(0,8)}</p>
                </div>
                <button
                  onClick={() => handleRunTask(proj.id)}
                  disabled={!!executing}
                  className="bg-[#141414] text-white p-3 hover:bg-green-600 transition-colors disabled:opacity-50"
                >
                  {executing === proj.id ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Play className="w-5 h-5 fill-current" />
                  )}
                </button>
              </div>
              <div className="mt-4 pt-4 border-t border-[#141414]/10 flex justify-between items-center">
                <span className="text-[10px] font-bold opacity-30 italic">CREATED: {new Date(proj.createdAt?._seconds * 1000).toLocaleDateString()}</span>
                <button className="text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                   <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {projects.length === 0 && (
            <p className="text-center italic opacity-50 py-12 border-2 border-dashed border-[#141414]/20">No projects deployed in this sector.</p>
          )}
        </div>
      </div>
    </div>
  );
}
