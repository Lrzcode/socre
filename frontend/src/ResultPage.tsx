import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from './api';
import { GradingResult, questionTypeLabels } from './types';

export default function ResultPage() {
  const { sid } = useParams<{ sid: string }>();
  const navigate = useNavigate();
  const [result, setResult] = useState<GradingResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (sid) {
      (async () => {
        try {
          const res = await api.getExam(sid);
          setResult({
            session_id: res.data.id,
            total_score: res.data.total_score,
            max_score: 100,
            correct_count: res.data.answers?.filter((a: any) => a.is_correct).length || 0,
            total_count: res.data.answers?.length || 0,
            answers: res.data.answers || [],
          });
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
      })();
    }
  }, [sid]);

  if (loading) return <div className="text-center py-12 text-gray-400">加载中...</div>;
  if (!result) return <div className="text-center py-12 text-gray-400">结果不存在</div>;

  const scorePercent = result.total_count > 0 ? Math.round((result.total_score / result.max_score) * 100) : 0;

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/exams')} className="text-gray-500 hover:text-gray-700">← 返回</button>
        <h1 className="text-2xl font-bold text-gray-800">考试成绩</h1>
      </div>

      <div className="card mb-6 text-center">
        <div className={`text-5xl font-bold mb-2 ${scorePercent >= 60 ? 'text-green-600' : 'text-red-500'}`}>
          {result.total_score}
        </div>
        <p className="text-gray-500">
          总分 / {result.max_score}分 · 正确 {result.correct_count}/{result.total_count}题 · {scorePercent}分
        </p>
        <div className="w-full bg-gray-200 rounded-full h-3 mt-4">
          <div className={`h-3 rounded-full transition-all ${scorePercent >= 60 ? 'bg-green-500' : 'bg-red-400'}`}
            style={{ width: `${Math.min(100, scorePercent)}%` }} />
        </div>
      </div>

      <h2 className="font-bold text-gray-800 mb-3">答题详情</h2>
      <div className="space-y-3">
        {result.answers.map((a, idx) => (
          <div key={a.id} className={`card border-l-4 ${
            a.question_type === 'short_answer'
              ? a.score >= a.max_score * 0.6 ? 'border-l-green-400' : 'border-l-orange-400'
              : a.is_correct ? 'border-l-green-400' : 'border-l-red-400'
          }`}>
            <div className="flex items-start gap-3">
              <span className="text-lg font-bold text-gray-800 min-w-[2rem]">{idx + 1}.</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs px-2 py-0.5 rounded ${a.question_type === 'short_answer' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                    {questionTypeLabels[a.question_type]}
                  </span>
                  <span className={`text-xs font-bold ${
                    a.question_type === 'short_answer'
                      ? a.score >= a.max_score * 0.6 ? 'text-green-600' : 'text-orange-600'
                      : a.is_correct ? 'text-green-600' : 'text-red-500'
                  }`}>
                    {a.score}/{a.max_score}分
                    {a.question_type !== 'short_answer' && (a.is_correct ? ' ✓' : ' ✗')}
                  </span>
                </div>
                <p className="text-sm text-gray-800 mb-2">{a.question_content}</p>

                <div className="text-sm">
                  <span className="text-gray-400">你的答案：</span>
                  <span className={a.question_type !== 'short_answer' && a.is_correct ? 'text-green-700 font-medium' : 'text-red-600'}>
                    {a.student_answer || '(未作答)'}
                  </span>
                </div>

                {a.question_type === 'short_answer' && a.keyword_matches && a.keyword_matches.length > 0 && (
                  <div className="mt-2">
                    <span className="text-xs text-gray-400">关键词匹配：</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {a.keyword_matches.map((km, i) => (
                        <span key={i} className={`px-2 py-0.5 rounded text-xs ${km.matched ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400 line-through'}`}>
                          {km.keyword} {km.matched ? `(+${km.score}分)` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {a.question_type !== 'short_answer' && (
                  <div className="text-sm mt-1">
                    <span className="text-gray-400">正确答案：</span>
                    <span className="text-green-700 font-medium">{a.standard_answer}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="text-center mt-8 pb-8">
        <button onClick={() => navigate('/exams')} className="px-8 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          查看所有考试记录
        </button>
      </div>
    </div>
  );
}
