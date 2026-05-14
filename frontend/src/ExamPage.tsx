import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from './api';
import { Paper, Question, questionTypeLabels } from './types';

export default function ExamPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [paper, setPaper] = useState<Paper | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [started, setStarted] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      (async () => {
        const res = await api.getPaper(id);
        setPaper(res.data);
        const qRes = await api.getQuestions(id);
        setQuestions(qRes.data || []);
        setLoading(false);
      })();
    }
  }, [id]);

  const startExam = async () => {
    if (!studentName.trim()) return;
    try {
      const res = await api.createExam({ paper_id: id, student_name: studentName, student_id: studentId });
      setSessionId(res.data.id);
      setStarted(true);
    } catch (e: any) { alert(e.message); }
  };

  const submitExam = async () => {
    if (!sessionId) return;
    setSubmitting(true);
    try {
      const answerList = questions.map(q => ({ question_id: q.id, answer: answers[q.id] || '' }));
      const res = await api.grade({ session_id: sessionId, answers: answerList });
      navigate(`/result/${res.data.session_id}`);
    } catch (e: any) { alert(e.message); }
    finally { setSubmitting(false); }
  };

  const setAnswer = (qid: string, val: string) => setAnswers(prev => ({ ...prev, [qid]: val }));

  if (loading) return <div className="text-center py-12 text-gray-400">加载中...</div>;
  if (!paper) return <div className="text-center py-12 text-gray-400">试卷不存在</div>;

  if (!started) {
    return (
      <div className="max-w-md mx-auto mt-20">
        <div className="card">
          <h2 className="text-xl font-bold mb-2">{paper.name}</h2>
          <p className="text-sm text-gray-500 mb-4">
            {paper.exam_type} · {questions.length}题 · {paper.total_score}分 · {paper.duration}分钟
          </p>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">考生姓名 *</label>
              <input className="w-full border rounded-lg px-3 py-2 text-sm"
                value={studentName} onChange={e => setStudentName(e.target.value)} placeholder="输入姓名" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">考号（可选）</label>
              <input className="w-full border rounded-lg px-3 py-2 text-sm"
                value={studentId} onChange={e => setStudentId(e.target.value)} placeholder="输入考号" />
            </div>
            <button onClick={startExam} disabled={!studentName.trim()}
              className="w-full py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">
              开始考试
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="sticky top-0 bg-white shadow-sm border-b z-10 -mx-4 px-4 py-3 mb-6">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div>
            <h2 className="font-bold">{paper.name}</h2>
            <p className="text-sm text-gray-500">考生: {studentName} · {questions.length}题</p>
          </div>
          <button onClick={submitExam} disabled={submitting}
            className="px-6 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50">
            {submitting ? '批改中...' : '交卷'}
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {questions.map((q, idx) => (
          <div key={q.id} className="card">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg font-bold text-gray-800">{idx + 1}.</span>
              <span className={`text-xs px-2 py-0.5 rounded ${q.type === 'short_answer' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                {questionTypeLabels[q.type]}
              </span>
              <span className="text-sm text-gray-400">({q.score}分)</span>
            </div>
            <p className="text-gray-800 mb-3">{q.content}</p>

            {(q.type === 'single_choice' || q.type === 'multi_choice') && (
              <div className="space-y-2">
                {q.options?.filter(Boolean).map((opt, oi) => {
                  const val = String.fromCharCode(65 + oi);
                  const isMulti = q.type === 'multi_choice';
                  return (
                    <label key={oi} className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-pointer">
                      <input type={isMulti ? 'checkbox' : 'radio'} name={`q-${q.id}`} value={val}
                        checked={isMulti ? (answers[q.id] || '').includes(val) : answers[q.id] === val}
                        onChange={() => {
                          if (isMulti) {
                            const cur = answers[q.id] || '';
                            setAnswer(q.id, cur.includes(val) ? cur.replace(val, '') : cur + val);
                          } else { setAnswer(q.id, val); }
                        }}
                        className="w-4 h-4" />
                      <span className="text-sm">{val}. {opt}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {q.type === 'true_false' && (
              <div className="flex gap-4">
                {['对', '错'].map(opt => (
                  <label key={opt} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name={`q-${q.id}`} checked={answers[q.id] === opt}
                      onChange={() => setAnswer(q.id, opt)} className="w-4 h-4" />
                    <span className="text-sm">{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {q.type === 'short_answer' && (
              <textarea className="w-full border rounded-lg px-3 py-2 text-sm min-h-[100px]"
                value={answers[q.id] || ''} onChange={e => setAnswer(q.id, e.target.value)}
                placeholder="请输入你的答案..." />
            )}
          </div>
        ))}
      </div>

      <div className="mt-8 text-center pb-8">
        <button onClick={submitExam} disabled={submitting}
          className="px-10 py-3 bg-green-600 text-white rounded-xl font-bold text-lg hover:bg-green-700 disabled:opacity-50 shadow-lg">
          {submitting ? '正在批改...' : '交卷并查看成绩'}
        </button>
      </div>
    </div>
  );
}
