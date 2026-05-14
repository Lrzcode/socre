import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from './api';
import { PaperStats } from './types';

export default function StatsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [stats, setStats] = useState<PaperStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      (async () => {
        try {
          const res = await api.getPaperStats(id);
          setStats(res.data);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
      })();
    }
  }, [id]);

  if (loading) return <div className="text-center py-12 text-gray-400">加载中...</div>;
  if (!stats) return <div className="text-center py-12 text-gray-400">无统计数据</div>;

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/')} className="text-gray-500 hover:text-gray-700">← 返回</button>
        <h1 className="text-2xl font-bold text-gray-800">{stats.paper_name} - 统计</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="card text-center">
          <div className="text-3xl font-bold text-blue-600">{stats.total_exams}</div>
          <p className="text-sm text-gray-500 mt-1">总考试次数</p>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-bold text-green-600">{stats.avg_score.toFixed(1)}</div>
          <p className="text-sm text-gray-500 mt-1">平均分</p>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-bold text-purple-600">{stats.pass_rate.toFixed(1)}%</div>
          <p className="text-sm text-gray-500 mt-1">及格率</p>
        </div>
        <div className="card text-center">
          <div className="text-lg font-bold">
            <span className="text-green-600">{stats.highest_score}</span>
            <span className="text-gray-400 mx-1">/</span>
            <span className="text-red-500">{stats.lowest_score}</span>
          </div>
          <p className="text-sm text-gray-500 mt-1">最高/最低分</p>
        </div>
      </div>
    </div>
  );
}
