import { useState, useEffect, useRef } from 'react';
import { X, Sparkles, ExternalLink, BookOpen, Loader2, AlertCircle } from 'lucide-react';
import { apiFetch } from '../../api';

interface Props {
  moduleId: number;
  moduleName: string;
  subjectName: string;
  studentId: string;
  onClose: () => void;
}

// Very lightweight markdown renderer — bold, headers, bullets, links
function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let key = 0;

  const renderInline = (text: string) => {
    // Bold **text**
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((p, i) =>
      p.startsWith('**') && p.endsWith('**')
        ? <strong key={i} className="text-white font-semibold">{p.slice(2, -2)}</strong>
        : <span key={i}>{p}</span>
    );
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith('## ')) {
      elements.push(
        <h2 key={key++} className="text-lg font-bold text-cyan-400 mt-6 mb-2 flex items-center gap-2">
          {line.slice(3)}
        </h2>
      );
    } else if (line.startsWith('# ')) {
      elements.push(
        <h1 key={key++} className="text-xl font-bold text-white mt-4 mb-2">{line.slice(2)}</h1>
      );
    } else if (line.startsWith('### ')) {
      elements.push(
        <h3 key={key++} className="text-base font-semibold text-purple-300 mt-3 mb-1">{line.slice(4)}</h3>
      );
    } else if (line.match(/^[-*]\s/)) {
      // Check if this line contains a URL
      const urlMatch = line.match(/https?:\/\/[^\s)]+/);
      if (urlMatch) {
        const url = urlMatch[0];
        elements.push(
          <li key={key++} className="ml-4 text-gray-300 text-sm mb-1 flex items-start gap-2">
            <span className="text-cyan-400 mt-0.5">•</span>
            <span>
              {renderInline(line.replace(/^[-*]\s/, '').replace(url, ''))}
              <a href={url} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 underline underline-offset-2 break-all">
                {url} <ExternalLink size={11} />
              </a>
            </span>
          </li>
        );
      } else {
        elements.push(
          <li key={key++} className="ml-4 text-gray-300 text-sm mb-1 flex items-start gap-2">
            <span className="text-cyan-400 mt-0.5">•</span>
            <span>{renderInline(line.replace(/^[-*]\s/, ''))}</span>
          </li>
        );
      }
    } else if (line.match(/^\d+\.\s/)) {
      elements.push(
        <li key={key++} className="ml-4 text-gray-300 text-sm mb-1 list-decimal">
          {renderInline(line.replace(/^\d+\.\s/, ''))}
        </li>
      );
    } else if (line.match(/^\*\*[^*]+\*\*:/)) {
      // Label: value pattern like **URL**: https://...
      const urlMatch = line.match(/https?:\/\/[^\s)]+/);
      if (urlMatch) {
        const url = urlMatch[0];
        const label = line.split('**:')[0].replace(/\**/g, '').trim();
        elements.push(
          <div key={key++} className="text-sm mb-1">
            <span className="text-gray-400 font-semibold">{label}: </span>
            <a href={url} target="_blank" rel="noopener noreferrer"
              className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 break-all inline-flex items-center gap-1">
              {url} <ExternalLink size={11} />
            </a>
          </div>
        );
      } else {
        elements.push(
          <p key={key++} className="text-sm text-gray-300 mb-1">{renderInline(line)}</p>
        );
      }
    } else if (line.trim() === '') {
      elements.push(<div key={key++} className="h-1" />);
    } else if (line.match(/^---+$/)) {
      elements.push(<hr key={key++} className="border-white/10 my-4" />);
    } else {
      // Check for URLs in regular paragraphs
      const urlMatch = line.match(/https?:\/\/[^\s)]+/);
      if (urlMatch) {
        const url = urlMatch[0];
        elements.push(
          <p key={key++} className="text-sm text-gray-300 mb-1 leading-relaxed">
            {renderInline(line.replace(url, ''))}
            <a href={url} target="_blank" rel="noopener noreferrer"
              className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 break-all inline-flex items-center gap-1">
              {url} <ExternalLink size={11} />
            </a>
          </p>
        );
      } else {
        elements.push(
          <p key={key++} className="text-sm text-gray-300 mb-1 leading-relaxed">
            {renderInline(line)}
          </p>
        );
      }
    }
  }

  return <div>{elements}</div>;
}

export default function LearningPathModal({ moduleId, moduleName, subjectName, studentId, onClose }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roadmap, setRoadmap] = useState<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const generate = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await apiFetch('/ai/learning-path', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ module_id: moduleId, student_id: parseInt(studentId) }),
        });
        setRoadmap(data);
      } catch (err: any) {
        setError(err.message ?? 'Failed to generate learning path');
      } finally {
        setLoading(false);
      }
    };
    generate();

    // Close on Escape
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [moduleId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)' }}>
      <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden shadow-2xl"
        style={{ backgroundColor: '#161b22', border: '1px solid rgba(32,171,220,0.25)' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'linear-gradient(135deg, rgba(32,171,220,0.1), rgba(155,81,224,0.05))' }}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl" style={{ backgroundColor: 'rgba(32,171,220,0.15)' }}>
              <Sparkles size={20} className="text-cyan-400" />
            </div>
            <div>
              <h2 className="font-bold text-white text-base leading-tight">AI Learning Path</h2>
              <p className="text-xs text-gray-400">{subjectName} · {moduleName}</p>
            </div>
          </div>
          <button onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors text-gray-400">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
              <div className="relative">
                <div className="h-16 w-16 rounded-full border-2 border-cyan-500/20 flex items-center justify-center"
                  style={{ background: 'radial-gradient(circle, rgba(32,171,220,0.1), transparent)' }}>
                  <Loader2 size={28} className="text-cyan-400 animate-spin" />
                </div>
                <div className="absolute inset-0 rounded-full animate-ping border border-cyan-500/20" />
              </div>
              <div className="text-center">
                <p className="text-white font-semibold">Generating your personalised roadmap…</p>
                <p className="text-gray-400 text-sm mt-1">Using AI to curate resources for <span className="text-cyan-400">{moduleName}</span></p>
              </div>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <AlertCircle size={36} className="text-red-400" />
              <p className="text-red-400 font-semibold">Failed to generate</p>
              <p className="text-gray-400 text-sm text-center max-w-xs">{error}</p>
              <p className="text-xs text-gray-500 mt-1">Make sure GROQ_API_KEY is set in backend/.env</p>
            </div>
          ) : roadmap ? (
            <div>
              <div className="flex items-center gap-3 mb-5 p-3 rounded-xl"
                style={{ backgroundColor: 'rgba(32,171,220,0.08)', border: '1px solid rgba(32,171,220,0.15)' }}>
                <BookOpen size={16} className="text-cyan-400 shrink-0" />
                <p className="text-xs text-gray-300">
                  Personalised roadmap for <strong className="text-white">{roadmap.module_name}</strong> in{' '}
                  <strong className="text-white">{roadmap.subject_name}</strong> · Class <strong className="text-cyan-400">{roadmap.class_no}</strong>
                </p>
              </div>
              <MarkdownRenderer content={roadmap.content} />
            </div>
          ) : null}
        </div>

        {/* Footer */}
        {!loading && !error && (
          <div className="flex items-center justify-between px-6 py-3"
            style={{ borderTop: '1px solid rgba(255,255,255,0.06)', backgroundColor: '#0d1117' }}>
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <Sparkles size={11} /> AI-generated · External links open in new tab
            </p>
            <button onClick={onClose}
              className="text-xs font-semibold px-4 py-1.5 rounded-lg transition-colors"
              style={{ backgroundColor: 'rgba(32,171,220,0.15)', color: '#20ABDC' }}>
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
