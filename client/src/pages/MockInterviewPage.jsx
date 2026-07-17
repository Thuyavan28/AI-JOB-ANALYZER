import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, Clock, CheckCircle, XCircle, ChevronRight, AlertCircle, Award, Timer } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { LoadingSkeleton, EmptyState, SkillBadge, ProgressBar, Spinner } from '../components/ui/index';
import ScoreGauge from '../components/ui/ScoreGauge';

export default function MockInterviewPage() {
  const [readyPlans, setReadyPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeInterview, setActiveInterview] = useState(null); // { interview, questions }
  const [attemptId, setAttemptId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentQ, setCurrentQ] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const timerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadReadyPlans();
    return () => clearInterval(timerRef.current);
  }, []);

  const loadReadyPlans = async () => {
    setLoading(true);
    try {
      const [analysesRes] = await Promise.all([api.get('/analyses')]);
      const allAnalyses = analysesRes.data.analyses || [];
      
      // Get all learning plans that are ready-for-interview
      const planPromises = allAnalyses.slice(0, 5).map(a => 
        api.get(`/learning/roadmap/${a.id}`).then(r => r.data.roadmap || []).catch(() => [])
      );
      const allRoadmaps = await Promise.all(planPromises);
      const ready = allRoadmaps.flat().filter(p => p.status === 'ready-for-interview');
      setReadyPlans(ready);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const generateInterview = async (plan) => {
    setGenerating(true);
    try {
      const { data } = await api.post('/interviews/generate', { learning_plan_id: plan.id });
      setActiveInterview({ interview: data.interview, questions: data.questions, plan });
      setAnswers({});
      setCurrentQ(0);
      setResult(null);
      
      // Start interview
      const startRes = await api.post(`/interviews/${data.interview.id}/start`);
      setAttemptId(startRes.data.attempt.id);
      
      // Start timer
      setElapsedTime(0);
      timerRef.current = setInterval(() => setElapsedTime(t => t + 1), 1000);
      
      toast.success('Interview started! Answer all questions to the best of your ability.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate interview.');
    } finally {
      setGenerating(false);
    }
  };

  const saveAnswer = async (questionId, answerText, selectedOption) => {
    if (!activeInterview || !attemptId) return;
    try {
      await api.post(`/interviews/${activeInterview.interview.id}/answer`, {
        attempt_id: attemptId,
        question_id: questionId,
        answer_text: answerText,
        selected_option: selectedOption,
      });
    } catch (err) {
      console.warn('Auto-save failed:', err.message);
    }
  };

  const submitInterview = async () => {
    if (!activeInterview || !attemptId) return;
    const unanswered = activeInterview.questions.filter(q => !answers[q.id]?.text && !answers[q.id]?.option);
    if (unanswered.length > 0 && !window.confirm(`${unanswered.length} question(s) unanswered. Submit anyway?`)) return;

    setSubmitting(true);
    clearInterval(timerRef.current);
    try {
      const { data } = await api.post(`/interviews/${activeInterview.interview.id}/submit`, {
        attempt_id: attemptId,
      });
      setResult(data);
      toast.success(data.passed ? '🎉 You passed! Skill verified!' : 'Interview complete. See your results below.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit interview.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (s) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  const questions = activeInterview?.questions || [];
  const currentQuestion = questions[currentQ];

  // Results View
  if (result) {
    return (
      <div className="fade-in" style={{ maxWidth: 720, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>{result.passed ? '🏆' : '📝'}</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: result.passed ? 'var(--green)' : 'var(--yellow)', fontFamily: 'Outfit, sans-serif', marginBottom: 8 }}>
            {result.passed ? 'Interview Passed!' : 'Interview Complete'}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>
            {result.passed ? `${activeInterview.interview.skill_name} has been added to your verified skills.` : 'Review your results and try again after the cooldown period.'}
          </p>
        </div>

        <div className="glass-card" style={{ padding: 24, marginBottom: 20, textAlign: 'center' }}>
          <ScoreGauge score={result.overallScore} size={180} label="Interview Score" />
          <div style={{ marginTop: 16, display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <span className={`badge ${result.passed ? 'badge-green' : 'badge-yellow'}`} style={{ fontSize: 14, padding: '6px 16px' }}>
              {result.passed ? '✓ PASSED (≥70%)' : `✗ FAILED (<70%)`}
            </span>
          </div>
        </div>

        {result.feedback && (
          <div className="glass-card" style={{ padding: 24, marginBottom: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>AI Feedback</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--green)', marginBottom: 8 }}>✅ Strengths</div>
                <ul style={{ paddingLeft: 16 }}>
                  {(result.feedback.strengths || []).map((s, i) => <li key={i} style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>{s}</li>)}
                </ul>
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--yellow)', marginBottom: 8 }}>📌 Areas to Improve</div>
                <ul style={{ paddingLeft: 16 }}>
                  {(result.feedback.weaknesses || []).map((w, i) => <li key={i} style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>{w}</li>)}
                </ul>
              </div>
            </div>
            {result.feedback.recommendation && (
              <div style={{ padding: 12, background: 'var(--blue-muted)', borderRadius: 10, fontSize: 13, color: 'var(--text-primary)', border: '1px solid rgba(59,130,246,0.3)' }}>
                💡 {result.feedback.recommendation}
              </div>
            )}
            {result.feedback.encouragement && (
              <div style={{ marginTop: 12, fontSize: 14, color: 'var(--brand-primary)', fontStyle: 'italic', textAlign: 'center' }}>
                {result.feedback.encouragement}
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          {result.passed ? (
            <button className="btn btn-primary" onClick={() => navigate('/profile')}>View Verified Skills</button>
          ) : (
            <button className="btn btn-secondary" onClick={() => { setResult(null); setActiveInterview(null); loadReadyPlans(); }}>
              Back to Learning
            </button>
          )}
        </div>
      </div>
    );
  }

  // Interview View
  if (activeInterview) {
    return (
      <div className="fade-in" style={{ maxWidth: 760, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>{activeInterview.interview.skill_name} Interview</h2>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Question {currentQ + 1} of {questions.length}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: 'var(--bg-glass)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
            <Timer size={16} color="var(--yellow)" />
            <span style={{ fontFamily: 'monospace', fontSize: 15, fontWeight: 600, color: 'var(--yellow)' }}>{formatTime(elapsedTime)}</span>
          </div>
        </div>

        {/* Progress */}
        <div style={{ marginBottom: 20 }}>
          <ProgressBar value={currentQ + 1} max={questions.length} showLabel={false} />
        </div>

        {/* Question */}
        {currentQuestion && (
          <div className="glass-card" style={{ padding: 28, marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              <span className={`badge ${currentQuestion.difficulty === 'hard' ? 'badge-red' : currentQuestion.difficulty === 'medium' ? 'badge-yellow' : 'badge-green'}`}>
                {currentQuestion.difficulty}
              </span>
              <span className="badge badge-gray">{currentQuestion.question_type?.replace('-', ' ')}</span>
              {currentQuestion.is_mandatory_practical && <span className="badge badge-purple">Practical</span>}
            </div>

            <p style={{ fontSize: 16, color: 'var(--text-primary)', lineHeight: 1.7, marginBottom: 20, fontWeight: 500 }}>
              {currentQuestion.question_text}
            </p>

            {/* MCQ Options */}
            {currentQuestion.question_type === 'multiple-choice' && currentQuestion.options?.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {currentQuestion.options.map(opt => (
                  <label
                    key={opt.label}
                    style={{
                      display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 16px',
                      borderRadius: 10, cursor: 'pointer',
                      background: answers[currentQuestion.id]?.option === opt.label ? 'rgba(99,102,241,0.12)' : 'var(--bg-glass)',
                      border: answers[currentQuestion.id]?.option === opt.label ? '1px solid var(--brand-primary)' : '1px solid var(--border-subtle)',
                      transition: 'all 200ms',
                    }}
                  >
                    <input
                      type="radio"
                      name={`q-${currentQuestion.id}`}
                      value={opt.label}
                      checked={answers[currentQuestion.id]?.option === opt.label}
                      onChange={() => {
                        setAnswers(prev => ({ ...prev, [currentQuestion.id]: { option: opt.label } }));
                        saveAnswer(currentQuestion.id, '', opt.label);
                      }}
                      style={{ marginTop: 2 }}
                    />
                    <span style={{ fontSize: 14, color: 'var(--text-primary)' }}>
                      <strong style={{ color: 'var(--brand-primary)' }}>{opt.label}.</strong> {opt.text}
                    </span>
                  </label>
                ))}
              </div>
            )}

            {/* Text Answer */}
            {currentQuestion.question_type !== 'multiple-choice' && (
              <textarea
                className="form-input form-textarea"
                placeholder="Type your answer here..."
                rows={6}
                value={answers[currentQuestion.id]?.text || ''}
                onChange={e => {
                  const val = e.target.value;
                  setAnswers(prev => ({ ...prev, [currentQuestion.id]: { text: val } }));
                }}
                onBlur={() => saveAnswer(currentQuestion.id, answers[currentQuestion.id]?.text || '', '')}
                style={{ minHeight: 150 }}
              />
            )}
          </div>
        )}

        {/* Navigation */}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <button
            className="btn btn-secondary"
            onClick={() => setCurrentQ(q => Math.max(0, q - 1))}
            disabled={currentQ === 0}
          >
            ← Previous
          </button>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {questions.map((q, i) => (
              <button
                key={q.id}
                onClick={() => setCurrentQ(i)}
                style={{
                  width: 32, height: 32, borderRadius: '50%', fontSize: 12, fontWeight: 600,
                  background: answers[q.id] ? 'var(--brand-primary)' : i === currentQ ? 'var(--bg-elevated)' : 'var(--bg-glass)',
                  border: `1px solid ${i === currentQ ? 'var(--brand-primary)' : 'var(--border-subtle)'}`,
                  color: answers[q.id] ? 'white' : 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
          {currentQ < questions.length - 1 ? (
            <button className="btn btn-primary" onClick={() => setCurrentQ(q => q + 1)}>Next →</button>
          ) : (
            <button
              id="submit-interview-btn"
              className="btn btn-primary"
              style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}
              onClick={submitInterview}
              disabled={submitting}
            >
              {submitting ? <><Spinner size={16} /> Evaluating...</> : '✓ Submit Interview'}
            </button>
          )}
        </div>
      </div>
    );
  }

  // Main List View
  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', marginBottom: 6 }}>Mock Interviews</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Verify your skills through AI-powered technical interviews</p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1,2,3].map(i => <LoadingSkeleton key={i} height={80} />)}
        </div>
      ) : readyPlans.length === 0 ? (
        <EmptyState
          icon={Mic}
          title="No interviews ready"
          description="Complete learning a skill to unlock its mock interview."
          action={<button className="btn btn-primary" onClick={() => navigate('/learning-roadmap')}>View Roadmap</button>}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {readyPlans.map(plan => (
            <div key={plan.id} className="glass-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div style={{
                width: 48, height: 48, borderRadius: 14, flexShrink: 0,
                background: 'rgba(99,102,241,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Mic size={22} color="var(--brand-primary)" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>{plan.skill_name}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <SkillBadge skill="Ready for Interview" type="green" />
                  <SkillBadge skill={plan.priority} type={PRIORITY_COLORS[plan.priority] || 'gray'} />
                </div>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'right', minWidth: 100 }}>
                <div>10 questions</div>
                <div>70% to pass</div>
              </div>
              <button
                className="btn btn-primary"
                onClick={() => generateInterview(plan)}
                disabled={generating}
                id={`start-interview-${plan.id}`}
              >
                {generating ? <Spinner size={16} /> : <><Mic size={15} /> Start Interview</>}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const PRIORITY_COLORS = { critical: 'red', high: 'yellow', medium: 'blue', low: 'gray' };
