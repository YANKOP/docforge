"use client";

import { useState, useCallback } from "react";
import { BookOpen, Copy, Check, RotateCcw, Sparkles, FileText, Code, Globe, Hash, Braces } from "lucide-react";

interface DocResult { language: string; docType: string; functions: number; output: string; stats: { totalFunctions: number; totalParams: number; inputLines: number }; }

const DOC_TYPES = [
  { id: "readme", label: "README", icon: FileText },
  { id: "jsdoc", label: "JSDoc/Docstring", icon: Code },
  { id: "api", label: "API Docs", icon: Globe },
];

const SAMPLE_CODE = `export function fetchUsers(page: number, limit: number): Promise<User[]> {
  return fetch(\`/api/users?page=\${page}&limit=\${limit}\`)
    .then(res => res.json());
}

export async function createUser(data: { name: string; email: string }): Promise<User> {
  const response = await fetch('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return response.json();
}

export function deleteUser(id: string): Promise<void> {
  return fetch(\`/api/users/\${id}\`, { method: 'DELETE' }).then(() => {});
}`;

export default function Home() {
  const [input, setInput] = useState("");
  const [docType, setDocType] = useState("readme");
  const [result, setResult] = useState<DocResult | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = useCallback(async () => {
    if (!input.trim()) return;
    setIsGenerating(true);
    try {
      const res = await fetch("/api/process", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ input, docType }) });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setResult(data);
    } catch (err) { console.error(err); }
    finally { setIsGenerating(false); }
  }, [input, docType]);

  const handleCopy = () => { if (result?.output) { navigator.clipboard.writeText(result.output); setCopied(true); setTimeout(() => setCopied(false), 2000); } };
  const loadSample = () => { setInput(SAMPLE_CODE); setResult(null); };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800/60 bg-[#0c0e14]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-slate-500 to-gray-600 flex items-center justify-center"><BookOpen size={16} className="text-white" /></div>
            <div><h1 className="text-base font-bold text-white tracking-tight">DocForge</h1><p className="text-[10px] text-slate-500 uppercase tracking-widest">AI Documentation Generator</p></div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={loadSample} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"><Sparkles size={12} /> Sample</button>
            <button onClick={handleCopy} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors">{copied ? <Check size={12} /> : <Copy size={12} />} Copy</button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-6">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="text-xs text-slate-500">Doc Type:</span>
          {DOC_TYPES.map(d => (
            <button key={d.id} onClick={() => setDocType(d.id)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${docType === d.id ? "bg-slate-500/20 text-slate-300 border border-slate-500/30" : "bg-slate-800/50 text-slate-400 hover:text-slate-300"}`}>
              <d.icon size={12} /> {d.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-white mb-2">Source Code</h3>
            <textarea value={input} onChange={e => setInput(e.target.value)} placeholder="Paste your code here..." className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-sm font-mono text-slate-300 placeholder-slate-500 focus:outline-none focus:border-slate-500 h-80 resize-none" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white mb-2">Generated Documentation</h3>
            <div className="w-full bg-slate-800/30 border border-slate-700/50 rounded-xl px-4 py-3 h-80 overflow-auto">
              {result ? <pre className="text-sm font-mono text-slate-300 whitespace-pre-wrap">{result.output}</pre> : <p className="text-sm text-slate-500 text-center py-20">Documentation will appear here</p>}
            </div>
          </div>
        </div>

        <button onClick={handleGenerate} disabled={isGenerating || !input.trim()} className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-slate-500 to-gray-600 text-white font-semibold text-sm hover:from-slate-600 hover:to-gray-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed mb-6">
          {isGenerating ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Generating...</> : <><BookOpen size={14} /> Generate Documentation</>}
        </button>

        {result && (
          <div className="grid grid-cols-3 gap-3">
            {[{ icon: Braces, label: "Functions", value: result.stats.totalFunctions }, { icon: Hash, label: "Parameters", value: result.stats.totalParams }, { icon: FileText, label: "Source Lines", value: result.stats.inputLines }].map(s => (
              <div key={s.label} className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-500/10 flex items-center justify-center"><s.icon size={14} className="text-slate-400" /></div>
                <div><p className="text-lg font-bold text-white">{s.value}</p><p className="text-[10px] text-slate-500 uppercase">{s.label}</p></div>
              </div>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800/40 py-4">
        <p className="text-center text-[10px] text-slate-600">DocForge — Built with MiMo v2 • Next.js 15 • Tailwind CSS</p>
      </footer>
    </div>
  );
}
