import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from './api';
import { Paper, Question, Keyword, QuestionType, questionTypeLabels } from './types';

export default function PaperDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [paper, setPaper] = useState<Paper | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [editingQ, setEditingQ] = useState<Partial<Question> | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (id) loadPaper(); }, [id]);

  const loadPaper = async () => {
    try {
      const res = await api.getPaper(id!);
      setPaper(res.data);
      const qRes = await api.getQuestions(id!);
      setQuestions(qRes.data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const initNewQuestion = () => {
    setEditingQ({ type: 'single_choice', content: '', options: ['', '', '', ''], answer: '', keywords: [], score: 5, analysis: '' });
    setShowForm(true);
  };

  const editQuestion = (q: Question) => {
    setEditingQ({ ...q, options: q.options?.length ? [...q.options] : ['', '', '', ''], keywords: q.keywords ? [...q.keywords] : [] });
    setShowForm(true);
  };

  const saveQuestion = async () => {
    if (!editingQ || !id) return;
    const body: any = {
      type: editingQ.type, content: editingQ.content, answer: editingQ.answer,
      keywords: editingQ.keywords || [], score: editingQ.score, analysis: editingQ.analysis,
    };
    if (editingQ.type === 'single_choice' || editingQ.type === 'multi_choice') {
      body.options = editingQ.options?.filter((o: string) => o.trim());
    }
    try {
      if ((editingQ as Question).id) {
        await api.updateQuestion(id, (editingQ as Question).id, body);
      } else {
        await api.createQuestion(id, body);
      }
      setShowForm(false); setEditingQ(null); loadPaper();
    } catch (e: any) { alert(e.message); }
  };

  const deleteQuestion = async (qId: string) => {
    if (!confirm('确定删除该题目？')) return;
    await api.deleteQuestion(id!, qId);
    loadPaper();
  };

  const updateEditingQ = (field: string, value: any) => {
    setEditingQ(prev => (prev ? { ...prev, [field]: value } : null));
  };

  const addKeyword = () => {
    updateEditingQ('keywords', [...(editingQ?.keywords || []), { word: '', weight: 1 }]);
  };

  const updateKeyword = (idx: number, field: keyof Keyword, value: any) => {
    const kws = [...(editingQ?.keywords || [])];
    kws[idx] = { ...kws[idx], [field]: value };
    updateEditingQ('keywords', kws);
  };

  const removeKeyword = (idx: number) => {
    updateEditingQ('keywords', (editingQ?.keywords || []).filter((_: any, i: number) => i !== idx));
  };

  if (loading) return <div className="text-center py-12 text-gray-400">加载中...</div>;
  if (!paper) return <div className="text-center py-12 text-gray-400">试卷不存在</div>;

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/')} className="text-gray-500 hover:text-gray-700">← 返回</button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-800">{paper.name}</h1>
          <p className="text-sm text-gray-500">
            {paper.exam_type} · {questions.length}题 · {paper.total_score}分 · {paper.duration}分钟
          </p>
        </div>
        <button onClick={initNewQuestion} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
          + 添加题目
        </button>
      </div>

      {questions.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-2">📝</p>
          <p>还没有题目，点击"添加题目"开始</p>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q, idx) => (
            <div key={q.id} className="card hover:shadow-sm transition-shadow">
              <div className="flex items-start gap-3">
                <span className={`shrink-0 px-2 py-0.5 text-xs rounded ${q.type === 'short_answer' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                  {questionTypeLabels[q.type]}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-800">
                    <span className="text-gray-400 mr-2">{idx + 1}.</span>{q.content}
                  </p>
                  {q.type !== 'short_answer' && q.options?.length > 0 && (
                    <div className="mt-1 text-sm text-gray-500">
                      {q.options.filter(Boolean).map((o, i) => (
                        <span key={i} className={`mr-3 ${q.answer === String.fromCharCode(65 + i) ? 'text-green-600 font-medium' : ''}`}>
                          {String.fromCharCode(65 + i)}. {o}
                        </span>
                      ))}
                    </div>
                  )}
                  {q.type === 'short_answer' && q.keywords?.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {q.keywords.map((kw, i) => (
                        <span key={i} className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-xs">
                          {kw.word} (权重:{kw.weight})
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-1 text-xs text-gray-400">
                    答案: {q.type === 'short_answer' ? '关键词评分' : q.answer} · {q.score}分
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => editQuestion(q)} className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded">编辑</button>
                  <button onClick={() => deleteQuestion(q.id)} className="px-2 py-1 text-xs text-red-500 hover:bg-red-50 rounded">删除</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && editingQ && (
        <div className="fixed inset-0 bg-black/40 flex items-start justify-center z-50 pt-10 overflow-y-auto">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl shadow-xl mb-10">
            <h2 className="text-lg font-bold mb-4">{(editingQ as Question).id ? '编辑题目' : '添加题目'}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">题型</label>
                <select className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={editingQ.type} onChange={e => updateEditingQ('type', e.target.value as QuestionType)}>
                  {Object.entries(questionTypeLabels).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">题目内容</label>
                <textarea className="w-full border rounded-lg px-3 py-2 text-sm" rows={3}
                  value={editingQ.content} onChange={e => updateEditingQ('content', e.target.value)} />
              </div>

              {(editingQ.type === 'single_choice' || editingQ.type === 'multi_choice') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">选项</label>
                  {editingQ.options?.map((opt: string, i: number) => (
                    <div key={i} className="flex items-center gap-2 mb-1">
                      <span className="text-sm text-gray-500 w-6">{String.fromCharCode(65 + i)}.</span>
                      <input className="flex-1 border rounded px-2 py-1 text-sm" value={opt}
                        onChange={e => {
                          const opts = [...(editingQ.options || [])];
                          opts[i] = e.target.value;
                          updateEditingQ('options', opts);
                        }}
                        placeholder={`选项 ${String.fromCharCode(65 + i)}`} />
                      {editingQ.options!.length > 4 && (
                        <button onClick={() => updateEditingQ('options', editingQ.options!.filter((_, j) => j !== i))} className="text-red-400 text-sm">×</button>
                      )}
                    </div>
                  ))}
                  <button onClick={() => updateEditingQ('options', [...(editingQ.options || []), ''])} className="text-blue-600 text-sm mt-1">+ 添加选项</button>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {editingQ.type === 'short_answer' ? '参考答案（可选）' : editingQ.type === 'multi_choice' ? '正确答案（如：ABC）' : '正确答案'}
                </label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm" value={editingQ.answer}
                  onChange={e => updateEditingQ('answer', e.target.value)}
                  placeholder={editingQ.type === 'short_answer' ? '简答题可不填答案，依靠关键词评分' : ''} />
              </div>

              {editingQ.type === 'short_answer' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-sm font-medium text-gray-700">评分关键词</label>
                    <button onClick={addKeyword} className="text-blue-600 text-sm">+ 添加关键词</button>
                  </div>
                  {(editingQ.keywords || []).length === 0 && (
                    <p className="text-xs text-gray-400 mb-2">添加关键词后，系统将根据关键词匹配自动评分</p>
                  )}
                  {editingQ.keywords?.map((kw: Keyword, i: number) => (
                    <div key={i} className="flex items-center gap-2 mb-1">
                      <input className="flex-1 border rounded px-2 py-1 text-sm" value={kw.word}
                        onChange={e => updateKeyword(i, 'word', e.target.value)} placeholder="关键词" />
                      <input type="number" className="w-20 border rounded px-2 py-1 text-sm" value={kw.weight}
                        onChange={e => updateKeyword(i, 'weight', +e.target.value)} min={0.1} step={0.1} placeholder="权重" />
                      <button onClick={() => removeKeyword(i)} className="text-red-400 text-lg leading-none">×</button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">分值</label>
                  <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm"
                    value={editingQ.score} onChange={e => updateEditingQ('score', +e.target.value)} min={1} step={0.5} />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">解析（可选）</label>
                  <input className="w-full border rounded-lg px-3 py-2 text-sm" value={editingQ.analysis}
                    onChange={e => updateEditingQ('analysis', e.target.value)} placeholder="题目解析" />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button onClick={() => { setShowForm(false); setEditingQ(null); }} className="px-4 py-2 border rounded-lg text-sm">取消</button>
              <button onClick={saveQuestion} disabled={!editingQ.content}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">保存</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
