import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './Layout';
import PaperList from './PaperList';
import PaperDetail from './PaperDetail';
import ExamPage from './ExamPage';
import ResultPage from './ResultPage';
import ExamSessions from './ExamSessions';
import StatsPage from './StatsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<PaperList />} />
          <Route path="/paper/:id" element={<PaperDetail />} />
          <Route path="/paper/:id/exam" element={<ExamPage />} />
          <Route path="/paper/:id/stats" element={<StatsPage />} />
          <Route path="/result/:sid" element={<ResultPage />} />
          <Route path="/exams" element={<ExamSessions />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
