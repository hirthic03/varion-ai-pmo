import { useEffect } from 'react';
import { useAppStore } from './stores/app-store';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { DashboardPage } from './pages/DashboardPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectDrawer } from './pages/ProjectDrawer';
import { AssistantPage } from './pages/AssistantPage';
import { UploadPage } from './pages/UploadPage';
import { InsightsPage } from './pages/InsightsPage';
import { ExportPage } from './pages/ExportPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  const { page, selectedProject, setSelectedProject, recompute } = useAppStore();

  // Recompute derived data on mount (after localStorage hydration)
  useEffect(() => {
    recompute();
  }, [recompute]);

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto min-w-0">
        <Topbar />
        <div className="p-6 animate-fade-in" key={page}>
          {page === 'dashboard' && <DashboardPage />}
          {page === 'projects' && <ProjectsPage />}
          {page === 'assistant' && <AssistantPage />}
          {page === 'upload' && <UploadPage />}
          {page === 'insights' && <InsightsPage />}
          {page === 'export' && <ExportPage />}
          {page === 'settings' && <SettingsPage />}
        </div>
      </main>
      {selectedProject && (
        <ProjectDrawer project={selectedProject} onClose={() => setSelectedProject(null)} />
      )}
    </div>
  );
}
