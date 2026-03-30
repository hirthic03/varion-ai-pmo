import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Project, AppSettings, Insight, AnalyticsSummary, ImportLog } from '../lib/types';
import { DEFAULT_SETTINGS } from '../lib/types';
import { generateInsights } from '../lib/insights-engine';
import { computeAnalytics } from '../lib/analytics';
import { downloadPdf } from '../services/export-pdf';
import { downloadExcel } from '../services/export-excel';

type Page = 'dashboard' | 'projects' | 'assistant' | 'upload' | 'insights' | 'export' | 'settings';

interface AppState {
  page: Page;
  setPage: (page: Page) => void;

  projects: Project[];
  settings: AppSettings;
  importLogs: ImportLog[];

  insights: Insight[];
  analytics: AnalyticsSummary;

  loading: boolean;
  sidebarCollapsed: boolean;
  selectedProject: Project | null;
  toggleSidebar: () => void;
  setSelectedProject: (p: Project | null) => void;

  // Data operations
  addProjects: (newProjects: Omit<Project, 'id' | 'createdAt'>[], fileName: string, batchId: string) => void;
  clearProjects: () => void;
  saveSettings: (settings: AppSettings) => void;
  recompute: () => void;

  // Export
  exportPdf: (title: string, filteredProjects?: Project[]) => void;
  exportExcel: (fileName?: string, filteredProjects?: Project[]) => void;
}

const EMPTY_ANALYTICS: AnalyticsSummary = {
  totalProjects: 0, activeProjects: 0, completedProjects: 0, pendingProjects: 0,
  delayedCount: 0, riskyCount: 0, unbilledCount: 0,
  totalRevenue: 0, totalGP: 0, totalCost: 0, avgProgress: 0, overallGPPercent: 0,
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      page: 'dashboard',
      setPage: (page) => set({ page }),

      projects: [],
      settings: DEFAULT_SETTINGS,
      importLogs: [],

      insights: [],
      analytics: EMPTY_ANALYTICS,

      loading: false,
      sidebarCollapsed: false,
      selectedProject: null,
      toggleSidebar: () => set(s => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSelectedProject: (p) => set({ selectedProject: p }),

      // Add imported projects — assign IDs, persist, recompute everything
      addProjects: (newProjects, fileName, batchId) => {
        const { projects, importLogs, settings } = get();
        const maxId = projects.length > 0 ? Math.max(...projects.map(p => p.id)) : 0;
        const now = new Date().toISOString();

        const withIds: Project[] = newProjects.map((p, i) => ({
          ...p,
          id: maxId + i + 1,
          createdAt: now,
        }));

        const allProjects = [...projects, ...withIds];
        const newLog: ImportLog = {
          id: importLogs.length + 1,
          fileName,
          rowsImported: withIds.length,
          rowsSkipped: 0,
          batchId,
          createdAt: now,
        };

        const insights = generateInsights(allProjects, settings);
        const analytics = computeAnalytics(allProjects);

        set({
          projects: allProjects,
          importLogs: [newLog, ...importLogs],
          insights,
          analytics,
        });
      },

      // Clear all projects and reset
      clearProjects: () => {
        const { settings } = get();
        set({
          projects: [],
          importLogs: [],
          insights: [],
          analytics: EMPTY_ANALYTICS,
        });
      },

      // Save settings and recompute insights
      saveSettings: (newSettings) => {
        const { projects } = get();
        const insights = generateInsights(projects, newSettings);
        set({ settings: newSettings, insights });
      },

      // Recompute derived data (called after hydration)
      recompute: () => {
        const { projects, settings } = get();
        const insights = generateInsights(projects, settings);
        const analytics = computeAnalytics(projects);
        set({ insights, analytics });
      },

      // Export actions
      exportPdf: (title, filteredProjects) => {
        const data = filteredProjects || get().projects;
        downloadPdf(data, title);
      },
      exportExcel: (fileName, filteredProjects) => {
        const data = filteredProjects || get().projects;
        downloadExcel(data, fileName);
      },
    }),
    {
      name: 'varion-pmo-store',
      // Only persist core data, not derived state or UI state
      partialize: (state) => ({
        projects: state.projects,
        settings: state.settings,
        importLogs: state.importLogs,
      }),
      // After hydration from localStorage, recompute derived analytics
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.recompute();
        }
      },
    }
  )
);
