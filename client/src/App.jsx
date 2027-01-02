import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileSearch,
  Github,
  Linkedin,
  Mail,
  Sparkles,
} from 'lucide-react';
import { fetchPapers, reportBrokenPaper } from './api/papersApi';
import ContributeModal from './components/ContributeModal';
import CurriculumSection from './components/CurriculumSection';
import ExamTrayDrawer from './components/ExamTrayDrawer';
import Navbar from './components/Navbar';
import PaperCard from './components/PaperCard';
import PdfPreviewModal from './components/PdfPreviewModal';
import SearchAndFilters from './components/SearchAndFilters';
import { AEC_REGULATIONS, AU_REGULATIONS } from './constants/filters';

const SAVED_STORAGE_KEY = 'au_paperhub_saved';
const THEME_STORAGE_KEY = 'au_paperhub_theme';

const EMPTY_FILTERS = {
  program: '',
  branch: '',
  semester: '',
  regulation: '',
  type: '',
};

export default function App() {
  // Theme state
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved) return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'light');
    }
  }, [darkMode]);

  // Saved Papers ("My Exam Tray")
  const [savedPapers, setSavedPapers] = useState(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedPapers));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedPapers]);

  const savedIds = useMemo(
    () => new Set(savedPapers.map((p) => p._id)),
    [savedPapers]
  );

  // Search, Filters, Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setPage(1);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Data fetching
  const [papers, setPapers] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Active top-level section ('au' | 'aec' | 'curriculum')
  const [activeSection, setActiveSection] = useState('au');

  const handleSectionChange = (section) => {
    setActiveSection(section);
    if (section === 'au' || section === 'aec') {
      setFilters((prev) => ({ ...prev, regulation: '' }));
      setPage(1);
    }
  };

  // Modals & Drawers
  const [previewPaper, setPreviewPaper] = useState(null);
  const [trayOpen, setTrayOpen] = useState(false);
  const [contributeOpen, setContributeOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  const loadPapers = useCallback(async () => {
    if (activeSection === 'curriculum') return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchPapers({
        q: debouncedQuery,
        institution: activeSection === 'aec' ? 'AEC' : 'AU',
        ...filters,
        page,
        limit: 12,
      });
      setPapers(data.papers || []);
      setPagination(
        data.pagination || { total: 0, page: 1, limit: 12, totalPages: 1 }
      );
    } catch (err) {
      setError(err.message || 'Unable to load question papers.');
    } finally {
      setLoading(false);
    }
  }, [activeSection, debouncedQuery, filters, page]);

  useEffect(() => {
    loadPapers();
  }, [loadPapers]);

  const activeFilterCount = useMemo(() => {
    let count = Object.values(filters).filter(Boolean).length;
    if (searchQuery.trim()) count += 1;
    return count;
  }, [filters, searchQuery]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedQuery('');
    setFilters(EMPTY_FILTERS);
    setPage(1);
  };

  const handleToggleSave = (paper) => {
    setSavedPapers((prev) => {
      const exists = prev.some((p) => p._id === paper._id);
      if (exists) {
        showToast(`Removed "${paper.shortName || paper.subjectCode}" from Exam Tray`);
        return prev.filter((p) => p._id !== paper._id);
      }
      showToast(`Saved "${paper.shortName || paper.subjectCode}" to My Exam Tray`, 'success');
      return [paper, ...prev];
    });
  };

  const handleRemoveSaved = (id) => {
    setSavedPapers((prev) => prev.filter((p) => p._id !== id));
  };

  const handleClearSaved = () => {
    setSavedPapers([]);
    showToast('Cleared all saved papers from Exam Tray');
  };

  const handleReportBroken = async (paper) => {
    try {
      await reportBrokenPaper(paper._id, 'Student flagged broken PDF link');
      showToast(`Flagged "${paper.subjectCode}" for review. Thank you!`, 'success');
      loadPapers();
    } catch (err) {
      showToast(err.message || 'Failed to report link', 'error');
    }
  };

  const handleContributeSuccess = (newPaper) => {
    showToast(`Added "${newPaper.title}" (${newPaper.subjectCode})!`, 'success');
    setPage(1);
    loadPapers();
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        savedCount={savedPapers.length}
        onOpenTray={() => setTrayOpen(true)}
        onOpenContribute={() => setContributeOpen(true)}
        activeSection={activeSection}
        onChangeSection={handleSectionChange}
      />

      {/* Mobile Section Switcher */}
      <div className="md:hidden border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 px-3 py-2 flex gap-1.5">
        <button
          type="button"
          onClick={() => handleSectionChange('au')}
          className={`flex-1 py-2 px-2 rounded-xl text-xs font-semibold transition-all ${
            activeSection === 'au'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
          }`}
        >
          AU Papers
        </button>
        <button
          type="button"
          onClick={() => handleSectionChange('aec')}
          className={`flex-1 py-2 px-2 rounded-xl text-xs font-semibold transition-all ${
            activeSection === 'aec'
              ? 'bg-orange-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
          }`}
        >
          AEC Papers
        </button>
        <button
          type="button"
          onClick={() => handleSectionChange('curriculum')}
          className={`flex-1 py-2 px-2 rounded-xl text-xs font-semibold transition-all ${
            activeSection === 'curriculum'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
          }`}
        >
          Curriculum
        </button>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {activeSection === 'curriculum' ? (
          <CurriculumSection onPreviewPdf={setPreviewPaper} />
        ) : (
          <>
        {/* Hero Banner */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border mb-2 ${
                activeSection === 'aec'
                  ? 'bg-orange-50 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 border-orange-200/70 dark:border-orange-800/70'
                  : 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-800/70'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {activeSection === 'aec'
                ? 'Aditya Engineering College (AEC) · AR23 & AR20'
                : 'Fast Exam Prep for Aditya University'}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {activeSection === 'aec'
                ? 'AEC Old & Model Question Papers (AR23 / AR20)'
                : 'Find Model Papers & PYQs in Seconds'}
            </h2>
          </div>
        </div>

        {/* Search + Quick Filters */}
        <SearchAndFilters
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filters={filters}
          onFilterChange={handleFilterChange}
          onResetFilters={handleResetFilters}
          activeFilterCount={activeFilterCount}
          totalResults={pagination.total}
          regulationsList={activeSection === 'aec' ? AEC_REGULATIONS : AU_REGULATIONS}
        />

        {/* Error Banner */}
        {error && (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 p-4 text-sm text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadPapers}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* Results Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-56 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse space-y-3"
              >
                <div className="flex gap-2">
                  <div className="h-5 w-14 rounded-full bg-slate-200 dark:bg-slate-800" />
                  <div className="h-5 w-24 rounded-full bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-14 w-full rounded-xl bg-slate-100 dark:bg-slate-800/60" />
                <div className="flex gap-2 pt-1">
                  <div className="h-9 flex-1 rounded-xl bg-slate-200 dark:bg-slate-800" />
                  <div className="h-9 flex-1 rounded-xl bg-slate-200 dark:bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : papers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 py-16 px-6 text-center">
            <div className="h-14 w-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mx-auto mb-3">
              <FileSearch className="h-7 w-7" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              No matching question papers found
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-4">
              Try clearing some filters or searching by a different subject code or short name.
            </p>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                Reset All Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {papers.map((paper) => (
                <PaperCard
                  key={paper._id}
                  paper={paper}
                  isSaved={savedIds.has(paper._id)}
                  onToggleSave={handleToggleSave}
                  onPreview={setPreviewPaper}
                  onReport={handleReportBroken}
                />
              ))}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-4">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </button>
                <span className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-slate-950/60 py-6 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="text-center sm:text-left space-y-1">
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              AU PaperHub · Built for Aditya University (Surampalem) Students
            </p>
            <p>
              Developed by{' '}
              <span className="font-bold text-slate-900 dark:text-white">
                Bhanu Teja Gudi
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <a
              href="mailto:Bhanuteja856@gmail.com"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Bhanuteja856@gmail.com</span>
            </a>
            <a
              href="https://github.com/Bhanuteja856"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              <Github className="h-3.5 w-3.5" />
              <span>GitHub</span>
            </a>
            <a
              href="https://www.linkedin.com/in/bhanu-teja-gudi-2ab904334/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              <Linkedin className="h-3.5 w-3.5" />
              <span>LinkedIn</span>
            </a>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <PdfPreviewModal
        paper={previewPaper}
        onClose={() => setPreviewPaper(null)}
        onReport={handleReportBroken}
      />

      <ExamTrayDrawer
        isOpen={trayOpen}
        onClose={() => setTrayOpen(false)}
        savedPapers={savedPapers}
        onRemove={handleRemoveSaved}
        onClearAll={handleClearSaved}
        onPreview={setPreviewPaper}
      />

      <ContributeModal
        isOpen={contributeOpen}
        onClose={() => setContributeOpen(false)}
        onSuccess={handleContributeSuccess}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 z-50 sm:max-w-sm px-4 py-3 rounded-xl shadow-lg border text-xs sm:text-sm font-semibold text-center sm:text-left bg-slate-900 text-white border-slate-700 dark:bg-white dark:text-slate-900 dark:border-slate-200">
          {toast.message}
        </div>
      )}
    </div>
  );
}
