const API = '/api';

async function request(url: string, options?: RequestInit) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '请求失败');
  return data;
}

export const api = {
  // 试卷
  createPaper: (body: any) => request(`${API}/papers`, { method: 'POST', body: JSON.stringify(body) }),
  getPapers: (examType?: string) => request(`${API}/papers${examType ? `?exam_type=${examType}` : ''}`),
  getPaper: (id: string) => request(`${API}/papers/${id}`),
  updatePaper: (id: string, body: any) => request(`${API}/papers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deletePaper: (id: string) => request(`${API}/papers/${id}`, { method: 'DELETE' }),
  getPaperStats: (id: string) => request(`${API}/papers/${id}/stats`),

  // 题目
  createQuestion: (paperId: string, body: any) =>
    request(`${API}/papers/${paperId}/questions`, { method: 'POST', body: JSON.stringify(body) }),
  getQuestions: (paperId: string) => request(`${API}/papers/${paperId}/questions`),
  updateQuestion: (paperId: string, qId: string, body: any) =>
    request(`${API}/papers/${paperId}/questions/${qId}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteQuestion: (paperId: string, qId: string) =>
    request(`${API}/papers/${paperId}/questions/${qId}`, { method: 'DELETE' }),

  // 考试
  createExam: (body: any) => request(`${API}/exams`, { method: 'POST', body: JSON.stringify(body) }),
  getExams: (paperId?: string) => request(`${API}/exams${paperId ? `?paper_id=${paperId}` : ''}`),
  getExam: (id: string) => request(`${API}/exams/${id}`),

  // 批改
  grade: (body: any) => request(`${API}/grade`, { method: 'POST', body: JSON.stringify(body) }),
};
