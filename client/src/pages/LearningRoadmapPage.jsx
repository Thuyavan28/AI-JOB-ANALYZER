import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, Play, CheckCircle, Clock, ExternalLink,
  ChevronDown, ChevronUp, Mic, Star, Zap, Target,
  ArrowRight, TrendingUp, Map, Award, AlertCircle, Lock,
  Brain, Briefcase, FileText, Code, CheckSquare, List,
  Sparkles, Cpu, Search
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';

// ── Animated Number ──────────────────────────────────────────────────
function AnimCount({ value, duration = 900 }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!value) return;
    let s = 0; const step = value / (duration / 16);
    const t = setInterval(() => {
      s += step; if (s >= value) { setN(Math.round(value)); clearInterval(t); } else setN(Math.round(s));
    }, 16);
    return () => clearInterval(t);
  }, [value]);
  return <span>{n}</span>;
}

// ── Priority config ───────────────────────────────────────────────────
const PRI = {
  high:     { color: '#ef4444', bg: 'rgba(239,68,68,0.08)',  border: 'rgba(239,68,68,0.2)',   label: 'High Priority', icon: AlertCircle },
  medium:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)',  label: 'Medium Priority', icon: Target },
  low:      { color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.2)',  label: 'Low Priority', icon: CheckSquare },
  critical: { color: '#dc2626', bg: 'rgba(220,38,38,0.08)',  border: 'rgba(220,38,38,0.2)',   label: 'Critical', icon: Zap },
};

const STATUS = {
  'not-started':         { icon: Clock, label: 'Not Started',          color: 'var(--text-muted)' },
  'in-progress':         { icon: TrendingUp, label: 'In Progress',           color: '#f59e0b' },
  'ready-for-interview': { icon: Target, label: 'Ready for Interview',   color: '#6366f1' },
  'completed':           { icon: CheckCircle, label: 'Completed',             color: '#10b981' },
  'verified':            { icon: Star, label: 'Verified',              color: '#f59e0b' },
};

const RESOURCE_ICONS = { documentation: BookOpen, video: Play, course: Award, github: Code, practice: Briefcase, default: ExternalLink };

export default function LearningRoadmapPage() {
  const [analyses, setAnalyses]         = useState([]);
  const [selectedId, setSelectedId]     = useState('');
  const [roadmap, setRoadmap]           = useState([]);
  const [loading, setLoading]           = useState(true);
  const [expandedId, setExpandedId]     = useState(null);
  const [view, setView]                 = useState('roadmap'); // 'roadmap' | 'list'
  const [generating, setGenerating]        = useState(false);
  const [generateMsg, setGenerateMsg]      = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/analyses').then(({ data }) => {
      const done = (data.analyses || []).filter(a => a.status === 'completed');
      setAnalyses(done);
      if (done.length > 0) { setSelectedId(done[0].id); loadRoadmap(done[0].id); }
      else setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const loadRoadmap = async (id) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/learning/roadmap/${id}`);
      setRoadmap(data.roadmap || []);
    } catch { toast.error('Failed to load roadmap.'); }
    finally { setLoading(false); }
  };

  const generateRoadmap = async () => {
    if (!selectedId) return;
    setGenerating(true);
    setGenerateMsg('Connecting to AI (keys 4 & 5)...');
    try {
      setGenerateMsg('Analyzing gaps (Skills, Keywords, ATS)...');
      const { data } = await api.post(`/learning/generate/${selectedId}`);
      if (data.already_exists) {
        toast('Roadmap already exists — reloading...', { icon: '🔄' });
        await loadRoadmap(selectedId);
      } else if (data.roadmap?.length === 0) {
        toast.success('You have a 100% perfect match. Ready for this job!');
      } else {
        toast.success(data.message || `Roadmap generated!`);
        setRoadmap(data.roadmap || []);
      }
    } catch (e) {
      toast.error(e.response?.data?.error || 'Generation failed — try again.');
    } finally {
      setGenerating(false);
      setGenerateMsg('');
    }
  };

  const startLearning = async (id, name) => {
    try { await api.post('/learning/start', { learning_plan_id: id }); toast.success(`Started: ${name}`); loadRoadmap(selectedId); }
    catch(e) { toast.error(e.response?.data?.error || 'Failed'); }
  };

  const markComplete = async (id, name) => {
    try { await api.post(`/learning/${id}/complete`); toast.success(`${name} complete! Ready for mock interview.`); loadRoadmap(selectedId); }
    catch(e) { toast.error('Failed to mark complete.'); }
  };

  // Group by priority
  const groups = { high: [], medium: [], low: [], critical: [] };
  roadmap.forEach(p => { const k = p.priority || 'medium'; if (groups[k]) groups[k].push(p); });

  const totalHours = roadmap.reduce((s, p) => s + (p.estimated_hours || 0), 0);
  const doneCount  = roadmap.filter(p => ['completed','verified'].includes(p.status)).length;
  const progress   = roadmap.length > 0 ? Math.round((doneCount / roadmap.length) * 100) : 0;
  const inProgress = roadmap.filter(p => p.status === 'in-progress').length;

  return (
    <div className="fade-in" style={{ maxWidth: 1100, margin: '0 auto' }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(99,102,241,0.4)' }}>
              <Map size={20} color="white" />
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: 'var(--text-primary)', fontFamily: 'Outfit,sans-serif' }}>
              Learning Roadmap
            </h1>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>A personalized, AI-driven plan to reach a 100% ATS score.</p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          {analyses.length > 1 && (
            <select className="form-input form-select" style={{ fontSize: 13, height: 40, borderRadius: 12, paddingLeft: 12, paddingRight: 32, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-primary)' }}
              value={selectedId} onChange={e => { setSelectedId(e.target.value); loadRoadmap(e.target.value); }}>
              {analyses.map(a => <option key={a.id} value={a.id} style={{ background: '#0f172a' }}>{a.jobs?.title} ({a.overall_score}% match)</option>)}
            </select>
          )}
          {/* View toggle */}
          <div style={{ display: 'flex', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: 4 }}>
            {[{ k:'roadmap', label:'Timeline', icon: Map }, { k:'list', label:'List', icon: List }].map(v => (
              <button key={v.k} onClick={() => setView(v.k)} style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
                background: view === v.k ? 'rgba(99,102,241,0.15)' : 'transparent',
                color: view === v.k ? '#818cf8' : 'var(--text-muted)',
                transition: 'all 0.2s',
              }}>
                <v.icon size={14} /> {v.label}
              </button>
            ))}
          </div>
          <button className="btn btn-primary" onClick={() => navigate('/job-analyzer')} style={{ gap: 8, height: 40, padding: '0 16px', borderRadius: 12 }}>
            <Zap size={14} /> New Analysis
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '80px 20px' }}>
          <div style={{ width: 48, height: 48, border: '3px solid rgba(99,102,241,0.15)', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Structuring your personalized roadmap...</div>
        </div>
      ) : roadmap.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', maxWidth: 540, margin: '0 auto', background: 'rgba(255,255,255,0.02)', borderRadius: 24, border: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ width: 64, height: 64, borderRadius: 20, background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
            <Brain size={32} color="#818cf8" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 12, fontFamily: 'Outfit,sans-serif' }}>No Learning Plan Yet</div>
          <div style={{ color: 'var(--text-muted)', marginBottom: 28, fontSize: 14, lineHeight: 1.6 }}>
            You have an active analysis, but the roadmap hasn't been generated yet. Let AI analyze your skill gaps, missing keywords, and formatting issues to create a step-by-step plan.
          </div>

          {/* Generate button — primary action */}
          {selectedId && (
            <div style={{ marginBottom: 24 }}>
              <button
                onClick={generateRoadmap}
                disabled={generating}
                style={{
                  padding: '14px 32px', borderRadius: 14, border: 'none', cursor: generating ? 'not-allowed' : 'pointer',
                  background: generating ? 'rgba(99,102,241,0.3)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  color: 'white', fontSize: 15, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 10,
                  boxShadow: generating ? 'none' : '0 8px 30px rgba(99,102,241,0.4)',
                  transition: 'all 0.3s',
                }}
              >
                {generating ? (
                  <>
                    <div style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                    Generating Plan...
                  </>
                ) : (
                  <>
                    <Sparkles size={18} /> Generate AI Roadmap
                  </>
                )}
              </button>
              {generateMsg && (
                <div style={{ marginTop: 12, fontSize: 13, color: '#818cf8', animation: 'pulse 1.5s ease infinite', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <Cpu size={14} /> {generateMsg}
                </div>
              )}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button onClick={() => navigate('/job-analyzer')} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-primary)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
              <Search size={14} /> Run New Analysis
            </button>
          </div>
        </div>

      ) : (
        <>
          {/* ── Stats Row ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
            {[
              { label: 'Action Items', value: roadmap.length, color: '#6366f1', icon: Target },
              { label: 'Estimated Hours', value: totalHours, color: '#f59e0b', icon: Clock, suffix: 'h' },
              { label: 'Completed', value: doneCount, color: '#10b981', icon: CheckCircle },
              { label: 'In Progress', value: inProgress, color: '#a78bfa', icon: TrendingUp },
            ].map(s => (
              <div key={s.label} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 16, padding: '20px', display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: `${s.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${s.color}30` }}>
                  <s.icon size={20} color={s.color} />
                </div>
                <div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: s.color, fontFamily: 'Outfit,sans-serif' }}><AnimCount value={s.value} />{s.suffix}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* ── Progress Bar ── */}
          <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 16, padding: '20px 24px', marginBottom: 32 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>Overall Completion</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{doneCount} of {roadmap.length} items finished</div>
              </div>
              <span style={{ fontSize: 18, fontWeight: 900, color: '#10b981', fontFamily: 'Outfit,sans-serif' }}>{progress}%</span>
            </div>
            <div style={{ height: 10, borderRadius: 99, background: 'rgba(255,255,255,0.05)', overflow: 'hidden', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.2)' }}>
              <div style={{ height: '100%', width: `${progress}%`, background: 'linear-gradient(90deg, #6366f1, #10b981)', borderRadius: 99, transition: 'width 1.2s cubic-bezier(0.22,1,0.36,1)', boxShadow: '0 0 12px rgba(99,102,241,0.5)' }} />
            </div>
          </div>

          {/* ── ROADMAP VIEW ── */}
          {view === 'roadmap' ? (
            <div style={{ paddingLeft: 12 }}>
              {(['critical','high','medium','low']).filter(k => groups[k]?.length > 0).map((priority, si) => {
                const cfg = PRI[priority];
                const items = groups[priority];
                const PIcon = cfg.icon;
                return (
                  <div key={priority} style={{ marginBottom: 40 }}>
                    {/* Priority Label */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <PIcon size={18} color={cfg.color} />
                        <div style={{ fontSize: 16, fontWeight: 800, color: cfg.color, letterSpacing: '0.03em' }}>{cfg.label}</div>
                      </div>
                      <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${cfg.color}30, transparent)` }} />
                      <span style={{ fontSize: 11, color: cfg.color, fontWeight: 700, background: cfg.bg, padding: '4px 12px', borderRadius: 99, border: `1px solid ${cfg.border}` }}>{items.length} step{items.length !== 1 ? 's' : ''}</span>
                    </div>

                    {/* Timeline */}
                    <div style={{ position: 'relative', paddingLeft: 32 }}>
                      {/* Vertical spine */}
                      <div style={{ position: 'absolute', left: 15, top: 10, bottom: -20, width: 2, background: `linear-gradient(180deg, ${cfg.color}50, transparent)`, borderRadius: 2 }} />

                      {items.map((plan, i) => {
                        const st = STATUS[plan.status] || STATUS['not-started'];
                        const isExpanded = expandedId === plan.id;
                        const isLast = i === items.length - 1;
                        const StIcon = st.icon;
                        
                        // Check if it's a meta-skill (like ATS Optimization)
                        const isMeta = plan.skill_name.includes('Resume') || plan.skill_name.includes('ATS');
                        
                        return (
                          <div key={plan.id} style={{ position: 'relative', marginBottom: isLast ? 0 : 20 }}>
                            {/* Node Dot */}
                            <div style={{ position: 'absolute', left: -24, top: 22, width: 14, height: 14, borderRadius: '50%', background: plan.status === 'completed' || plan.status === 'verified' ? '#10b981' : cfg.color, border: '3px solid var(--bg-base)', boxShadow: `0 0 0 1px ${cfg.color}40`, zIndex: 1 }}>
                            </div>

                            {/* Card */}
                            <div style={{ background: isMeta ? 'linear-gradient(135deg, rgba(99,102,241,0.05), rgba(139,92,246,0.02))' : 'rgba(255,255,255,0.02)', border: `1px solid ${isMeta ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.05)'}`, borderRadius: 16, overflow: 'hidden', transition: 'all 0.2s', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}>
                              
                              {/* Card Header */}
                              <div style={{ padding: '16px 20px', cursor: 'pointer', display: 'flex', gap: 16, alignItems: 'flex-start' }}
                                onClick={() => setExpandedId(isExpanded ? null : plan.id)}>
                                
                                {/* Step number */}
                                <div style={{ width: 36, height: 36, borderRadius: 10, background: isMeta ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.05)', border: `1px solid ${isMeta ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.1)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, color: isMeta ? '#818cf8' : 'var(--text-primary)', flexShrink: 0 }}>
                                  {isMeta ? <FileText size={16}/> : (i + 1)}
                                </div>

                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: 16, fontWeight: 800, color: isMeta ? '#818cf8' : 'var(--text-primary)' }}>{plan.skill_name}</span>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, padding: '3px 10px', borderRadius: 99, background: `${cfg.color}15`, color: cfg.color, fontWeight: 700, border: `1px solid ${cfg.border}` }}>
                                      <PIcon size={10} /> {plan.priority}
                                    </span>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: st.color, fontWeight: 600 }}>
                                      <StIcon size={12} /> {st.label}
                                    </span>
                                  </div>
                                  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
                                    {plan.difficulty && <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}><Target size={12} color="var(--text-secondary)" /> {plan.difficulty}</span>}
                                    {plan.estimated_hours && <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={12} color="var(--text-secondary)" /> {plan.estimated_hours}h</span>}
                                    {plan.reason && <span style={{ fontSize: 12, color: 'var(--text-secondary)', flex: 1, fontStyle: 'italic' }}>"{plan.reason}"</span>}
                                  </div>
                                </div>

                                <div style={{ display: 'flex', gap: 10, flexShrink: 0, alignItems: 'center' }}>
                                  {plan.status === 'not-started' && (
                                    <button className="btn btn-primary" onClick={e => { e.stopPropagation(); startLearning(plan.id, plan.skill_name); }}
                                      style={{ fontSize: 12, padding: '6px 14px', borderRadius: 10, height: 32 }}>
                                      <Play size={14} /> Start
                                    </button>
                                  )}
                                  {plan.status === 'in-progress' && (
                                    <button className="btn" onClick={e => { e.stopPropagation(); markComplete(plan.id, plan.skill_name); }}
                                      style={{ fontSize: 12, padding: '6px 14px', borderRadius: 10, height: 32, background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)', color: '#10b981' }}>
                                      <CheckCircle size={14} /> Complete
                                    </button>
                                  )}
                                  {plan.status === 'ready-for-interview' && (
                                    <button className="btn" onClick={e => { e.stopPropagation(); navigate('/mock-interviews'); }}
                                      style={{ fontSize: 12, padding: '6px 14px', borderRadius: 10, height: 32, background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', color: '#818cf8' }}>
                                      <Mic size={14} /> Verify Skill
                                    </button>
                                  )}
                                  <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    {isExpanded ? <ChevronUp size={16} color="var(--text-muted)" /> : <ChevronDown size={16} color="var(--text-muted)" />}
                                  </div>
                                </div>
                              </div>

                              {/* Expanded Resources */}
                              {isExpanded && (
                                <div style={{ borderTop: `1px solid rgba(255,255,255,0.05)`, padding: '20px', background: 'rgba(0,0,0,0.15)' }}>
                                  {plan.prerequisite_skills?.length > 0 && (
                                    <div style={{ marginBottom: 20 }}>
                                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <Lock size={12} /> Prerequisites to learn first
                                      </div>
                                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                        {plan.prerequisite_skills.map(p => (
                                          <span key={p} style={{ fontSize: 12, padding: '4px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>{p}</span>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {plan.resources?.length > 0 ? (
                                    <div>
                                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <BookOpen size={12} /> Suggested Free Resources
                                      </div>
                                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
                                        {plan.resources.map(r => {
                                          const RIcon = RESOURCE_ICONS[r.resource_type] || RESOURCE_ICONS.default;
                                          return (
                                            <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer"
                                              style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', textDecoration: 'none', display: 'flex', gap: 12, alignItems: 'center', transition: 'all 0.2s' }}
                                              onMouseEnter={e => { e.currentTarget.style.borderColor = cfg.color; e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
                                              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
                                            >
                                              <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                                                <RIcon size={16} />
                                              </div>
                                              <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{r.title}</div>
                                                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{r.provider} · {r.estimated_hours}h</div>
                                              </div>
                                              <ExternalLink size={14} color="rgba(255,255,255,0.3)" />
                                            </a>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  ) : (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-muted)', padding: '12px 16px', background: 'rgba(255,255,255,0.02)', borderRadius: 10, border: '1px dashed rgba(255,255,255,0.1)' }}>
                                      <AlertCircle size={16} color="var(--text-secondary)" />
                                      {isMeta ? (
                                        <span>Update your resume to fix formatting and add these keywords.</span>
                                      ) : (
                                        <span>Search for free resources on <a href="https://www.youtube.com" target="_blank" rel="noopener noreferrer" style={{ color: '#818cf8' }}>YouTube</a>, <a href="https://developer.mozilla.org" target="_blank" rel="noopener noreferrer" style={{ color: '#818cf8' }}>MDN</a>, or <a href="https://www.freecodecamp.org" target="_blank" rel="noopener noreferrer" style={{ color: '#818cf8' }}>freeCodeCamp</a></span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Final Step */}
              <div style={{ position: 'relative', paddingLeft: 32, marginTop: 24 }}>
                <div style={{ position: 'absolute', left: 15, top: 0, width: 14, height: 14, borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 0 16px rgba(99,102,241,0.6)', border: '3px solid var(--bg-base)' }} />
                <div style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(139,92,246,0.05))', border: '1px solid rgba(99,102,241,0.25)', borderRadius: 16, padding: '24px', display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Award size={24} color="#818cf8" />
                  </div>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: '#818cf8', marginBottom: 4 }}>Goal: Job Ready!</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Complete all action items → pass mock interviews.</div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ── LIST VIEW ── */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {roadmap.map((plan, idx) => {
                const cfg = PRI[plan.priority] || PRI.medium;
                const st  = STATUS[plan.status] || STATUS['not-started'];
                const PIcon = cfg.icon;
                const StIcon = st.icon;
                return (
                  <div key={plan.id} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 16, overflow: 'hidden', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                    <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16, cursor: 'pointer' }}
                      onClick={() => setExpandedId(expandedId === plan.id ? null : plan.id)}>
                      <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, color: 'var(--text-secondary)', flexShrink: 0 }}>{idx + 1}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>{plan.skill_name}</span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, padding: '3px 10px', borderRadius: 99, background: cfg.bg, color: cfg.color, fontWeight: 700, border: `1px solid ${cfg.border}` }}>
                            <PIcon size={10} /> {plan.priority}
                          </span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: st.color, fontWeight: 600 }}>
                            <StIcon size={12} /> {st.label}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                          {plan.difficulty && <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}><Target size={12} /> {plan.difficulty}</span>}
                          {plan.estimated_hours && <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={12} /> {plan.estimated_hours}h</span>}
                          {plan.reason && <span style={{ fontSize: 12, color: 'var(--text-secondary)', flex: 1 }}>{plan.reason?.slice(0,80)}...</span>}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        {plan.status === 'not-started' && <button className="btn btn-primary" onClick={e => { e.stopPropagation(); startLearning(plan.id, plan.skill_name); }} style={{ fontSize: 12, height: 32, padding: '0 14px', borderRadius: 10 }}><Play size={14}/> Start</button>}
                        {plan.status === 'in-progress' && <button className="btn" onClick={e => { e.stopPropagation(); markComplete(plan.id, plan.skill_name); }} style={{ fontSize: 12, height: 32, padding: '0 14px', borderRadius: 10, background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)', color: '#10b981' }}><CheckCircle size={14}/> Done</button>}
                        {plan.status === 'ready-for-interview' && <button className="btn" onClick={e => { e.stopPropagation(); navigate('/mock-interviews'); }} style={{ fontSize: 12, height: 32, padding: '0 14px', borderRadius: 10, background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', color: '#818cf8' }}><Mic size={14}/> Verify</button>}
                        <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {expandedId === plan.id ? <ChevronUp size={16} color="var(--text-muted)"/> : <ChevronDown size={16} color="var(--text-muted)"/>}
                        </div>
                      </div>
                    </div>
                    {expandedId === plan.id && plan.resources?.length > 0 && (
                      <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', padding: '16px 20px', background: 'rgba(0,0,0,0.15)' }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Suggested Free Resources</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
                          {plan.resources.map(r => {
                            const RIcon = RESOURCE_ICONS[r.resource_type] || RESOURCE_ICONS.default;
                            return (
                              <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer"
                                style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', textDecoration: 'none' }}>
                                <div style={{ color: 'var(--text-secondary)' }}><RIcon size={16} /></div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{r.title}</div>
                                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{r.provider} · {r.estimated_hours}h · FREE</div>
                                </div>
                                <ExternalLink size={12} color="rgba(255,255,255,0.3)" />
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
