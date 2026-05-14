import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';
import { Paper } from './types';

export default function PaperList() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [filter, setFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    name: '',
    exam_type: '省考',
    description: '',
    duration: 120,
  });

  useEffect(() => { loadPapers(); }, [filter]);

  const loadPapers = async () => {
    try {
      const res = await api.getPapers(filter);
      setPapers(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      await api.createPaper(form);
      setShowCreate(false);
      setForm({ name: '', exam_type: '省考', description: '', duration: 120 });
      loadPapers();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除该试卷？此操作不可恢复。')) return;
    await api.deletePaper(id);
    loadPapers();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">试卷管理</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
        >
          + 创建试卷
        </button>
      </div>

      <div className="flex gap-2 mb-4">
        {['', '省考', '事业编'].map(t => (
          <button key={t} onClick={() => setFilter(t)}
            className={`px-3 py-1.5 rounded-md text-sm ${filter === t ? 'bg-blue-100 text-blue-700 font-medium' : 'bg-white text-gray-600 border'}`}>
            {t || '全部'}
          </button>
        ))}
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h2 className="text-lg font-bold mb-4">创建新试卷</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">试卷名称</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="如：2025年省考行测模拟卷" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">考试类型</label>
                <select className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.exam_type} onChange={e => setForm({ ...form, exam_type: e.target.value })}>
                  <option value="省考">省考</option>
                  <option value="事业编">事业编</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">考试时长(分钟)</label>
                <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={form.duration} onChange={e => setForm({ ...form, duration: +e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
                <textarea className="w-full border rounded-lg px-3 py-2 text-sm" rows={2}
                  value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 border rounded-lg text-sm">取消</button>
              <button onClick={handleCreate} disabled={!form.name}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">创建</button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400">加载中...</div>
      ) : papers.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-2">📋</p>
          <p>暂无试卷，点击上方按钮创建</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {papers.map(p => (
            <div key={p.id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.exam_type === '省考' ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'}`}>
                    {p.exam_type}
                  </span>
                  <h3 className="font-bold text-gray-800 mt-2">{p.name}</h3>
                  <div className="flex gap-4 mt-2 text-xs text-gray-500">
                    <span>📝 {p.question_count}题</span>
                    <span>📊 {p.total_score}分</span>
                    <span>⏱ {p.duration}分钟</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Link to={`/paper/${p.id}`} className="flex-1 text-center py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm hover:bg-blue-100">编辑题目</Link>
                <Link to={`/paper/${p.id}/exam`} className="flex-1 text-center py-1.5 bg-green-50 text-green-700 rounded-lg text-sm hover:bg-green-100">开始考试</Link>
                <button onClick={() => handleDelete(p.id)} className="px-3 py-1.5 text-red-500 hover:bg-red-50 rounded-lg text-sm">删除</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
