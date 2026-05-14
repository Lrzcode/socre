import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';
import { ExamSession } from './types';

export default function ExamSessions() {
  const [sessions, setSessions] = useState<ExamSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadSessions(); }, []);

  const loadSessions = async () => {
    try {
      const res = await api.getExams();
      setSessions(res.data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  if (loading) return <div className="text-center py-12 text-gray-400">加载中...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">考试记录</h1>
      {sessions.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-2">📊</p>
          <p>暂无考试记录</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map(s => (
            <div key={s.id} className="card hover:shadow-sm transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-gray-800">{s.student_name}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      s.status === 'completed' ? 'bg-green-100 text-green-700' :
                      s.status === 'grading' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      {s.status === 'completed' ? '已完成' : s.status === 'grading' ? '批改中' : '待批改'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">{s.paper_name} · {s.student_id}</p>
                  <p className="text-xs text-gray-400">{new Date(s.created_at).toLocaleString('zh-CN')}</p>
                </div>
                <div className="text-right">
                  {s.status === 'completed' ? (
                    <>
                      <div className="text-2xl font-bold text-green-600">{s.total_score}</div>
                      <Link to={`/result/${s.id}`} className="text-sm text-blue-600 hover:underline">查看详情</Link>
                    </>
                  ) : (
                    <span className="text-sm text-gray-400">--</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
