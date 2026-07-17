import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle, XCircle, BookOpen, Mic, FileText, Zap,
  ArrowRight, Map, Brain, Cpu, Shield, Sparkles,
  Key, TrendingUp, AlertCircle, Star, ChevronRight,
  Clock, Target, BarChart2, RefreshCw, Play, Award,
  Briefcase, Users, Activity
} from 'lucide-react';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell
} from 'recharts';
import useAuthStore from '../store/authStore';
import api from '../lib/api';

/* ──────────────── Helpers ──────────────── */
function AnimCount({ value, duration = 900 }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!value) return;
    let s = 0; const step = value / (duration / 16);
    const t = setInterval(() => { s += step; if (s >= value) { setN(Math.round(value)); clearInterval(t); } else setN(Math.round(s)); }, 16);
    return () => clearInterval(t);
  }, [value]);
  return <span>{n}</span>;
}

function MiniGauge({ score = 0, size = 100 }) {
  const [p, setP] = useState(0);
  useEffect(() => { const t = setTimeout(() => setP(score), 400); return () => clearTimeout(t); }, [score]);
  const r = (size - 12) / 2; const circ = 2 * Math.PI * r;
  const c = score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={9} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={c} strokeWidth={9} strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={circ - (p / 100) * circ}
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.25,1,0.5,1)', filter: `drop-shadow(0 0 8px ${c}80)` }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: size * 0.21, fontWeight: 900, color: c }}>{score}%</span>
      </div>
    </div>
  );
}

function AnimBar({ value, delay = 0 }) {
  const [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW(value), 500 + delay); return () => clearTimeout(t); }, [value, delay]);
  const c = value >= 70 ? '#10b981' : value >= 50 ? '#f59e0b' : '#ef4444';
  return (
    <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
      <div style={{ height: '100%', width: `${w}%`, background: `linear-gradient(90deg,${c}80,${c})`, borderRadius: 99, transition: `width 1s ease ${delay}ms`, boxShadow: `0 0 8px ${c}60` }} />
    </div>
  );
}

function Pill({ label, type = 'gray', small }) {
  const T = { green:'#10b981', red:'#ef4444', yellow:'#f59e0b', blue:'#818cf8', purple:'#a78bfa', gray:'rgba(255,255,255,0.45)' };
  const c = T[type] || T.gray;
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:4, padding: small?'3px 9px':'5px 12px', borderRadius:99, fontSize: small?11:12, fontWeight:600, background:`${c}18`, border:`1px solid ${c}40`, color:c, whiteSpace:'nowrap' }}>
      {label}
    </span>
  );
}

function Card({ children, style = {} }) {
  return <div style={{ background:'rgba(255,255,255,0.025)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:18, padding:'20px 22px', ...style }}>{children}</div>;
}

function SectionHead({ icon: Icon, color, title, sub, action }) {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
        <div style={{ width:32, height:32, borderRadius:9, background:`${color}18`, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <Icon size={15} color={color} />
        </div>
        <div>
          <div style={{ fontSize:13, fontWeight:700, color:'var(--text-primary)' }}>{title}</div>
          {sub && <div style={{ fontSize:10.5, color:'var(--text-muted)' }}>{sub}</div>}
        </div>
      </div>
      {action}
    </div>
  );
}

const PRI_COLOR = { high:'#ef4444', medium:'#f59e0b', low:'#10b981', critical:'#dc2626' };
const greeting = () => { const h = new Date().getHours(); return h<12?'Good morning':h<17?'Good afternoon':'Good evening'; };

/* ═══════════════════════════════════════════════════════════
   MAIN DASHBOARD
═══════════════════════════════════════════════════════════ */
export default function DashboardPage() {
  const { user } = useAuthStore();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/dashboard').then(({ data }) => setData(data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  const profile  = data?.profile;
  const la       = data?.latestAnalysis;
  const gaps     = data?.skillGaps || { matched:[], semantic:[], missingMandatory:[], missingPreferred:[], missingKeywords:[] };
  const roadmap  = data?.learningRoadmap || [];
  const insights = data?.insights || { jobRecommendations:[], resumeSuggestions:[], weakSections:[] };
  const stats    = data?.skillStats || {};
  const resumes  = data?.resumes || [];

  const radarData = la ? [
    { subject:'Technical',  A: la.technical_skills_score||0 },
    { subject:'Experience', A: la.experience_score||0 },
    { subject:'Projects',   A: la.projects_score||0 },
    { subject:'Semantic',   A: la.semantic_compatibility_score||0 },
    { subject:'Keywords',   A: la.keywords_score||0 },
    { subject:'Education',  A: la.education_score||0 },
    { subject:'Soft',       A: la.soft_skills_score||0 },
  ] : [];

  const barData = la ? [
    { name:'Technical', v: la.technical_skills_score||0 },
    { name:'Experience', v: la.experience_score||0 },
    { name:'Projects', v: la.projects_score||0 },
    { name:'Semantic', v: la.semantic_compatibility_score||0 },
    { name:'Keywords', v: la.keywords_score||0 },
    { name:'Education', v: la.education_score||0 },
    { name:'Soft Skills', v: la.soft_skills_score||0 },
  ] : [];

  const overallScore = la?.overall_score || 0;
  const highRoadmap  = roadmap.filter(r => r.priority === 'high' || r.priority === 'critical');
  const medRoadmap   = roadmap.filter(r => r.priority === 'medium');
  const totalHours   = roadmap.reduce((s, r) => s + (r.estimated_hours || 0), 0);

  const hiddenSkills = data?.hiddenSkills || [];
  const companies    = data?.companyReadiness || [];

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'60vh', flexDirection:'column', gap:16 }}>
      <div style={{ width:48, height:48, border:'3px solid rgba(99,102,241,0.2)', borderTopColor:'#6366f1', borderRadius:'50%', animation:'spin 1s linear infinite' }} />
      <div style={{ color:'var(--text-muted)', fontSize:14 }}>Loading your career dashboard...</div>
    </div>
  );

  return (
    <div className="fade-in" style={{ maxWidth:1400, margin:'0 auto' }}>

      {/* ── HERO ── */}
      <div style={{ marginBottom:24, display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
        <div>
          <div style={{ fontSize:11, fontWeight:700, color:'#818cf8', textTransform:'uppercase', letterSpacing:'0.12em', marginBottom:6 }}>🚀 AI Career Platform</div>
          <h1 style={{ fontSize:28, fontWeight:900, color:'var(--text-primary)', fontFamily:'Outfit,sans-serif', marginBottom:4 }}>
            {greeting()}, {profile?.full_name?.split(' ')[0] || 'there'} 👋
          </h1>
          <p style={{ color:'var(--text-muted)', fontSize:13 }}>
            {la ? `Last analyzed: ${la.jobs?.title} @ ${la.jobs?.company || 'Company'}` : 'Upload your resume and analyze a job to get started'}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/job-analyzer')} style={{ gap:8, padding:'11px 22px' }}>
          <Zap size={14} /> Run Analysis
        </button>
      </div>

      {/* ── TOP STATS ROW ── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:12, marginBottom:20 }}>
        {[
          { label:'ATS Score',        value: overallScore ? `${overallScore}%` : '—', icon:Target,       color:'#6366f1', sub: la ? la.score_label : 'Run analysis' },
          { label:'Verified Skills',  value: stats.verified||0,                       icon:CheckCircle,  color:'#10b981', sub:'Interview passed' },
          { label:'In Learning',      value: stats.learning||0,                       icon:BookOpen,      color:'#a78bfa', sub:'Active plans' },
          { label:'Skills Missing',   value: gaps.missingMandatory.length,            icon:XCircle,       color:'#ef4444', sub:'Critical gaps' },
          { label:'ATS Keywords',     value: gaps.missingKeywords.length,             icon:Key,           color:'#f59e0b', sub:'Need to add' },
        ].map(s => (
          <Card key={s.label} style={{ display:'flex', alignItems:'center', gap:12, padding:'16px 18px' }}>
            <div style={{ width:40, height:40, borderRadius:12, background:`${s.color}18`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <s.icon size={18} color={s.color} />
            </div>
            <div>
              <div style={{ fontSize:22, fontWeight:900, color:s.color, lineHeight:1 }}>
                {typeof s.value === 'number' ? <AnimCount value={s.value} /> : s.value}
              </div>
              <div style={{ fontSize:10.5, fontWeight:600, color:'var(--text-primary)', marginTop:1 }}>{s.label}</div>
              <div style={{ fontSize:9.5, color:'var(--text-muted)' }}>{s.sub}</div>
            </div>
          </Card>
        ))}
      </div>

      {/* ══════════════ AI INTELLIGENCE (NEW) ══════════════ */}
      {la && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
          {/* Hidden Skills Preview */}
          <Card style={{ background: 'linear-gradient(135deg,rgba(99,102,241,0.05),rgba(139,92,246,0.02))', border: '1px solid rgba(99,102,241,0.2)' }}>
            <SectionHead icon={Brain} color="#6366f1" title="🔍 Hidden Skills Detector" sub={`${hiddenSkills.length} semantic matches found`}
              action={
                <button onClick={() => navigate('/resume-intelligence')} style={{ display:'flex', alignItems:'center', gap:6, padding:'6px 12px', borderRadius:8, background:'rgba(99,102,241,0.15)', color:'#818cf8', fontSize:11, fontWeight:600, border:'none', cursor:'pointer' }}>
                  View Details <ChevronRight size={12}/>
                </button>
              }
            />
            {hiddenSkills.length === 0 ? (
              <div style={{ fontSize:12, color:'var(--text-muted)' }}>No hidden skills found in the latest analysis.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {hiddenSkills.slice(0, 3).map((item, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.06)' }}>
                    <span style={{ fontSize:11, fontWeight:700, color:'#818cf8' }}>{item.resumeSkill}</span>
                    <ArrowRight size={12} color="var(--text-muted)" />
                    <span style={{ fontSize:11, fontWeight:700, color:'#10b981' }}>{item.jobSkill}</span>
                    <span style={{ marginLeft: 'auto', fontSize:10, color:'#10b981' }}>{Math.round((item.confidence||0.8)*100)}% Match</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Company Readiness Preview */}
          <Card style={{ background: 'linear-gradient(135deg,rgba(245,158,11,0.05),rgba(239,68,68,0.02))', border: '1px solid rgba(245,158,11,0.2)' }}>
            <SectionHead icon={Briefcase} color="#f59e0b" title="🏢 Company Readiness" sub="Top matches by tier"
              action={
                <button onClick={() => navigate('/resume-intelligence')} style={{ display:'flex', alignItems:'center', gap:6, padding:'6px 12px', borderRadius:8, background:'rgba(245,158,11,0.15)', color:'#f59e0b', fontSize:11, fontWeight:600, border:'none', cursor:'pointer' }}>
                  Open Simulator <ChevronRight size={12}/>
                </button>
              }
            />
            {companies.length === 0 ? (
              <div style={{ fontSize:12, color:'var(--text-muted)' }}>No company data available.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  companies.find(c => c.tier === 'FAANG'),
                  companies.find(c => c.tier === 'Product'),
                  companies.find(c => c.tier === 'Service')
                ].filter(Boolean).map((co, i) => {
                  const c = co.score >= 70 ? '#10b981' : co.score >= 50 ? '#f59e0b' : '#ef4444';
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.06)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{co.logo}</span>
                        <span style={{ fontSize:12, fontWeight:700, color:'var(--text-primary)' }}>{co.company}</span>
                        <span style={{ fontSize:9, padding:'2px 6px', borderRadius:6, background:'rgba(255,255,255,0.08)', color:'var(--text-muted)' }}>{co.tier}</span>
                      </div>
                      <span style={{ fontSize:13, fontWeight:800, color: c }}>{co.score}%</span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ══════════════ LEARNING ROADMAP (TOP PRIORITY) ══════════════ */}
      <Card style={{ marginBottom:20, background:'linear-gradient(135deg,rgba(99,102,241,0.08),rgba(139,92,246,0.04))', border:'1px solid rgba(99,102,241,0.2)' }}>
        <SectionHead
          icon={Map} color="#818cf8"
          title="🗺️ Your Learning Roadmap"
          sub={roadmap.length > 0 ? `${roadmap.length} skills to master · ~${totalHours}h total · Auto-generated by AI` : 'Run an analysis to get your personalized roadmap'}
          action={
            <button onClick={() => navigate('/learning-roadmap')} style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 14px', borderRadius:9, background:'rgba(99,102,241,0.2)', border:'1px solid rgba(99,102,241,0.3)', color:'#818cf8', fontSize:12, fontWeight:600, cursor:'pointer' }}>
              View Full Roadmap <ChevronRight size={12}/>
            </button>
          }
        />

        {roadmap.length === 0 ? (
          <div style={{ textAlign:'center', padding:'28px 20px' }}>
            <Map size={40} color="rgba(99,102,241,0.25)" style={{ marginBottom:12 }}/>
            <div style={{ fontSize:14, color:'var(--text-muted)', marginBottom:14 }}>No roadmap yet — run a job analysis to auto-generate your plan</div>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/job-analyzer')}>🚀 Run Analysis</button>
          </div>
        ) : (
          <>
            {/* Summary Pills */}
            <div style={{ display:'flex', gap:10, marginBottom:16, flexWrap:'wrap' }}>
              {[
                { label:`${roadmap.filter(r=>r.priority==='high'||r.priority==='critical').length} High Priority`, color:'#ef4444' },
                { label:`${roadmap.filter(r=>r.priority==='medium').length} Medium Priority`, color:'#f59e0b' },
                { label:`${roadmap.filter(r=>r.priority==='low').length} Low Priority`, color:'#10b981' },
                { label:`~${totalHours}h total`, color:'#818cf8' },
                { label:`${roadmap.filter(r=>r.status==='completed'||r.status==='verified').length} Done`, color:'#10b981' },
              ].filter(p => !p.label.startsWith('0 ')).map((p,i) => (
                <span key={i} style={{ fontSize:11, padding:'3px 10px', borderRadius:99, background:`${p.color}15`, color:p.color, border:`1px solid ${p.color}30`, fontWeight:700 }}>{p.label}</span>
              ))}
            </div>

            {/* Roadmap Grid — show top 6 */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))', gap:10 }}>
              {roadmap.slice(0,6).map((plan, i) => {
                const pc = PRI_COLOR[plan.priority] || '#6366f1';
                const isDone = plan.status === 'completed' || plan.status === 'verified';
                const isActive = plan.status === 'in-progress';
                return (
                  <div key={i} style={{ padding:'12px 14px', borderRadius:12, background: isDone?'rgba(16,185,129,0.06)':isActive?'rgba(245,158,11,0.06)':`${pc}08`, border:`1px solid ${isDone?'rgba(16,185,129,0.2)':isActive?'rgba(245,158,11,0.2)':`${pc}25`}`, position:'relative' }}>
                    {isDone && <div style={{ position:'absolute', top:8, right:10, fontSize:14 }}>✅</div>}
                    {isActive && <div style={{ position:'absolute', top:8, right:10, fontSize:14 }}>🔄</div>}
                    <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:6 }}>
                      <span style={{ fontSize:11, padding:'2px 8px', borderRadius:99, background:`${pc}20`, color:pc, fontWeight:700, textTransform:'uppercase' }}>{plan.priority}</span>
                    </div>
                    <div style={{ fontSize:13, fontWeight:700, color:'var(--text-primary)', marginBottom:4 }}>{plan.skill_name}</div>
                    <div style={{ display:'flex', gap:8 }}>
                      {plan.difficulty && <span style={{ fontSize:10, color:'var(--text-muted)' }}>⚡{plan.difficulty}</span>}
                      {plan.estimated_hours && <span style={{ fontSize:10, color:'var(--text-muted)' }}>⏱{plan.estimated_hours}h</span>}
                    </div>
                    {!isDone && plan.status === 'not-started' && (
                      <button onClick={() => navigate('/learning-roadmap')} style={{ marginTop:8, fontSize:10, padding:'3px 10px', borderRadius:7, background:`${pc}20`, border:`1px solid ${pc}30`, color:pc, cursor:'pointer', fontWeight:600 }}>
                        Start Learning →
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {roadmap.length > 6 && (
              <div style={{ textAlign:'center', marginTop:12 }}>
                <button onClick={() => navigate('/learning-roadmap')} style={{ fontSize:12, color:'#818cf8', background:'none', border:'1px solid rgba(99,102,241,0.2)', padding:'6px 16px', borderRadius:8, cursor:'pointer', fontWeight:600 }}>
                  +{roadmap.length - 6} more skills → View Full Roadmap
                </button>
              </div>
            )}
          </>
        )}
      </Card>

      {/* ══ ROW 2: ATS Score + Radar + Job Fit ══ */}
      <div style={{ display:'grid', gridTemplateColumns:'280px 1fr 1fr', gap:16, marginBottom:20 }}>

        {/* ATS Score Card */}
        <Card style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:16, background:'linear-gradient(135deg,rgba(99,102,241,0.1),rgba(139,92,246,0.04))' }}>
          <SectionHead icon={Cpu} color="#6366f1" title="ATS Match Score" sub="Semantic ATS Engine" />
          {la ? (
            <>
              <MiniGauge score={la.overall_score||0} size={130} />
              <div style={{ textAlign:'center' }}>
                <div style={{ fontSize:13, fontWeight:700, color:'var(--text-primary)', marginBottom:4 }}>{la.jobs?.title}</div>
                <div style={{ fontSize:11, color:'var(--text-muted)' }}>{la.jobs?.company}</div>
                {la.is_role_mismatch && (
                  <div style={{ marginTop:8, padding:'6px 10px', borderRadius:8, background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.2)', fontSize:10, color:'#ef4444' }}>
                    ⚠️ Role Mismatch Detected
                  </div>
                )}
              </div>
              <button onClick={() => navigate('/skill-gaps')} style={{ fontSize:11, color:'#818cf8', background:'rgba(99,102,241,0.15)', border:'1px solid rgba(99,102,241,0.25)', padding:'6px 16px', borderRadius:8, cursor:'pointer', fontWeight:600, width:'100%' }}>
                Full ATS Report →
              </button>
            </>
          ) : (
            <div style={{ textAlign:'center', padding:'20px 0' }}>
              <Target size={36} color="rgba(99,102,241,0.25)" style={{ marginBottom:12 }}/>
              <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:14 }}>No analysis yet</div>
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/job-analyzer')}>Run Analysis</button>
            </div>
          )}
        </Card>

        {/* Radar Chart */}
        <Card>
          <SectionHead icon={BarChart2} color="#6366f1" title="Score Breakdown" sub="7-dimension ATS analysis" />
          {radarData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.07)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill:'rgba(255,255,255,0.4)', fontSize:10 }} />
                  <PolarRadiusAxis domain={[0,100]} tick={false} axisLine={false} />
                  <Radar name="Score" dataKey="A" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} strokeWidth={2} />
                </RadarChart>
              </ResponsiveContainer>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6 }}>
                {barData.map((d,i) => {
                  const c = d.v>=70?'#10b981':d.v>=50?'#f59e0b':'#ef4444';
                  return (
                    <div key={i}>
                      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:3 }}>
                        <span style={{ fontSize:10, color:'var(--text-muted)' }}>{d.name}</span>
                        <span style={{ fontSize:10, fontWeight:700, color:c }}>{d.v}%</span>
                      </div>
                      <AnimBar value={d.v} delay={i*80} />
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:220, flexDirection:'column', gap:12 }}>
              <BarChart2 size={36} color="rgba(99,102,241,0.2)" />
              <div style={{ fontSize:12, color:'var(--text-muted)' }}>Radar chart unlocks after analysis</div>
            </div>
          )}
        </Card>

        {/* Job Suitability — what jobs fit this resume */}
        <Card>
          <SectionHead icon={Briefcase} color="#f59e0b" title="🎯 Suitable Jobs for You" sub="Based on your resume profile" />
          {la?.detected_resume_role ? (
            <>
              <div style={{ padding:'10px 12px', borderRadius:10, background:'rgba(99,102,241,0.08)', border:'1px solid rgba(99,102,241,0.15)', marginBottom:14 }}>
                <div style={{ fontSize:10, color:'var(--text-muted)', marginBottom:3 }}>Your resume profile</div>
                <div style={{ fontSize:14, fontWeight:700, color:'#818cf8' }}>{la.detected_resume_role}</div>
              </div>

              {/* Target job comparison */}
              <div style={{ padding:'10px 12px', borderRadius:10, marginBottom:12, background: overallScore>=70?'rgba(16,185,129,0.07)':overallScore>=50?'rgba(245,158,11,0.07)':'rgba(239,68,68,0.07)', border:`1px solid ${overallScore>=70?'rgba(16,185,129,0.2)':overallScore>=50?'rgba(245,158,11,0.2)':'rgba(239,68,68,0.2)'}` }}>
                <div style={{ fontSize:10, color:'var(--text-muted)', marginBottom:3 }}>Current target</div>
                <div style={{ fontSize:13, fontWeight:700, color:overallScore>=70?'#10b981':overallScore>=50?'#f59e0b':'#ef4444' }}>{la.target_job_role || la.jobs?.title}</div>
                <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>Match: <strong style={{ color:overallScore>=70?'#10b981':overallScore>=50?'#f59e0b':'#ef4444' }}>{overallScore}%</strong></div>
              </div>

              {/* Alternative roles */}
              {insights.jobRecommendations.length > 0 && (
                <>
                  <div style={{ fontSize:11, fontWeight:700, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:8 }}>Better matching roles</div>
                  <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                    {insights.jobRecommendations.slice(0,4).map((role,i) => (
                      <div key={i} style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 10px', background:'rgba(245,158,11,0.06)', borderRadius:9, border:'1px solid rgba(245,158,11,0.15)' }}>
                        <Star size={12} color="#f59e0b" style={{ flexShrink:0 }}/>
                        <span style={{ fontSize:12, fontWeight:600, color:'var(--text-secondary)' }}>{role}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {insights.jobRecommendations.length === 0 && overallScore >= 70 && (
                <div style={{ textAlign:'center', padding:'12px 0', fontSize:12, color:'#10b981' }}>
                  🎉 Your resume is a great fit for <strong>{la.target_job_role}</strong>!
                </div>
              )}
            </>
          ) : (
            <div style={{ textAlign:'center', padding:'30px 0' }}>
              <Briefcase size={36} color="rgba(245,158,11,0.2)" style={{ marginBottom:12 }}/>
              <div style={{ fontSize:12, color:'var(--text-muted)' }}>Upload resume to see job matches</div>
            </div>
          )}
        </Card>
      </div>

      {/* ══ ROW 3: Missing Skills + Missing Keywords + Resume Tips ══ */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:16, marginBottom:20 }}>

        {/* Matched Skills */}
        <Card style={{ background:'rgba(16,185,129,0.04)', border:'1px solid rgba(16,185,129,0.15)' }}>
          <SectionHead icon={CheckCircle} color="#10b981" title="✅ Skills Matched"
            sub={`${gaps.matched.length} exact + ${gaps.semantic.length} semantic`}
            action={<span style={{ fontSize:18, fontWeight:900, color:'#10b981' }}><AnimCount value={gaps.matched.length + gaps.semantic.length} /></span>}
          />
          {gaps.matched.length + gaps.semantic.length > 0 ? (
            <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
              {[...gaps.matched.slice(0,8), ...gaps.semantic.slice(0,4)].map((s,i) => (
                <Pill key={i} label={s} type={i < gaps.matched.length ? 'green' : 'blue'} small />
              ))}
              {(gaps.matched.length + gaps.semantic.length) > 12 && (
                <span style={{ fontSize:11, padding:'3px 9px', borderRadius:99, background:'rgba(255,255,255,0.06)', color:'var(--text-muted)', border:'1px solid rgba(255,255,255,0.1)' }}>+{gaps.matched.length + gaps.semantic.length - 12} more</span>
              )}
            </div>
          ) : (
            <div style={{ textAlign:'center', padding:'16px 0', fontSize:12, color:'var(--text-muted)' }}>
              {la ? 'No skills matched — check resume quality' : 'Run analysis to see matches'}
            </div>
          )}
        </Card>

        {/* Missing Critical Skills */}
        <Card style={{ background:'rgba(239,68,68,0.04)', border:'1px solid rgba(239,68,68,0.15)' }}>
          <SectionHead icon={XCircle} color="#ef4444" title="🚨 Missing Critical Skills"
            sub="Must-have for this role"
            action={<span style={{ fontSize:18, fontWeight:900, color: gaps.missingMandatory.length > 0 ? '#ef4444' : '#10b981' }}><AnimCount value={gaps.missingMandatory.length} /></span>}
          />
          {gaps.missingMandatory.length > 0 ? (
            <>
              <div style={{ display:'flex', flexWrap:'wrap', gap:5, marginBottom:10 }}>
                {gaps.missingMandatory.slice(0,8).map((s,i) => <Pill key={i} label={s} type="red" small />)}
                {gaps.missingMandatory.length > 8 && <span style={{ fontSize:11, padding:'3px 9px', borderRadius:99, background:'rgba(239,68,68,0.08)', color:'#ef4444', border:'1px solid rgba(239,68,68,0.2)' }}>+{gaps.missingMandatory.length - 8} more</span>}
              </div>
              <button onClick={() => navigate('/learning-roadmap')} style={{ fontSize:11, color:'#ef4444', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.25)', padding:'6px 14px', borderRadius:8, cursor:'pointer', fontWeight:600 }}>
                📚 Start Learning These →
              </button>
            </>
          ) : (
            <div style={{ textAlign:'center', padding:'16px 0' }}>
              {la ? <><div style={{ fontSize:28, marginBottom:6 }}>🎉</div><div style={{ fontSize:12, color:'#10b981', fontWeight:600 }}>No critical gaps!</div></> : <div style={{ fontSize:12, color:'var(--text-muted)' }}>Run analysis to find gaps</div>}
            </div>
          )}
        </Card>

        {/* Missing ATS Keywords */}
        <Card style={{ background:'rgba(245,158,11,0.04)', border:'1px solid rgba(245,158,11,0.15)' }}>
          <SectionHead icon={Key} color="#f59e0b" title="🔑 ATS Keywords Missing"
            sub="Add to pass automated screening"
            action={<span style={{ fontSize:18, fontWeight:900, color: gaps.missingKeywords.length > 0 ? '#f59e0b' : '#10b981' }}><AnimCount value={gaps.missingKeywords.length} /></span>}
          />
          {gaps.missingKeywords.length > 0 ? (
            <>
              <div style={{ display:'flex', flexWrap:'wrap', gap:5, marginBottom:10 }}>
                {gaps.missingKeywords.slice(0,8).map((s,i) => <Pill key={i} label={s} type="yellow" small />)}
                {gaps.missingKeywords.length > 8 && <span style={{ fontSize:11, padding:'3px 9px', borderRadius:99, background:'rgba(245,158,11,0.08)', color:'#f59e0b', border:'1px solid rgba(245,158,11,0.2)' }}>+{gaps.missingKeywords.length - 8} more</span>}
              </div>
              <div style={{ fontSize:11, color:'var(--text-muted)', lineHeight:1.5, padding:'7px 10px', background:'rgba(245,158,11,0.05)', borderRadius:8 }}>
                💡 Add these keywords naturally in your experience or skills section.
              </div>
            </>
          ) : (
            <div style={{ textAlign:'center', padding:'16px 0' }}>
              {la ? <><div style={{ fontSize:28, marginBottom:6 }}>✅</div><div style={{ fontSize:12, color:'#10b981', fontWeight:600 }}>Great keyword coverage!</div></> : <div style={{ fontSize:12, color:'var(--text-muted)' }}>Run analysis to check keywords</div>}
            </div>
          )}
        </Card>
      </div>

      {/* ══ ROW 4: Resume Weaknesses + Improvement Tips ══ */}
      {(insights.weakSections.length > 0 || insights.resumeSuggestions.length > 0) && (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:20 }}>
          {insights.weakSections.length > 0 && (
            <Card>
              <SectionHead icon={AlertCircle} color="#ef4444" title="⚠️ Resume Weaknesses" sub="What's holding back your score" />
              <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
                {insights.weakSections.slice(0,4).map((s,i) => (
                  <div key={i} style={{ display:'flex', gap:8, padding:'8px 10px', background:'rgba(239,68,68,0.05)', borderRadius:9, border:'1px solid rgba(239,68,68,0.12)', alignItems:'flex-start' }}>
                    <XCircle size={12} color="#ef4444" style={{ marginTop:1, flexShrink:0 }}/>
                    <span style={{ fontSize:12, color:'var(--text-secondary)', lineHeight:1.5 }}>{s}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
          {insights.resumeSuggestions.length > 0 && (
            <Card>
              <SectionHead icon={TrendingUp} color="#10b981" title="💡 Improvement Tips" sub="AI-powered resume suggestions" />
              <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
                {insights.resumeSuggestions.slice(0,4).map((s,i) => (
                  <div key={i} style={{ display:'flex', gap:8, padding:'8px 10px', background:'rgba(16,185,129,0.05)', borderRadius:9, border:'1px solid rgba(16,185,129,0.12)', alignItems:'flex-start' }}>
                    <CheckCircle size={12} color="#10b981" style={{ marginTop:1, flexShrink:0 }}/>
                    <span style={{ fontSize:12, color:'var(--text-secondary)', lineHeight:1.5 }}>{s}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ══ ROW 5: 4 Pillars Quick Access ══ */}
      <div style={{ marginBottom:12 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
          <Sparkles size={14} color="#818cf8" />
          <span style={{ fontSize:11, fontWeight:700, color:'#818cf8', textTransform:'uppercase', letterSpacing:'0.1em' }}>Core AI Engines</span>
          <div style={{ flex:1, height:1, background:'linear-gradient(90deg,rgba(99,102,241,0.3),transparent)' }} />
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
          {[
            { title:'Semantic ATS Engine',    icon:Cpu,      color:'#6366f1', sub:`${overallScore}% match`, status:'ACTIVE',       to:'/skill-gaps',         desc:'7-dim semantic scoring' },
            { title:'AI Skill Verification',  icon:Shield,   color:'#10b981', sub:`${stats.verified||0} verified`, status:'ACTIVE', to:'/mock-interviews',    desc:'Mock interview testing' },

            { title:'AI Career Roadmap',      icon:Map,      color:'#a78bfa', sub:`${roadmap.length} skills planned`, status:'ACTIVE', to:'/learning-roadmap', desc:'Auto-generated plan' },
          ].map((p,i) => (
            <button key={i} onClick={() => navigate(p.to)} style={{ padding:'18px 16px', borderRadius:16, background:'rgba(255,255,255,0.025)', border:`1px solid rgba(255,255,255,0.07)`, cursor:'pointer', textAlign:'left', transition:'all 0.25s' }}
              onMouseEnter={e => { e.currentTarget.style.background = `${p.color}12`; e.currentTarget.style.borderColor = `${p.color}40`; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.025)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'; e.currentTarget.style.transform = 'translateY(0)'; }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
                <div style={{ width:40, height:40, borderRadius:12, background:`${p.color}20`, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <p.icon size={20} color={p.color} />
                </div>
                <span style={{ fontSize:9.5, padding:'2px 8px', borderRadius:99, background:`${p.color}15`, color:p.color, border:`1px solid ${p.color}30`, fontWeight:700 }}>{p.status}</span>
              </div>
              <div style={{ fontSize:13, fontWeight:800, color:'var(--text-primary)', marginBottom:3, fontFamily:'Outfit,sans-serif' }}>{p.title}</div>
              <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:8 }}>{p.desc}</div>
              <div style={{ fontSize:12, fontWeight:700, color:p.color }}>{p.sub}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
