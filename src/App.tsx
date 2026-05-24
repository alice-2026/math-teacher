import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import HomePage from './routes/HomePage';
import GradeSelector from './routes/GradeSelector';
import KnowledgeMap from './routes/KnowledgeMap';
import ConceptView from './routes/ConceptView';
import ProblemView from './routes/ProblemView';
import ProgressDashboard from './routes/ProgressDashboard';
import AchievementsPage from './routes/AchievementsPage';
import SettingsPage from './routes/SettingsPage';
import Layout from './components/Layout';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/grades" element={<GradeSelector />} />
          <Route path="/grade/:grade" element={<KnowledgeMap />} />
          <Route path="/concept/:conceptId" element={<ConceptView />} />
          <Route path="/problem/:problemId" element={<ProblemView />} />
          <Route path="/progress" element={<ProgressDashboard />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
