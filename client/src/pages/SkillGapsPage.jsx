import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  CheckCircle, XCircle, AlertCircle, Target, BookOpen, RefreshCw,
  TrendingUp, Zap, Award, Code2, Briefcase, GraduationCap,
  MessageSquare, Key, ChevronRight, Star, Clock, ArrowUpRight, Info,
  BarChart2, Layers, Map
} from 'lucide-react';
import api from '../lib/api';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  PolarRadiusAxis, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
  PieChart, Pie
} from 'recharts';

/* ─────────────────────────────── helpers ──────────────────────────── */
function AnimCount({ value, duration = 1100 }) {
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

/* ─── Donut Ring ────────────────────────────────────────────────────── */
function DonutRing({ pct = 0, size = 140, color = '#6366f1', label, sub, delay = 0 }) {
  const [p, setP] = useState(0);
  useEffect(() => { const t = setTimeout(() => setP(pct), 500 + delay); return () => clearTimeout(t); }, [pct, delay]);
  const r = (size - 18) / 2; const circ = 2 * Math.PI * r;
  const c = pct >= 70 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={10} />
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={c} strokeWidth={10} strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={circ - (p / 100) * circ}
            style={{ transition: `stroke-dashoffset 1.2s cubic-bezier(0.25,1,0.5,1) ${delay}ms`, filter: `drop-shadow(0 0 6px ${c}90)` }} />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: size * 0.2, fontWeight: 900, color: c, lineHeight: 1 }}><AnimCount value={pct} />%</div>
        </div>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{label}</div>
        <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{sub}</div>
      </div>
    </div>
  );
}

/* ─── Animated Bar Row ──────────────────────────────────────────────── */
function BarRow({ label, value, max, color = '#6366f1', delay = 0, suffix = '' }) {
  const [w, setW] = useState(0);
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  useEffect(() => { const t = setTimeout(() => setW(pct), 400 + delay); return () => clearTimeout(t); }, [pct, delay]);
  const c = pct >= 70 ? '#10b981' : pct >= 40 ? '#f59e0b' : pct > 0 ? '#6366f1' : 'rgba(255,255,255,0.2)';
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>{label}</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: c }}>{value}{suffix}</span>
      </div>
      <div style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        <div style={{ height: '100%', borderRadius: 99, width: `${w}%`, background: `linear-gradient(90deg,${c}80,${c})`, transition: `width 1s ease ${delay}ms`, boxShadow: `0 0 8px ${c}60` }} />
      </div>
    </div>
  );
}

/* ─── Skill Pill ────────────────────────────────────────────────────── */
function Pill({ label, type = 'gray', small }) {
  const T = { green:'#10b981', red:'#ef4444', yellow:'#f59e0b', blue:'#818cf8', purple:'#a78bfa', gray:'rgba(255,255,255,0.45)' };
  const c = T[type] || T.gray;
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:4, padding: small?'3px 8px':'5px 12px',
      borderRadius:99, fontSize: small?11:12, fontWeight:600,
      background:`${c}18`, border:`1px solid ${c}40`, color:c, whiteSpace:'nowrap' }}>
      {label}
    </span>
  );
}

/* ─── Section Card ──────────────────────────────────────────────────── */
function Card({ children, style = {}, glow }) {
  return (
    <div style={{
      background:'rgba(255,255,255,0.025)', border:`1px solid rgba(255,255,255,${glow?0.12:0.06})`,
      borderRadius:20, padding:22, ...style,
      ...(glow?{boxShadow:'0 0 40px rgba(99,102,241,0.08)'}:{})
    }}>{children}</div>
  );
}

function CardTitle({ icon:Icon, color='#6366f1', title, sub, right }) {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
        <div style={{ width:32, height:32, borderRadius:9, background:`${color}18`, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <Icon size={15} color={color} />
        </div>
        <div>
          <div style={{ fontSize:13, fontWeight:700, color:'var(--text-primary)' }}>{title}</div>
          {sub && <div style={{ fontSize:10.5, color:'var(--text-muted)', marginTop:1 }}>{sub}</div>}
        </div>
      </div>
      {right}
    </div>
  );
}

/* ─── Big Circular Score ────────────────────────────────────────────── */
function BigScore({ score = 0 }) {
  const [p, setP] = useState(0);
  useEffect(() => { const t = setTimeout(() => setP(score), 300); return () => clearTimeout(t); }, [score]);
  const r = 88; const circ = 2 * Math.PI * r;
  const c = score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
  const label = score >= 85 ? 'Excellent ✨' : score >= 70 ? 'Good Match 👍' : score >= 50 ? 'Moderate ⚡' : score >= 30 ? 'Low Match ⚠️' : 'Mismatch 🔴';
  return (
    <div style={{ position:'relative', width:220, height:220, display:'flex', alignItems:'center', justifyContent:'center' }}>
      <svg width={220} height={220} style={{ transform:'rotate(-90deg)', position:'absolute' }}>
        <circle cx={110} cy={110} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={16} />
        <circle cx={110} cy={110} r={r} fill="none" stroke={c} strokeWidth={16} strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={circ-(p/100)*circ}
          style={{ transition:'stroke-dashoffset 1.5s cubic-bezier(0.25,1,0.5,1)', filter:`drop-shadow(0 0 14px ${c}90)` }} />
      </svg>
      <div style={{ textAlign:'center', zIndex:1 }}>
        <div style={{ fontSize:48, fontWeight:900, color:c, lineHeight:1, fontFamily:'Outfit,sans-serif' }}><AnimCount value={score} />%</div>
        <div style={{ fontSize:12, color:'rgba(255,255,255,0.5)', marginTop:6, textTransform:'uppercase', letterSpacing:'0.1em' }}>ATS Match</div>
        <div style={{ fontSize:13, fontWeight:700, color:c, marginTop:4 }}>{label}</div>
      </div>
    </div>
  );
}

/* ─── Pulsing AI Loader ─────────────────────────────────────────────── */
function AILoader() {
  const steps = ['📄 Extracting resume...','🔍 Parsing job description...','🧠 Semantic matching...','📊 Calculating scores...','💡 Generating insights...','✅ Finalizing report...'];
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI(s=>(s+1)%steps.length), 2800); return()=>clearInterval(t); }, []);
  return (
    <div style={{ textAlign:'center', padding:'80px 40px' }}>
      <div style={{ position:'relative', width:120, height:120, margin:'0 auto 32px' }}>
        {[0,1,2].map(j=>(<div key={j} style={{ position:'absolute', inset:0, borderRadius:'50%', border:'2px solid rgba(99,102,241,0.4)', animation:`pulseRing 2s ease-out ${j*0.66}s infinite` }}/>))}
        <div style={{ position:'absolute', inset:'20%', borderRadius:'50%', background:'linear-gradient(135deg,#6366f1,#8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center', boxShadow:'0 0 40px rgba(99,102,241,0.5)', animation:'float 3s ease-in-out infinite' }}>
          <Zap size={28} color="white"/>
        </div>
      </div>
      <div style={{ fontSize:22, fontWeight:800, color:'var(--text-primary)', fontFamily:'Outfit,sans-serif', marginBottom:10 }}>AI is analyzing your resume...</div>
      <div style={{ fontSize:14, color:'var(--text-muted)', marginBottom:32 }}>Running 11-step ATS analysis engine</div>
      <div style={{ display:'inline-flex', alignItems:'center', gap:10, padding:'10px 20px', borderRadius:99, background:'rgba(99,102,241,0.1)', border:'1px solid rgba(99,102,241,0.2)', fontSize:13, color:'var(--text-secondary)' }}>
        <span style={{ animation:'spin 1s linear infinite', display:'inline-block' }}>⚙️</span>{steps[i]}
      </div>
      <div style={{ display:'flex', justifyContent:'center', gap:6, marginTop:24 }}>
        {steps.map((_,j)=>(<div key={j} style={{ width:j===i?22:6, height:6, borderRadius:99, background:j===i?'#6366f1':'rgba(255,255,255,0.1)', transition:'all 0.4s', boxShadow:j===i?'0 0 8px #6366f1':'none' }}/>))}
      </div>
      <style>{`@keyframes pulseRing{0%{transform:scale(.8);opacity:1}100%{transform:scale(2);opacity:0}} @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}`}</style>
    </div>
  );
}

/* ─── Recharts custom tooltip ───────────────────────────────────────── */
function CustomTooltip({ active, payload, label }) {
  if (!active||!payload?.length) return null;
  return (<div style={{ background:'rgba(15,15,30,0.95)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:10, padding:'8px 12px', fontSize:12 }}>
    <div style={{ color:'var(--text-muted)', marginBottom:2 }}>{label}</div>
    <div style={{ fontWeight:700, color:payload[0]?.value>=70?'#10b981':payload[0]?.value>=50?'#f59e0b':'#ef4444' }}>{payload[0]?.value}%</div>
  </div>);
}

/* ═══════════════════════════════════════════════════════════════════════
   MAIN PAGE
═══════════════════════════════════════════════════════════════════════ */
export default function SkillGapsPage() {
  const [searchParams] = useSearchParams();
  const [analyses, setAnalyses] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail]   = useState(null);
  const [pageLoad, setPageLoad] = useState(true);
  const [loading, setLoading]   = useState(false);
  const [polling, setPolling]   = useState(false);
  const pollRef = useRef(null);
  const navigate = useNavigate();
  const paramId  = searchParams.get('analysisId');

  useEffect(() => { fetchList(); }, []);
  useEffect(() => { if (paramId) loadDetail(paramId); }, [paramId]);

  const fetchList = async () => {
    try {
      const { data } = await api.get('/analyses');
      const list = data.analyses || [];
      setAnalyses(list);
      if (!paramId && list.length > 0) loadDetail(list[0].id);
    } catch(e){ console.error(e); } finally { setPageLoad(false); }
  };

  const loadDetail = async (id) => {
    if (pollRef.current) clearTimeout(pollRef.current);
    setLoading(true); setSelectedId(id);
    try {
      const { data } = await api.get(`/analyses/${id}`);
      setDetail(data);
      if (data.analysis?.status === 'processing') {
        setPolling(true);
        pollRef.current = setTimeout(() => loadDetail(id), 4000);
      } else setPolling(false);
    } catch(e){ console.error(e); } finally { setLoading(false); }
  };

  const a  = detail?.analysis;
  const gaps = detail?.skillGaps || [];
  const plans = detail?.learningPlans || [];

  const matched   = gaps.filter(g=>g.gap_type==='exact-match');
  const semantic  = gaps.filter(g=>g.gap_type==='semantically-matched');
  const mustMiss  = gaps.filter(g=>g.gap_type==='missing-mandatory');
  const niceMiss  = gaps.filter(g=>g.gap_type==='missing-preferred');
  const transfer  = gaps.filter(g=>g.gap_type==='transferable');
  const atsKw     = gaps.filter(g=>g.gap_type==='missing-keyword');

  const totalSkills = matched.length + semantic.length + mustMiss.length + niceMiss.length;
  const matchPct    = totalSkills > 0 ? Math.round(((matched.length+semantic.length)/totalSkills)*100) : 0;
  const missPct     = totalSkills > 0 ? Math.round((mustMiss.length/totalSkills)*100) : 0;
  const kwTotal     = atsKw.length + matched.length; // rough denominator
  const kwPct       = kwTotal > 0 ? Math.round((matched.length/kwTotal)*100) : 0;

  const scoreData = a ? [
    { name:'Technical', score: a.technical_skills_score||0, weight:35 },
    { name:'Experience', score: a.experience_score||0, weight:20 },
    { name:'Projects',  score: a.projects_score||0, weight:15 },
    { name:'Semantic',  score: a.semantic_compatibility_score||0, weight:10 },
    { name:'Keywords',  score: a.keywords_score||0, weight:10 },
    { name:'Education', score: a.education_score||0, weight:5 },
    { name:'Soft Skills',score: a.soft_skills_score||0, weight:5 },
  ] : [];

  const radarData = scoreData.map(d=>({ subject:d.name, A:d.score, fullMark:100 }));

  /* skill donut */
  const skillPieData = [
    { name:'Matched',  value: matched.length,  color:'#10b981' },
    { name:'Semantic', value: semantic.length,  color:'#6366f1' },
    { name:'Missing',  value: mustMiss.length,  color:'#ef4444' },
    { name:'Nice-Have',value: niceMiss.length,  color:'#f59e0b' },
    { name:'Transfer', value: transfer.length,  color:'#a78bfa' },
  ].filter(d=>d.value>0);

  /* plan priority split */
  const highPlans   = plans.filter(p=>p.priority==='high');
  const medPlans    = plans.filter(p=>p.priority==='medium');
  const lowPlans    = plans.filter(p=>p.priority==='low');

  if (pageLoad) return <AILoader />;

  if (analyses.length === 0) return (
    <div style={{ textAlign:'center', padding:'80px 20px' }}>
      <Target size={56} color="rgba(99,102,241,0.35)" style={{ marginBottom:20 }}/>
      <div style={{ fontSize:22, fontWeight:800, color:'var(--text-primary)', marginBottom:8 }}>No analyses yet</div>
      <div style={{ color:'var(--text-muted)', marginBottom:24, fontSize:14 }}>Upload a resume & paste a job description to get your ATS score</div>
      <button className="btn btn-primary btn-lg" onClick={()=>navigate('/job-analyzer')}>🚀 Run First Analysis</button>
    </div>
  );

  return (
    <div className="fade-in" style={{ maxWidth:1300, margin:'0 auto' }}>

      {/* ── Top Bar ── */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24, flexWrap:'wrap', gap:12 }}>
        <div>
          <h1 style={{ fontSize:26, fontWeight:900, color:'var(--text-primary)', fontFamily:'Outfit,sans-serif', marginBottom:4 }}>ATS Analysis Dashboard</h1>
          <p style={{ color:'var(--text-muted)', fontSize:13 }}>AI-powered resume × job description analysis</p>
        </div>
        <div style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
          {/* Analysis switcher */}
          {analyses.length > 1 && (
            <select
              value={selectedId||''}
              onChange={e=>loadDetail(e.target.value)}
              className="form-input form-select"
              style={{ fontSize:13, padding:'7px 12px', borderRadius:10, minWidth:200, height:38 }}
            >
              {analyses.map(it=>(
                <option key={it.id} value={it.id}>{it.jobs?.title||'Untitled'} — {it.jobs?.company||''} ({it.overall_score||0}%)</option>
              ))}
            </select>
          )}
          <button className="btn btn-primary" onClick={()=>navigate('/job-analyzer')} style={{ display:'flex', alignItems:'center', gap:7 }}>
            <RefreshCw size={14}/> New Analysis
          </button>
        </div>
      </div>

      {/* ── Loading ── */}
      {loading ? <AILoader /> : !a ? (
        <div style={{ textAlign:'center', padding:60, color:'var(--text-muted)' }}><Target size={40} style={{ opacity:.3, marginBottom:12 }}/><div>Select an analysis above</div></div>
      ) : a.status === 'processing' ? <AILoader /> : (
        <>
          {/* ══ ROW 1: Big Score + Radar + Donut ══ */}
          <div style={{ display:'grid', gridTemplateColumns:'auto 1fr auto', gap:16, marginBottom:16, alignItems:'stretch' }}>

            {/* Big Score */}
            <Card glow style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:16, padding:'32px 28px', background:'linear-gradient(135deg,rgba(99,102,241,0.1),rgba(139,92,246,0.05))' }}>
              <BigScore score={a.overall_score||0} />
              <div style={{ textAlign:'center' }}>
                <div style={{ fontSize:12, color:'var(--text-muted)' }}>
                  {a.detected_resume_role && <><span style={{ color:'#818cf8', fontWeight:600 }}>{a.detected_resume_role}</span> → </>}
                  <span style={{ fontWeight:600, color:'var(--text-secondary)' }}>{a.target_job_role}</span>
                </div>
              </div>
              {a.is_role_mismatch && (
                <div style={{ padding:'8px 12px', borderRadius:10, background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.2)', maxWidth:200, textAlign:'center' }}>
                  <AlertCircle size={13} color="#ef4444" style={{ marginBottom:4 }}/>
                  <div style={{ fontSize:11, color:'#ef4444', fontWeight:600, marginBottom:2 }}>Role Mismatch</div>
                  <div style={{ fontSize:10, color:'var(--text-secondary)', lineHeight:1.4 }}>{a.raw_ai_response?.roleMismatchExplanation?.slice(0,70)}...</div>
                </div>
              )}
            </Card>

            {/* Radar */}
            <Card>
              <CardTitle icon={BarChart2} color="#6366f1" title="Category Breakdown" sub="7-dimension ATS score" />
              <ResponsiveContainer width="100%" height={240}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.07)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill:'rgba(255,255,255,0.45)', fontSize:11 }}/>
                  <PolarRadiusAxis domain={[0,100]} tick={false} axisLine={false}/>
                  <Radar name="Score" dataKey="A" stroke="#6366f1" fill="#6366f1" fillOpacity={0.28} strokeWidth={2}/>
                </RadarChart>
              </ResponsiveContainer>
            </Card>

            {/* Skills Donut */}
            <Card style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', minWidth:200, padding:'24px 20px' }}>
              <CardTitle icon={Layers} color="#a78bfa" title="Skill Coverage" sub="Distribution breakdown"/>
              {skillPieData.length > 0 ? (
                <>
                  <PieChart width={160} height={160}>
                    <Pie data={skillPieData} cx={80} cy={80} innerRadius={48} outerRadius={72} paddingAngle={3} dataKey="value" strokeWidth={0}>
                      {skillPieData.map((d,i)=>(<Cell key={i} fill={d.color}/>))}
                    </Pie>
                    <Tooltip formatter={(v,n)=>[v+' skills', n]} contentStyle={{ background:'rgba(10,10,25,0.95)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:8, fontSize:11 }}/>
                  </PieChart>
                  <div style={{ display:'flex', flexDirection:'column', gap:5, width:'100%', marginTop:4 }}>
                    {skillPieData.map(d=>(
                      <div key={d.name} style={{ display:'flex', alignItems:'center', gap:7, fontSize:11 }}>
                        <div style={{ width:8, height:8, borderRadius:99, background:d.color, flexShrink:0 }}/>
                        <span style={{ color:'var(--text-secondary)', flex:1 }}>{d.name}</span>
                        <span style={{ fontWeight:700, color:d.color }}>{d.value}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div style={{ fontSize:12, color:'var(--text-muted)', textAlign:'center', padding:'20px 0' }}>Run analysis to see skill distribution</div>
              )}
            </Card>
          </div>

          {/* ══ ROW 2: Score Bars + 4 Donut Mini Rings ══ */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>

            {/* Horizontal Bar Chart for scores */}
            <Card>
              <CardTitle icon={Award} color="#f59e0b" title="ATS Score Breakdown" sub="Weighted by category importance"/>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={scoreData} layout="vertical" margin={{ left:10, right:30, top:4, bottom:4 }}>
                  <XAxis type="number" domain={[0,100]} tick={{ fill:'rgba(255,255,255,0.3)', fontSize:10 }} tickLine={false} axisLine={false}/>
                  <YAxis type="category" dataKey="name" tick={{ fill:'rgba(255,255,255,0.55)', fontSize:11 }} tickLine={false} axisLine={false} width={70}/>
                  <Tooltip content={<CustomTooltip/>}/>
                  <Bar dataKey="score" radius={[0,6,6,0]} maxBarSize={20}>
                    {scoreData.map((d,i)=>{
                      const c = d.score>=70?'#10b981':d.score>=50?'#f59e0b':'#ef4444';
                      return <Cell key={i} fill={c}/>;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>

            {/* 4 Mini Donut Rings */}
            <Card>
              <CardTitle icon={Target} color="#10b981" title="Key Metrics" sub="At a glance"/>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20, paddingTop:8 }}>
                <DonutRing pct={matchPct} size={120} label="Skills Matched" sub={`${matched.length+semantic.length} of ${totalSkills}`} delay={0}/>
                <DonutRing pct={a.technical_skills_score||0} size={120} label="Technical Score" sub="35% weight" delay={100}/>
                <DonutRing pct={a.experience_score||0} size={120} label="Experience" sub="20% weight" delay={200}/>
                <DonutRing pct={a.keywords_score||0} size={120} label="ATS Keywords" sub="10% weight" delay={300}/>
              </div>
            </Card>
          </div>

          {/* ══ ROW 3: Matched vs Missing + ATS Keywords ══ */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:16, marginBottom:16 }}>

            {/* Matched Skills */}
            <Card style={{ background:'rgba(16,185,129,0.04)', border:'1px solid rgba(16,185,129,0.15)' }}>
              <CardTitle icon={CheckCircle} color="#10b981" title="✅ Matched Skills"
                sub={`${matched.length} exact · ${semantic.length} semantic`}
                right={<div style={{ fontSize:22, fontWeight:900, color:'#10b981' }}><AnimCount value={matched.length+semantic.length}/></div>}/>
              {/* progress visual */}
              <div style={{ height:6, borderRadius:99, background:'rgba(16,185,129,0.1)', marginBottom:14, overflow:'hidden' }}>
                <div style={{ height:'100%', width:`${matchPct}%`, background:'linear-gradient(90deg,#10b98180,#10b981)', borderRadius:99, transition:'width 1s ease', boxShadow:'0 0 8px #10b98160' }}/>
              </div>
              <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                {matched.map((g,i)=><Pill key={i} label={g.skill_name} type="green" small/>)}
                {semantic.map((g,i)=><Pill key={'s'+i} label={g.skill_name} type="blue" small/>)}
                {matched.length===0&&semantic.length===0 && (
                  <div style={{ fontSize:12, color:'var(--text-muted)', padding:'8px 0', width:'100%', textAlign:'center' }}>
                    <div style={{ fontSize:28, marginBottom:6 }}>📭</div>
                    No skills matched yet — make sure resume is uploaded and job description has keywords.
                  </div>
                )}
              </div>
            </Card>

            {/* Missing Critical Skills */}
            <Card style={{ background:'rgba(239,68,68,0.04)', border:'1px solid rgba(239,68,68,0.15)' }}>
              <CardTitle icon={XCircle} color="#ef4444" title="🚨 Critical Gaps"
                sub="Must-have for this role"
                right={<div style={{ fontSize:22, fontWeight:900, color: mustMiss.length>0?'#ef4444':'#10b981' }}><AnimCount value={mustMiss.length}/></div>}/>
              <div style={{ height:6, borderRadius:99, background:'rgba(239,68,68,0.1)', marginBottom:14, overflow:'hidden' }}>
                <div style={{ height:'100%', width:`${missPct}%`, background:'linear-gradient(90deg,#ef444480,#ef4444)', borderRadius:99, transition:'width 1s ease', boxShadow:missPct>0?'0 0 8px #ef444460':'none' }}/>
              </div>
              {mustMiss.length === 0 ? (
                <div style={{ textAlign:'center', padding:'12px 0' }}>
                  <div style={{ fontSize:36, marginBottom:8 }}>🎉</div>
                  <div style={{ fontSize:13, fontWeight:700, color:'#10b981', marginBottom:4 }}>No Critical Gaps!</div>
                  <div style={{ fontSize:11, color:'var(--text-muted)' }}>Your resume covers all mandatory requirements</div>
                </div>
              ) : (
                <>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom:12 }}>
                    {mustMiss.map((g,i)=><Pill key={i} label={g.skill_name} type="red" small/>)}
                  </div>
                  <button onClick={()=>navigate('/learning-roadmap')} style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 14px', borderRadius:10, background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.25)', color:'#ef4444', fontSize:12, fontWeight:600, cursor:'pointer', width:'100%', justifyContent:'center' }}>
                    <BookOpen size={12}/> Start Learning Roadmap <ChevronRight size={12}/>
                  </button>
                </>
              )}
            </Card>

            {/* ATS Keywords */}
            <Card style={{ background:'rgba(245,158,11,0.04)', border:'1px solid rgba(245,158,11,0.15)' }}>
              <CardTitle icon={Key} color="#f59e0b" title="🔑 Missing ATS Keywords"
                sub="Add to pass automated screening"
                right={<div style={{ fontSize:22, fontWeight:900, color: atsKw.length>0?'#f59e0b':'#10b981' }}><AnimCount value={atsKw.length}/></div>}/>
              <div style={{ height:6, borderRadius:99, background:'rgba(245,158,11,0.1)', marginBottom:14, overflow:'hidden' }}>
                <div style={{ height:'100%', width:`${atsKw.length > 0 ? Math.min(100, atsKw.length * 8) : 0}%`, background:'linear-gradient(90deg,#f59e0b80,#f59e0b)', borderRadius:99, transition:'width 1s ease', boxShadow:atsKw.length>0?'0 0 8px #f59e0b60':'none' }}/>
              </div>
              {atsKw.length === 0 ? (
                <div style={{ textAlign:'center', padding:'12px 0' }}>
                  <div style={{ fontSize:36, marginBottom:8 }}>✅</div>
                  <div style={{ fontSize:13, fontWeight:700, color:'#10b981', marginBottom:4 }}>Great Keyword Coverage!</div>
                  <div style={{ fontSize:11, color:'var(--text-muted)' }}>Your resume has all the ATS keywords</div>
                </div>
              ) : (
                <>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom:10 }}>
                    {atsKw.map((g,i)=><Pill key={i} label={g.skill_name} type="yellow" small/>)}
                  </div>
                  <div style={{ fontSize:11, color:'var(--text-muted)', padding:'8px 10px', background:'rgba(245,158,11,0.06)', borderRadius:8, lineHeight:1.5 }}>
                    💡 Add these naturally in your experience section to improve ATS pass rate.
                  </div>
                </>
              )}
            </Card>
          </div>

          {/* ══ ROW 4: Weaknesses + Suggestions ══ */}
          {(a.raw_ai_response?.weakResumeSections?.length > 0 || a.raw_ai_response?.resumeSuggestions?.length > 0) && (
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
              {a.raw_ai_response?.weakResumeSections?.length > 0 && (
                <Card>
                  <CardTitle icon={AlertCircle} color="#ef4444" title="⚠️ Resume Weaknesses" sub="What's holding your score back"/>
                  <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                    {a.raw_ai_response.weakResumeSections.map((s,i)=>(
                      <div key={i} style={{ display:'flex', gap:8, alignItems:'flex-start', padding:'8px 10px', background:'rgba(239,68,68,0.05)', borderRadius:9, border:'1px solid rgba(239,68,68,0.1)' }}>
                        <XCircle size={13} color="#ef4444" style={{ marginTop:1, flexShrink:0 }}/>
                        <span style={{ fontSize:12, color:'var(--text-secondary)', lineHeight:1.5 }}>{s}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
              {a.raw_ai_response?.resumeSuggestions?.length > 0 && (
                <Card>
                  <CardTitle icon={TrendingUp} color="#10b981" title="💡 Improvement Tips" sub="AI-powered suggestions"/>
                  <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                    {a.raw_ai_response.resumeSuggestions.map((s,i)=>(
                      <div key={i} style={{ display:'flex', gap:8, alignItems:'flex-start', padding:'8px 10px', background:'rgba(16,185,129,0.05)', borderRadius:9, border:'1px solid rgba(16,185,129,0.1)' }}>
                        <ArrowUpRight size={13} color="#10b981" style={{ marginTop:1, flexShrink:0 }}/>
                        <span style={{ fontSize:12, color:'var(--text-secondary)', lineHeight:1.5 }}>{s}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}

          {/* ══ ROW 5: Learning Roadmap Timeline ══ */}
          {plans.length > 0 && (
            <Card style={{ marginBottom:16 }}>
              <CardTitle icon={Map} color="#8b5cf6" title="🗺️ Learning Roadmap"
                sub={`${plans.length} skills to master — prioritized learning path`}
                right={<button onClick={()=>navigate('/learning-roadmap')} style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 14px', borderRadius:9, background:'rgba(139,92,246,0.15)', border:'1px solid rgba(139,92,246,0.3)', color:'#a78bfa', fontSize:12, fontWeight:600, cursor:'pointer' }}>View Full Roadmap <ChevronRight size={12}/></button>}/>

              {/* Priority sections */}
              {[
                { label:'🔴 High Priority', items:highPlans, color:'#ef4444', bg:'rgba(239,68,68,0.06)', border:'rgba(239,68,68,0.15)' },
                { label:'🟡 Medium Priority', items:medPlans, color:'#f59e0b', bg:'rgba(245,158,11,0.06)', border:'rgba(245,158,11,0.15)' },
                { label:'🟢 Low Priority', items:lowPlans, color:'#10b981', bg:'rgba(16,185,129,0.06)', border:'rgba(16,185,129,0.15)' },
              ].filter(s=>s.items.length>0).map((section,si)=>(
                <div key={si} style={{ marginBottom:si<2?20:0 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:section.color, marginBottom:10, textTransform:'uppercase', letterSpacing:'0.07em' }}>{section.label} ({section.items.length})</div>
                  {/* Timeline */}
                  <div style={{ position:'relative', paddingLeft:24 }}>
                    {/* Vertical line */}
                    <div style={{ position:'absolute', left:8, top:0, bottom:0, width:2, background:`linear-gradient(180deg,${section.color}60,transparent)`, borderRadius:2 }}/>
                    <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                      {section.items.map((plan,i)=>(
                        <div key={i} style={{ position:'relative' }}>
                          {/* Dot */}
                          <div style={{ position:'absolute', left:-20, top:12, width:12, height:12, borderRadius:'50%', background:section.color, boxShadow:`0 0 8px ${section.color}80`, border:'2px solid rgba(0,0,0,0.3)' }}/>
                          <div style={{ padding:'12px 16px', background:section.bg, border:`1px solid ${section.border}`, borderRadius:12 }}>
                            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:6 }}>
                              <div style={{ fontSize:13, fontWeight:700, color:'var(--text-primary)' }}>{plan.skill_name}</div>
                              <div style={{ display:'flex', gap:6 }}>
                                {plan.difficulty && (
                                  <span style={{ fontSize:10, padding:'2px 8px', borderRadius:99, background:'rgba(255,255,255,0.06)', color:'var(--text-muted)', fontWeight:600, textTransform:'uppercase' }}>
                                    {plan.difficulty}
                                  </span>
                                )}
                                {plan.estimated_hours && (
                                  <span style={{ fontSize:10, padding:'2px 8px', borderRadius:99, background:'rgba(255,255,255,0.06)', color:'var(--text-muted)', display:'flex', alignItems:'center', gap:3 }}>
                                    <Clock size={9}/>{plan.estimated_hours}h
                                  </span>
                                )}
                              </div>
                            </div>
                            {plan.reason && <div style={{ fontSize:11, color:'var(--text-muted)', lineHeight:1.5 }}>{plan.reason}</div>}
                            {plan.prerequisite_skills?.length > 0 && (
                              <div style={{ marginTop:8, display:'flex', gap:5, flexWrap:'wrap', alignItems:'center' }}>
                                <span style={{ fontSize:10, color:'var(--text-muted)' }}>Prerequisites:</span>
                                {plan.prerequisite_skills.map((s,j)=><Pill key={j} label={s} type="gray" small/>)}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}

              {/* Bottom summary bar */}
              <div style={{ marginTop:20, padding:'14px 16px', background:'rgba(139,92,246,0.06)', borderRadius:12, border:'1px solid rgba(139,92,246,0.15)' }}>
                <div style={{ display:'flex', gap:24, flexWrap:'wrap' }}>
                  {[
                    { label:'Total Skills to Learn', value:plans.length, color:'#8b5cf6' },
                    { label:'Est. Total Hours', value: plans.reduce((s,p)=>s+(p.estimated_hours||0),0)+'h', color:'#6366f1' },
                    { label:'High Priority', value:highPlans.length, color:'#ef4444' },
                    { label:'Medium Priority', value:medPlans.length, color:'#f59e0b' },
                  ].map(stat=>(
                    <div key={stat.label} style={{ textAlign:'center' }}>
                      <div style={{ fontSize:20, fontWeight:900, color:stat.color }}>{stat.value}</div>
                      <div style={{ fontSize:10, color:'var(--text-muted)' }}>{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {/* ══ ROW 6: Score Explanation (Judge-Friendly) ══ */}
          <Card style={{ marginBottom:16 }}>
            <CardTitle icon={Info} color="#6366f1" title="📋 How Your Score Was Calculated" sub="Simple explanation — no jargon"/>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:12 }}>
              {[
                {
                  category: 'Technical Skills (35%)',
                  score: a.technical_skills_score||0,
                  icon: '💻',
                  color: (a.technical_skills_score||0)>=70?'#10b981':(a.technical_skills_score||0)>=50?'#f59e0b':'#ef4444',
                  what: 'How many of the required technical skills appear in your resume',
                  matched: matched.length,
                  total: matched.length + mustMiss.length,
                },
                {
                  category: 'Experience (20%)',
                  score: a.experience_score||0,
                  icon: '🏢',
                  color: (a.experience_score||0)>=70?'#10b981':(a.experience_score||0)>=50?'#f59e0b':'#ef4444',
                  what: 'How relevant your work history is to this job role',
                  matched: null, total: null,
                },
                {
                  category: 'Project Relevance (15%)',
                  score: a.projects_score||0,
                  icon: '🛠️',
                  color: (a.projects_score||0)>=70?'#10b981':(a.projects_score||0)>=50?'#f59e0b':'#ef4444',
                  what: 'Whether your projects show hands-on experience in this field',
                  matched: null, total: null,
                },
                {
                  category: 'ATS Keywords (10%)',
                  score: a.keywords_score||0,
                  icon: '🔑',
                  color: (a.keywords_score||0)>=70?'#10b981':(a.keywords_score||0)>=50?'#f59e0b':'#ef4444',
                  what: 'How many ATS filter keywords from the job description are in your resume',
                  matched: matched.length, total: matched.length + atsKw.length,
                },
                {
                  category: 'Semantic Fit (10%)',
                  score: a.semantic_compatibility_score||0,
                  icon: '🧠',
                  color: (a.semantic_compatibility_score||0)>=70?'#10b981':(a.semantic_compatibility_score||0)>=50?'#f59e0b':'#ef4444',
                  what: 'Whether your overall role profile matches the job — even with different tech names',
                  matched: semantic.length, total: null,
                },
                {
                  category: 'Education (5%)',
                  score: a.education_score||0,
                  icon: '🎓',
                  color: (a.education_score||0)>=70?'#10b981':(a.education_score||0)>=50?'#f59e0b':'#ef4444',
                  what: 'Whether your degree or certifications match what the job requires',
                  matched: null, total: null,
                },
                {
                  category: 'Soft Skills (5%)',
                  score: a.soft_skills_score||0,
                  icon: '🤝',
                  color: (a.soft_skills_score||0)>=70?'#10b981':(a.soft_skills_score||0)>=50?'#f59e0b':'#ef4444',
                  what: 'Communication, leadership and teamwork skills mentioned in your resume',
                  matched: null, total: null,
                },
              ].map((item,i)=>(
                <div key={i} style={{ padding:'14px 14px', background:`${item.color}08`, borderRadius:12, border:`1px solid ${item.color}25` }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                      <span style={{ fontSize:18 }}>{item.icon}</span>
                      <span style={{ fontSize:12, fontWeight:700, color:'var(--text-primary)' }}>{item.category}</span>
                    </div>
                    <div style={{ fontSize:20, fontWeight:900, color:item.color }}>{item.score}%</div>
                  </div>
                  {/* Mini bar */}
                  <div style={{ height:5, borderRadius:99, background:'rgba(255,255,255,0.06)', marginBottom:8, overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${item.score}%`, background:item.color, borderRadius:99, transition:'width 1s ease', boxShadow:`0 0 6px ${item.color}60` }}/>
                  </div>
                  <div style={{ fontSize:11, color:'var(--text-secondary)', lineHeight:1.5, marginBottom: item.matched!=null?6:0 }}>
                    {item.what}
                  </div>
                  {item.matched!=null && item.total!=null && (
                    <div style={{ fontSize:11, fontWeight:600, color:item.color }}>
                      {item.matched} of {item.total} matched
                    </div>
                  )}
                  {item.matched!=null && item.total==null && (
                    <div style={{ fontSize:11, fontWeight:600, color:item.color }}>
                      {item.matched} semantic matches found
                    </div>
                  )}
                  {/* AI evidence if available */}
                  {a.raw_ai_response?.evidence?.[i] && (
                    <div style={{ marginTop:7, fontSize:10.5, color:'var(--text-muted)', fontStyle:'italic', lineHeight:1.5, borderTop:'1px solid rgba(255,255,255,0.06)', paddingTop:6 }}>
                      🤖 {a.raw_ai_response.evidence[i]}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>

          {/* ══ Alternative Roles ══ */}
          {a.is_role_mismatch && a.raw_ai_response?.recommendedAlternativeRoles?.length > 0 && (
            <Card style={{ marginBottom:16, background:'rgba(245,158,11,0.04)', border:'1px solid rgba(245,158,11,0.15)' }}>
              <CardTitle icon={Star} color="#f59e0b" title="🔀 Better Matching Roles" sub="Based on your resume profile"/>
              <p style={{ fontSize:13, color:'var(--text-secondary)', lineHeight:1.6, marginBottom:14 }}>{a.raw_ai_response.roleMismatchExplanation}</p>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                {a.raw_ai_response.recommendedAlternativeRoles.map(r=>(<Pill key={r} label={r} type="yellow"/>))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
