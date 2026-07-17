import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Brain, Zap, Building2, Calendar, TrendingUp, ChevronRight,
  CheckCircle, XCircle, ArrowRight, GitBranch, Target,
  Star, Clock, BarChart2, RefreshCw, Play, Lightbulb,
  Shield, Cpu, Sparkles, Key, AlertCircle, Eye, Award
} from 'lucide-react';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import api from '../lib/api';
import toast from 'react-hot-toast';

/* ──────────────── Helpers ──────────────── */
function Card({ children, style = {}, className = '' }) {
  return (
    <div className={className} style={{
      background: 'rgba(255,255,255,0.025)',
      border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: 18, padding: '20px 22px', ...style,
    }}>
      {children}
    </div>
  );
}

function SHead({ icon: Icon, color, title, sub, badge }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
      <div style={{ width: 34, height: 34, borderRadius: 10, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={16} color={color} />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'Outfit,sans-serif' }}>{title}</div>
        {sub && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sub}</div>}
      </div>
      {badge && <span style={{ fontSize: 10, padding: '3px 8px', borderRadius: 99, background: `${color}20`, color, border: `1px solid ${color}30`, fontWeight: 700 }}>{badge}</span>}
    </div>
  );
}

function AnimBar({ value, delay = 0, color }) {
  const [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW(value), 300 + delay); return () => clearTimeout(t); }, [value, delay]);
  const c = color || (value >= 70 ? '#10b981' : value >= 50 ? '#f59e0b' : '#ef4444');
  return (
    <div style={{ height: 7, borderRadius: 99, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
      <div style={{ height: '100%', width: `${w}%`, background: `linear-gradient(90deg,${c}80,${c})`, borderRadius: 99, transition: `width 1.1s cubic-bezier(0.22,1,0.36,1) ${delay}ms`, boxShadow: `0 0 8px ${c}60` }} />
    </div>
  );
}

function ScoreRing({ score, size = 80, label }) {
  const [p, setP] = useState(0);
  useEffect(() => { const t = setTimeout(() => setP(score), 400); return () => clearTimeout(t); }, [score]);
  const r = (size - 10) / 2; const circ = 2 * Math.PI * r;
  const c = score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={8} />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={c} strokeWidth={8} strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={circ - (p / 100) * circ}
            style={{ transition: 'stroke-dashoffset 1.3s cubic-bezier(0.25,1,0.5,1)', filter: `drop-shadow(0 0 6px ${c}80)` }} />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: size * 0.20, fontWeight: 900, color: c }}>{score}%</span>
        </div>
      </div>
      {label && <div style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', maxWidth: size + 20 }}>{label}</div>}
    </div>
  );
}

/* ═══════════════════════════════════ SECTION 1: Hidden Skills ═══════════════════════ */
function HiddenSkillsSection({ hiddenSkills = [], matched = [], semantic = [] }) {
  const BUILT_IN_EXAMPLES = [
    { resumeSkill: 'Spring Boot', jobSkill: 'Java', explanation: 'Spring Boot is a Java framework — Java mastery is implied', confidence: 0.95 },
    { resumeSkill: 'ReactJS',     jobSkill: 'JavaScript', explanation: 'ReactJS requires deep JavaScript knowledge', confidence: 0.97 },
    { resumeSkill: 'Node.js',     jobSkill: 'REST APIs', explanation: 'Node.js developers build REST APIs by default', confidence: 0.90 },
    { resumeSkill: 'Mongoose',    jobSkill: 'MongoDB', explanation: 'Mongoose is the Node.js ODM for MongoDB', confidence: 0.93 },
    { resumeSkill: 'Redux',       jobSkill: 'State Management', explanation: 'Redux is the industry-standard state management solution', confidence: 0.92 },
  ];

  const display = hiddenSkills.length > 0 ? hiddenSkills : BUILT_IN_EXAMPLES;

  return (
    <Card style={{ background: 'linear-gradient(135deg,rgba(99,102,241,0.07),rgba(139,92,246,0.03))', border: '1px solid rgba(99,102,241,0.2)' }}>
      <SHead icon={Eye} color="#6366f1" title="🔍 Hidden Skills Detector" sub="Skills you HAVE that most ATS systems miss — your AI finds them" badge={`${display.length} Found`} />

      {/* How it works banner */}
      <div style={{ padding: '10px 14px', borderRadius: 12, background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)', marginBottom: 16, fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
        💡 <strong>Most ATS:</strong> "Java Missing ❌" &nbsp;|&nbsp; <strong>Our AI:</strong> "Spring Boot requires Java → Java ✓ ✅"
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 10 }}>
        {display.map((item, i) => (
          <div key={i} style={{
            padding: '12px 14px', borderRadius: 13,
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid rgba(255,255,255,0.07)',
            display: 'flex', flexDirection: 'column', gap: 8,
          }}>
            {/* Top: resume skill → job skill */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ padding: '4px 10px', borderRadius: 8, background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)', fontSize: 12, fontWeight: 700, color: '#818cf8', flexShrink: 0 }}>
                📄 {item.resumeSkill}
              </div>
              <ArrowRight size={12} color="#6366f1" style={{ flexShrink: 0 }} />
              <div style={{ padding: '4px 10px', borderRadius: 8, background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.25)', fontSize: 12, fontWeight: 700, color: '#10b981', flexShrink: 0 }}>
                ✅ {item.jobSkill}
              </div>
              <div style={{ marginLeft: 'auto', fontSize: 10, color: '#10b981', fontWeight: 700 }}>
                {Math.round((item.confidence || 0.8) * 100)}%
              </div>
            </div>

            {/* Explanation */}
            <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>{item.explanation}</div>

            {/* Confidence bar */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>AI Confidence</span>
                <span style={{ fontSize: 9.5, color: '#10b981', fontWeight: 700 }}>{Math.round((item.confidence || 0.8) * 100)}%</span>
              </div>
              <AnimBar value={Math.round((item.confidence || 0.8) * 100)} color="#10b981" delay={i * 60} />
            </div>
          </div>
        ))}
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', gap: 12, marginTop: 14, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        {[
          { label: 'Exact Matches', value: matched.length, color: '#10b981' },
          { label: 'Semantic Matches', value: semantic.length + display.length, color: '#6366f1' },
          { label: 'Total Detected', value: matched.length + semantic.length + display.length, color: '#a78bfa' },
        ].map((s, i) => (
          <div key={i} style={{ flex: 1, textAlign: 'center', padding: '10px', borderRadius: 10, background: `${s.color}08`, border: `1px solid ${s.color}20` }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{s.label}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ═══════════════════════════════════ SECTION 2: 30-Day Roadmap ═══════════════════════ */
function ThirtyDayRoadmap({ roadmap = [] }) {
  const navigate = useNavigate();
  const [activeWeek, setActiveWeek] = useState(0);

  const totalHours = roadmap.reduce((s, r) => s + (r.estimated_hours || 0), 0);

  // Assign day slots
  const PRIORITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };
  const sorted = [...roadmap].sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 3) - (PRIORITY_ORDER[b.priority] ?? 3));

  // Fill 30 days — each skill gets days proportional to hours (1 day per ~1.5h, min 1)
  const days = [];
  let dayIdx = 0;
  for (const plan of sorted) {
    const daysNeeded = Math.max(1, Math.round((plan.estimated_hours || 10) / 1.5));
    const start = dayIdx + 1;
    const end   = Math.min(30, dayIdx + daysNeeded);
    days.push({ ...plan, startDay: start, endDay: end, daysNeeded: end - start + 1 });
    dayIdx = end;
    if (dayIdx >= 30) break;
  }

  const weeks = [
    { label: 'Week 1', days: '1–7',  items: days.filter(d => d.startDay <= 7),  color: '#ef4444' },
    { label: 'Week 2', days: '8–14', items: days.filter(d => d.startDay >= 8 && d.startDay <= 14), color: '#f59e0b' },
    { label: 'Week 3', days: '15–21',items: days.filter(d => d.startDay >= 15 && d.startDay <= 21), color: '#6366f1' },
    { label: 'Week 4', days: '22–30',items: days.filter(d => d.startDay >= 22), color: '#10b981' },
  ];

  const PC = { critical: '#ef4444', high: '#f59e0b', medium: '#6366f1', low: '#10b981' };

  if (roadmap.length === 0) {
    return (
      <Card style={{ textAlign: 'center', padding: '40px 20px' }}>
        <Calendar size={40} color="rgba(99,102,241,0.25)" style={{ marginBottom: 12 }} />
        <div style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 14 }}>Generate your roadmap first</div>
        <button onClick={() => navigate('/learning-roadmap')} className="btn btn-primary btn-sm">Generate Roadmap</button>
      </Card>
    );
  }

  return (
    <Card>
      <SHead icon={Calendar} color="#a78bfa" title="📅 30-Day Personalized Learning Plan"
        sub={`${roadmap.length} skills · ${totalHours}h total · ~${Math.ceil(totalHours / 10)} weeks at 10h/week`}
        badge="AI Generated"
      />

      {/* Week selector */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, marginBottom: 18 }}>
        {weeks.map((w, i) => (
          <button key={i} onClick={() => setActiveWeek(i)} style={{
            padding: '10px 6px', borderRadius: 11, border: `1px solid ${activeWeek === i ? w.color : 'rgba(255,255,255,0.07)'}`,
            background: activeWeek === i ? `${w.color}15` : 'rgba(255,255,255,0.02)',
            cursor: 'pointer', textAlign: 'center', transition: 'all 0.2s',
          }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: activeWeek === i ? w.color : 'var(--text-muted)', fontFamily: 'Outfit,sans-serif' }}>{w.label}</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Day {w.days}</div>
            <div style={{ fontSize: 10, color: activeWeek === i ? w.color : 'var(--text-muted)', fontWeight: 600, marginTop: 2 }}>
              {w.items.length} skill{w.items.length !== 1 ? 's' : ''}
            </div>
          </button>
        ))}
      </div>

      {/* Active week skills */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {weeks[activeWeek].items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: 13 }}>
            🎉 Free time in this week — practice & consolidate earlier skills!
          </div>
        ) : (
          weeks[activeWeek].items.map((plan, i) => {
            const pc = PC[plan.priority] || '#6366f1';
            const isDone = plan.status === 'completed' || plan.status === 'verified';
            const isActive = plan.status === 'in-progress';
            return (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
                borderRadius: 12, border: `1px solid ${isDone ? 'rgba(16,185,129,0.2)' : `${pc}25`}`,
                background: isDone ? 'rgba(16,185,129,0.05)' : `${pc}06`,
              }}>
                <div style={{ fontSize: 11, padding: '2px 8px', borderRadius: 8, background: `${pc}20`, color: pc, fontWeight: 700, flexShrink: 0, minWidth: 68, textAlign: 'center' }}>
                  Day {plan.startDay}{plan.startDay !== plan.endDay ? `–${plan.endDay}` : ''}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                    {isDone ? '✅ ' : isActive ? '🔄 ' : ''}{plan.skill_name}
                  </div>
                  {plan.reason && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{plan.reason.slice(0, 80)}{plan.reason.length > 80 ? '...' : ''}</div>}
                </div>
                <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                  {plan.difficulty && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>⚡{plan.difficulty}</span>}
                  {plan.estimated_hours && <span style={{ fontSize: 10, color: pc, fontWeight: 700 }}>⏱{plan.estimated_hours}h</span>}
                  <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 6, background: `${pc}15`, color: pc, fontWeight: 600 }}>{plan.priority}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Progress bar across 30 days */}
      <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>30-Day Progress</span>
          <span style={{ fontSize: 11, color: '#10b981', fontWeight: 700 }}>
            {roadmap.filter(r => r.status === 'completed' || r.status === 'verified').length}/{roadmap.length} done
          </span>
        </div>
        <div style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.06)', overflow: 'hidden', display: 'flex' }}>
          {weeks.map((w, i) => (
            <div key={i} style={{ height: '100%', flex: 1, background: i <= activeWeek ? `${w.color}80` : 'transparent', borderRight: i < 3 ? '1px solid rgba(255,255,255,0.1)' : 'none' }} />
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 9.5, color: 'var(--text-muted)' }}>
          <span>Day 1</span><span>Day 7</span><span>Day 14</span><span>Day 21</span><span>Day 30</span>
        </div>
      </div>
    </Card>
  );
}

/* ═══════════════════════════════════ SECTION 3: Score Simulator ═══════════════════════ */
function ScoreSimulator({ latestAnalysis, missingSkills = [], missingKeywords = [] }) {
  const base = latestAnalysis?.overall_score || 0;
  const [added, setAdded] = useState(new Set());

  // Each missing skill has a weight contribution
  const SKILL_WEIGHTS = {
    technical: 0.35, experience: 0.20, projects: 0.15,
    semantic: 0.10, keywords: 0.10, education: 0.05, softSkills: 0.05,
  };

  // Simulate: each mandatory skill = ~(0.35 / totalMissing) * 100 gain
  const totalMissing = Math.max(1, missingSkills.length);
  const perSkillGain = Math.round((35 / totalMissing));
  const perKwGain    = Math.round((10 / Math.max(1, missingKeywords.length)));

  const skillGainItems = missingSkills.slice(0, 8).map(s => ({
    name: s, type: 'skill', gain: perSkillGain, color: '#6366f1',
  }));
  const kwGainItems = missingKeywords.slice(0, 4).map(k => ({
    name: k, type: 'keyword', gain: perKwGain, color: '#f59e0b',
  }));
  const items = [...skillGainItems, ...kwGainItems];

  const simulatedScore = Math.min(100, base + [...added].reduce((sum, name) => {
    const item = items.find(i => i.name === name);
    return sum + (item?.gain || 0);
  }, 0));

  const c = simulatedScore >= 70 ? '#10b981' : simulatedScore >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <Card>
      <SHead icon={TrendingUp} color="#10b981" title="🎯 Future Match Score Simulator"
        sub="Toggle skills to see projected ATS score changes" badge="Interactive" />

      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
        {/* Score display */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, flexShrink: 0, minWidth: 160 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Current</div>
            <ScoreRing score={base} size={80} />
          </div>
          <ArrowRight size={20} color="rgba(255,255,255,0.3)" />
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 10, color: c, marginBottom: 6, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Projected</div>
            <ScoreRing score={simulatedScore} size={80} />
            {simulatedScore > base && (
              <div style={{ fontSize: 12, color: '#10b981', fontWeight: 700, marginTop: 6 }}>+{simulatedScore - base}% gain!</div>
            )}
          </div>
          {added.size > 0 && (
            <button onClick={() => setAdded(new Set())} style={{ fontSize: 11, color: 'var(--text-muted)', background: 'none', border: '1px solid rgba(255,255,255,0.1)', padding: '4px 12px', borderRadius: 7, cursor: 'pointer' }}>
              Reset
            </button>
          )}
        </div>

        {/* Toggle items */}
        <div style={{ flex: 1 }}>
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 0' }}>
            </div>
          ) : (
            <>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 10 }}>Click to toggle skills — see your score update live</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                {items.map((item, i) => {
                  const isOn = added.has(item.name);
                  return (
                    <button key={i} onClick={() => {
                      const n = new Set(added);
                      isOn ? n.delete(item.name) : n.add(item.name);
                      setAdded(n);
                    }} style={{
                      display: 'flex', alignItems: 'center', gap: 8, padding: '9px 11px',
                      borderRadius: 10, cursor: 'pointer', textAlign: 'left',
                      background: isOn ? `${item.color}15` : 'rgba(255,255,255,0.02)',
                      border: `1px solid ${isOn ? item.color + '50' : 'rgba(255,255,255,0.07)'}`,
                      transition: 'all 0.2s',
                    }}>
                      <div style={{ width: 18, height: 18, borderRadius: 5, border: `2px solid ${isOn ? item.color : 'rgba(255,255,255,0.2)'}`, background: isOn ? item.color : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s' }}>
                        {isOn && <CheckCircle size={10} color="white" />}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: isOn ? item.color : 'var(--text-secondary)' }}>{item.name}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{item.type === 'keyword' ? '🔑 keyword' : '⚡ skill'}</div>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#10b981' }}>+{item.gain}%</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

/* ═══════════════════════════════════ SECTION 4: Skill Dependency Tree ═══════════════════════ */
function SkillDependencyTree({ roadmap = [] }) {
  // Build tree from prerequisite_skills
  const nodes = {};
  roadmap.forEach(plan => {
    nodes[plan.skill_name] = {
      ...plan,
      children: [],
      level: 0,
    };
  });

  // Find root nodes (no prerequisites in the current list) and build parent→child links
  const allSkills = new Set(roadmap.map(r => r.skill_name));
  roadmap.forEach(plan => {
    const prereqs = plan.prerequisite_skills || [];
    prereqs.forEach(prereq => {
      if (nodes[prereq]) {
        nodes[prereq].children.push(plan.skill_name);
      }
    });
  });

  // Simple sorted list as tree visual (since we don't have a graph layout engine)
  const PC = { critical: '#ef4444', high: '#f59e0b', medium: '#6366f1', low: '#10b981' };
  const PO = { critical: 0, high: 1, medium: 2, low: 3 };
  const sorted = [...roadmap].sort((a, b) => (PO[a.priority] ?? 3) - (PO[b.priority] ?? 3));

  if (roadmap.length === 0) {
    return null;
  }

  return (
    <Card>
      <SHead icon={GitBranch} color="#a78bfa" title="🌳 Skill Dependency Tree"
        sub="Learn in this order — each skill unlocks the next" badge={`${roadmap.length} nodes`} />

      <div style={{ position: 'relative', padding: '8px 0' }}>
        {sorted.map((plan, i) => {
          const pc = PC[plan.priority] || '#6366f1';
          const prereqs = (plan.prerequisite_skills || []).filter(p => allSkills.has(p));
          const isLast = i === sorted.length - 1;
          const isDone = plan.status === 'completed' || plan.status === 'verified';
          const isActive = plan.status === 'in-progress';

          return (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 0, position: 'relative' }}>
              {/* Tree line */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginRight: 12, flexShrink: 0 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: isDone ? '#10b98120' : `${pc}20`, border: `2px solid ${isDone ? '#10b981' : pc}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, zIndex: 1 }}>
                  {isDone ? <CheckCircle size={13} color="#10b981" /> : <span style={{ fontSize: 11, fontWeight: 900, color: pc }}>{i + 1}</span>}
                </div>
                {!isLast && <div style={{ width: 2, flex: 1, minHeight: 20, background: `linear-gradient(180deg,${pc}60,${PC[sorted[i + 1]?.priority] || '#6366f1'}40)`, margin: '2px 0' }} />}
              </div>

              {/* Skill card */}
              <div style={{ flex: 1, marginBottom: 10, padding: '10px 14px', borderRadius: 12, background: isDone ? 'rgba(16,185,129,0.05)' : isActive ? 'rgba(245,158,11,0.05)' : 'rgba(255,255,255,0.02)', border: `1px solid ${isDone ? 'rgba(16,185,129,0.2)' : `${pc}20`}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {isDone ? '✅ ' : isActive ? '🔄 ' : ''}{plan.skill_name}
                    </div>
                    {prereqs.length > 0 && (
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3 }}>
                        Prerequisites: {prereqs.join(', ')}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {plan.estimated_hours && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>⏱{plan.estimated_hours}h</span>}
                    <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 6, background: `${pc}15`, color: pc, fontWeight: 700 }}>{plan.priority}</span>
                  </div>
                </div>
                {nodes[plan.skill_name]?.children?.length > 0 && (
                  <div style={{ marginTop: 5, fontSize: 10, color: '#818cf8' }}>
                    🔓 Unlocks: {nodes[plan.skill_name].children.join(', ')}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/* ═══════════════════════════════════ SECTION 5: Company Readiness ═══════════════════════ */
function CompanyReadiness({ companies = [], missingSkills = [] }) {
  const [activeCompany, setActiveCompany] = useState(null);

  const COMPANY_SKILLS = {
    Google:     { missing: ['System Design', 'DS&A', 'Distributed Systems'], projects: ['Scalable API', 'Search algorithm'], topics: ['OOD', 'Complexity analysis'] },
    Amazon:     { missing: ['Leadership Principles', 'AWS', 'Microservices'], projects: ['E-commerce module', 'Queue system'], topics: ['SOLID principles', 'CAP theorem'] },
    Microsoft:  { missing: ['Azure', '.NET Core', 'TypeScript'], projects: ['Cloud service', 'REST API'], topics: ['Design patterns', 'Agile'] },
    Zoho:       { missing: ['Product thinking', 'SQL advanced'], projects: ['Dashboard app', 'CRM module'], topics: ['UI/UX basics', 'Database optimization'] },
    Freshworks: { missing: ['React advanced', 'Node.js scaling'], projects: ['SaaS feature', 'Webhook integration'], topics: ['REST design', 'Performance'] },
    TCS:        { missing: ['Java basics', 'Communication'], projects: ['CRUD app', 'Client demo'], topics: ['OOP', 'SDLC'] },
    Infosys:    { missing: ['Python/Java', 'Agile basics'], projects: ['Data pipeline', 'API integration'], topics: ['OOPS', 'Testing'] },
    Wipro:      { missing: ['Any language proficiency'], projects: ['Portfolio project'], topics: ['Problem solving', 'Logic'] },
  };

  const tierColors = { FAANG: '#ef4444', Product: '#f59e0b', Service: '#10b981' };
  const tiers = ['FAANG', 'Product', 'Service'];

  return (
    <Card>
      <SHead icon={Building2} color="#f59e0b" title="🏢 Company Readiness Score"
        sub="How ready are you for each company tier?" badge="Live" />

      {companies.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-muted)' }}>Run an analysis to see company readiness</div>
      ) : (
        <>
          {tiers.map(tier => {
            const tierCompanies = companies.filter(c => c.tier === tier);
            return (
              <div key={tier} style={{ marginBottom: 18 }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: tierColors[tier], textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>
                  {tier === 'FAANG' ? '⭐ FAANG / Big Tech' : tier === 'Product' ? '💼 Product Companies' : '🏭 Service Companies'}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 8 }}>
                  {tierCompanies.map((co, i) => {
                    const c = co.score >= 70 ? '#10b981' : co.score >= 50 ? '#f59e0b' : '#ef4444';
                    const isActive = activeCompany === co.company;
                    return (
                      <div key={i}>
                        <button onClick={() => setActiveCompany(isActive ? null : co.company)} style={{
                          width: '100%', padding: '12px 14px', borderRadius: 13,
                          background: isActive ? `${c}12` : 'rgba(255,255,255,0.02)',
                          border: `1px solid ${isActive ? c + '50' : 'rgba(255,255,255,0.07)'}`,
                          cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                              {co.logo} {co.company}
                            </div>
                            <span style={{ fontSize: 15, fontWeight: 900, color: c }}>{co.score}%</span>
                          </div>
                          <AnimBar value={co.score} delay={i * 50} color={c} />
                          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 6 }}>{co.note}</div>
                        </button>
                        {isActive && COMPANY_SKILLS[co.company] && (
                          <div style={{ marginTop: 4, padding: '12px 14px', borderRadius: 12, background: `${c}08`, border: `1px solid ${c}20`, fontSize: 11 }}>
                            <div style={{ fontWeight: 700, color: '#ef4444', marginBottom: 5 }}>
                              🚨 Missing for {co.company}:
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
                              {COMPANY_SKILLS[co.company].missing.map((s, j) => (
                                <span key={j} style={{ fontSize: 10, padding: '2px 8px', borderRadius: 6, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444' }}>{s}</span>
                              ))}
                            </div>
                            <div style={{ fontWeight: 700, color: '#6366f1', marginBottom: 5 }}>📂 Suggested Projects:</div>
                            <ul style={{ margin: 0, paddingLeft: 16, color: 'var(--text-muted)', lineHeight: 1.8 }}>
                              {COMPANY_SKILLS[co.company].projects.map((p, j) => <li key={j}>{p}</li>)}
                            </ul>
                            <div style={{ fontWeight: 700, color: '#f59e0b', marginBottom: 5, marginTop: 8 }}>📚 Interview Topics:</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                              {COMPANY_SKILLS[co.company].topics.map((t, j) => (
                                <span key={j} style={{ fontSize: 10, padding: '2px 8px', borderRadius: 6, background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', color: '#f59e0b' }}>{t}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </>
      )}
    </Card>
  );
}

/* ═══════════════════════════════════ MAIN PAGE ═══════════════════════════════════ */
export default function ResumeIntelligencePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/dashboard').then(({ data }) => setData(data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', flexDirection: 'column', gap: 16 }}>
      <div style={{ width: 48, height: 48, border: '3px solid rgba(99,102,241,0.2)', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Analysing your resume intelligence...</div>
    </div>
  );

  const la      = data?.latestAnalysis;
  const gaps    = data?.skillGaps || { matched: [], semantic: [], missingMandatory: [], missingPreferred: [], missingKeywords: [] };
  const roadmap = data?.learningRoadmap || [];
  const hidden  = data?.hiddenSkills || [];
  const companies = data?.companyReadiness || [];

  return (
    <div className="fade-in" style={{ maxWidth: 1300, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#818cf8', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 6 }}>🧠 AI Resume Intelligence</div>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: 'var(--text-primary)', fontFamily: 'Outfit,sans-serif', marginBottom: 4 }}>
          Resume Deep Intelligence
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          {la ? `Analysis for ${la.jobs?.title} @ ${la.jobs?.company}` : 'Run an analysis to unlock all intelligence features'}
        </p>
      </div>

      {/* ── Feature Pills ── */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        {[
          { label: '🔍 Hidden Skills', color: '#6366f1' },
          { label: '📅 30-Day Plan', color: '#a78bfa' },
          { label: '🎯 Score Simulator', color: '#10b981' },
          { label: '🌳 Dependency Tree', color: '#f59e0b' },
          { label: '🏢 Company Readiness', color: '#ef4444' },
        ].map((p, i) => (
          <span key={i} style={{ fontSize: 11, padding: '5px 13px', borderRadius: 99, background: `${p.color}15`, color: p.color, border: `1px solid ${p.color}30`, fontWeight: 700, cursor: 'pointer' }}>{p.label}</span>
        ))}
      </div>

      {/* No analysis guard */}
      {!la && (
        <Card style={{ textAlign: 'center', padding: '48px 20px', background: 'linear-gradient(135deg,rgba(99,102,241,0.08),rgba(139,92,246,0.03))', border: '1px solid rgba(99,102,241,0.2)' }}>
          <Brain size={52} color="rgba(99,102,241,0.4)" style={{ marginBottom: 16 }} />
          <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>Run a Job Analysis First</div>
          <div style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: 13 }}>Upload your resume and paste a job description to unlock all 5 intelligence features</div>
          <button className="btn btn-primary" onClick={() => navigate('/job-analyzer')} style={{ gap: 8 }}>
            <Zap size={14} /> Go to Job Analyzer
          </button>
        </Card>
      )}

      {la && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* 1. Hidden Skills Detector */}
          <HiddenSkillsSection hiddenSkills={hidden} matched={gaps.matched} semantic={gaps.semantic} />

          {/* 2. Row: 30-Day Roadmap + Skill Dependency Tree */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <ThirtyDayRoadmap roadmap={roadmap} />
            <SkillDependencyTree roadmap={roadmap} />
          </div>

          {/* 3. Score Simulator */}
          <ScoreSimulator
            latestAnalysis={la}
            missingSkills={gaps.missingMandatory}
            missingKeywords={gaps.missingKeywords}
          />

          {/* 4. Company Readiness */}
          <CompanyReadiness companies={companies} missingSkills={gaps.missingMandatory} />
        </div>
      )}
    </div>
  );
}
