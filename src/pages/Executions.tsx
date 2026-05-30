import React, { useEffect, useState } from "react";
import { db } from "../lib/firebase";
import { collection, query, where, onSnapshot, orderBy, limit } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { Terminal, Activity, CheckCircle, XCircle, Loader2 } from "lucide-react";

export default function Executions() {
  const { user } = useAuth();
  const [executions, setExecutions] = useState<any[]>([]);
  const [selectedExecution, setSelectedExecution] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "executions"),
      where("userId", "==", user.id),
      orderBy("createdAt", "desc"),
      limit(20)
    );

    return onSnapshot(q, (snapshot) => {
      setExecutions(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }, [user]);

  useEffect(() => {
    if (!selectedExecution) return;
    const q = query(
      collection(db, `executions/${selectedExecution.id}/logs`),
      orderBy("createdAt", "asc")
    );

    return onSnapshot(q, (snapshot) => {
      setLogs(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }, [selectedExecution]);

  return (
    <div className="flex h-full">
      {/* Execution List */}
      <div className="w-1/3 border-r border-[#141414] overflow-auto p-6 bg-white/40">
        <h2 className="text-2xl font-bold uppercase mb-6 tracking-tight flex items-center gap-2">
          <Activity className="w-6 h-6" /> Running Nodes
        </h2>
        <div className="space-y-4">
          {executions.map(ex => (
            <div 
              key={ex.id}
              onClick={() => setSelectedExecution(ex)}
              className={`p-4 border-2 cursor-pointer transition-all ${selectedExecution?.id === ex.id ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#141414]/10 hover:border-[#141414]/30'}`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-[10px] font-mono opacity-50">#{ex.id.substring(0,8)}</span>
                {ex.status === "running" ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : ex.status === "completed" ? (
                  <CheckCircle className="w-3 h-3 text-green-500" />
                ) : (
                  <XCircle className="w-3 h-3 text-red-500" />
                )}
              </div>
              <h4 className="font-bold uppercase tracking-tight text-sm truncate">Task: {ex.taskId}</h4>
              <p className="text-[10px] uppercase font-bold opacity-50 mt-1">{ex.status}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Log Console */}
      <div className="flex-1 flex flex-col bg-[#141414] text-[#E4E3E0] font-mono">
        {!selectedExecution ? (
          <div className="flex-1 flex flex-col items-center justify-center opacity-30 italic">
             <Terminal className="w-12 h-12 mb-4" />
             <p>Select a node to inspect logs</p>
          </div>
        ) : (
          <>
            <div className="p-4 border-b border-[#E4E3E0]/20 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-sm">CONSOLE_OUTPUT: {selectedExecution.id}</h3>
                <p className="text-[10px] opacity-50">STATUS: {selectedExecution.status.toUpperCase()}</p>
              </div>
              <div className="text-[10px] bg-green-500/20 text-green-400 px-2 py-1 rounded">LIVE_FEED</div>
            </div>
            <div className="flex-1 overflow-auto p-4 space-y-2 text-xs">
              {logs.map((log, i) => (
                <div key={log.id} className="flex gap-4">
                  <span className="opacity-30">[{new Date(log.createdAt?.seconds * 1000).toLocaleTimeString()}]</span>
                  <span className={log.level === 'error' ? 'text-red-400' : log.level === 'warning' ? 'text-yellow-400' : 'text-green-400'}>
                    {log.level?.toUpperCase()}:
                  </span>
                  <span className="flex-1 break-words">{log.message}</span>
                </div>
              ))}
              {selectedExecution.result && (
                <div className="mt-8 pt-8 border-t border-[#E4E3E0]/20">
                  <h4 className="text-blue-400 font-bold mb-4 uppercase tracking-[0.2em]">FINAL_RESULT_EXPORT:</h4>
                  <div className="bg-white/5 p-4 rounded text-[#E4E3E0] whitespace-pre-wrap leading-relaxed">
                    {selectedExecution.result}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
