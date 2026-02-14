// ============================================================
// AdminDashboard - Complete admin panel
// Manage questions, exam settings, view student attempts
// ============================================================

import { useState, useEffect } from 'react';
import {
  getAllQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  getExamConfig,
  updateExamConfig,
  getAllAttempts,
  getAllStudents,
  resetExam,
} from '@/services/database';
import type { Question, ExamConfig, ExamAttempt } from '@/types';
import {
  Plus,
  Edit3,
  Trash2,
  Save,
  X,
  Eye,
  EyeOff,
  Play,
  Pause,
  RotateCcw,
  Users,
  HelpCircle,
  Trophy,
  AlertTriangle,
  Clock,
  Wifi,
  BarChart3,
  BookOpen,
  Settings,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

type Tab = 'questions' | 'exam' | 'attempts' | 'students';

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('questions');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [examConfig, setExamConfig] = useState<ExamConfig | null>(null);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  useEffect(() => {
    setQuestions(getAllQuestions());
    setExamConfig(getExamConfig());
    setAttempts(getAllAttempts());
  }, [refreshKey]);

  const refresh = () => setRefreshKey((k) => k + 1);

  const tabs: { key: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    { key: 'questions', label: 'Questions', icon: <HelpCircle className="w-4 h-4" />, count: questions.length },
    { key: 'exam', label: 'Exam Settings', icon: <Settings className="w-4 h-4" /> },
    { key: 'attempts', label: 'Attempts', icon: <BarChart3 className="w-4 h-4" />, count: attempts.length },
    { key: 'students', label: 'Students', icon: <Users className="w-4 h-4" /> },
  ];

  return (
    <div>
      <div>
        {/* Dashboard header */}
        <div className="mb-6 animate-fade-in">
          <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300">Admin Dashboard</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Manage your examination platform</p>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8 animate-slide-in">
          <StatCard
            label="Total Questions"
            value={questions.length}
            icon={<BookOpen className="w-6 h-6" />}
            gradient="from-indigo-500 to-blue-500"
            delay="0s"
          />
          <StatCard
            label="Total Attempts"
            value={attempts.length}
            icon={<BarChart3 className="w-6 h-6" />}
            gradient="from-emerald-500 to-teal-500"
            delay="0.1s"
          />
          <StatCard
            label="Disqualified"
            value={attempts.filter((a) => a.status === 'disqualified').length}
            icon={<AlertTriangle className="w-6 h-6" />}
            gradient="from-red-500 to-pink-500"
            delay="0.2s"
          />
          <StatCard
            label="Round 1 Pass Rate"
            value={
              attempts.length > 0
                ? `${Math.round((attempts.filter((a) => a.round1Score > 6).length / attempts.length) * 100)}%`
                : '0%'
            }
            icon={<Trophy className="w-6 h-6" />}
            gradient="from-amber-500 to-orange-500"
            delay="0.3s"
          />
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 p-1.5 mb-8" style={{ animationDelay: '0.1s' }}>
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-300 ${activeTab === tab.key
                ? 'bg-gray-900 text-white shadow-lg scale-105'
                : 'bg-white/40 backdrop-blur-2xl text-gray-500 hover:bg-white/60 hover:text-gray-900 border border-white/40 shadow-sm'
                }`}
            >
              {tab.icon}
              <span className="hidden sm:inline">{tab.label}</span>
              {tab.count !== undefined && (
                <span className="text-xs bg-gray-200 dark:bg-gray-600 px-1.5 py-0.5 rounded-full">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === 'questions' && <QuestionsTab questions={questions} onRefresh={refresh} onZoom={setZoomedImage} />}
        {activeTab === 'exam' && examConfig && <ExamSettingsTab config={examConfig} onRefresh={refresh} />}
        {activeTab === 'attempts' && <AttemptsTab attempts={attempts} />}
        {activeTab === 'students' && <StudentsTab />}

        {/* Image zoom modal */}
        {zoomedImage && (
          <div
            className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[100] flex flex-col p-4 animate-fade-in"
            onClick={() => setZoomedImage(null)}
          >
            <div className="flex justify-end p-2">
              <button
                onClick={() => setZoomedImage(null)}
                className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 flex items-center justify-center overflow-hidden">
              <img
                src={zoomedImage}
                alt="Full size preview"
                className="max-w-full max-h-full object-contain animate-zoom-in"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
            <div className="text-center p-4">
              <p className="text-white/60 text-sm">Click anywhere to close</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// Stat Card Component
// ============================================================
// ============================================================
// Stat Card Component
// ============================================================
function StatCard({
  label,
  value,
  icon,
  gradient,
  delay,
}: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  gradient: string;
  delay: string;
}) {
  return (
    <div
      className="relative group bg-white/40 backdrop-blur-2xl dark:bg-gray-800/70 p-6 rounded-2xl border border-white/50 dark:border-gray-700 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 overflow-hidden"
      style={{ animationDelay: delay }}
    >
      <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${gradient} opacity-5 group-hover:opacity-10 rounded-bl-full transition-opacity duration-300`}></div>

      <div className="relative z-10">
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white shadow-lg mb-4 group-hover:scale-110 transition-transform duration-300`}>
          {icon}
        </div>
        <p className="text-3xl font-bold text-gray-900 dark:text-white mb-1">{value}</p>
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
      </div>
    </div>
  );
}

// ============================================================
// Questions Tab
// ============================================================
function QuestionsTab({ questions, onRefresh, onZoom }: { questions: Question[]; onRefresh: () => void; onZoom: (url: string) => void }) {
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [activeRoundTab, setActiveRoundTab] = useState<1 | 2>(1);
  const [formData, setFormData] = useState({
    text: '',
    options: ['', '', '', ''],
    correctOptionIndex: 0,
    round: 1 as 1 | 2,
    imageUrl: '',
  });

  const filteredQuestions = questions.filter(q => (q.round || 1) === activeRoundTab);

  const startEdit = (q: Question) => {
    setIsEditing(q.id);
    setFormData({
      text: q.text,
      options: [...q.options],
      correctOptionIndex: q.correctOptionIndex,
      round: q.round || 1,
      imageUrl: q.imageUrl || '',
    });
    setIsCreating(false);
  };

  const startCreate = () => {
    setIsCreating(true);
    setIsEditing(null);
    setFormData({
      text: '',
      options: ['', '', '', ''],
      correctOptionIndex: 0,
      round: activeRoundTab, // Pre-select the current active round
      imageUrl: '',
    });
  };

  const handleSave = () => {
    if (!formData.text.trim() || formData.options.some((o) => !o.trim())) return;

    if (isCreating) {
      createQuestion(formData.text, formData.options, formData.correctOptionIndex, formData.round, formData.imageUrl);
    } else if (isEditing) {
      updateQuestion(isEditing, formData.text, formData.options, formData.correctOptionIndex, formData.round, formData.imageUrl);
    }

    setIsEditing(null);
    setIsCreating(false);
    onRefresh();
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this question?')) {
      deleteQuestion(id);
      onRefresh();
    }
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData({ ...formData, options: newOptions });
  };

  return (
    <div>
      {/* Round Selection Tabs */}
      <div className="flex gap-2 mb-6 p-1 bg-gray-100/50 dark:bg-gray-800/50 rounded-xl w-fit">
        {[1, 2].map((r) => (
          <button
            key={r}
            onClick={() => setActiveRoundTab(r as 1 | 2)}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeRoundTab === r
              ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
              : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
          >
            Round {r}
            <span className="ml-2 text-[10px] opacity-60 font-medium">
              ({questions.filter(q => (q.round || 1) === r).length})
            </span>
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {activeRoundTab === 1 ? 'Round 1: General MCQ' : 'Round 2: Circuit Finding'}
          </h3>
          <p className="text-xs text-gray-500">Manage questions for {activeRoundTab === 1 ? 'the first round' : 'the advanced circuit round'}</p>
        </div>
        <button
          onClick={startCreate}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-medium text-sm transition-all shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5"
        >
          <Plus className="w-4 h-4" />
          Add Q to Round {activeRoundTab}
        </button>
      </div>

      {/* Create/Edit form */}
      {(isCreating || isEditing) && (
        <div className="bg-white/50 backdrop-blur-2xl border border-white/50 shadow-xl rounded-2xl dark:bg-gray-800/80 dark:border-gray-700 p-6 mb-6 animate-fade-in relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-indigo-500 to-purple-500"></div>
          <h4 className="font-semibold text-gray-900 dark:text-white mb-4">
            {isCreating ? `New Round ${formData.round} Question` : 'Edit Question'}
          </h4>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Question Text
              </label>
              <textarea
                value={formData.text}
                onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                rows={2}
                placeholder="Enter the question..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {formData.options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, correctOptionIndex: i })}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 transition-all ${formData.correctOptionIndex === i
                      ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/25'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }`}
                  >
                    {String.fromCharCode(65 + i)}
                  </button>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => updateOption(i, e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-gray-200/50 dark:border-gray-700/50 bg-gray-50/50 dark:bg-gray-800/50 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none backdrop-blur-sm transition-all focus:bg-white/80 dark:focus:bg-gray-900/80"
                    placeholder={`Option ${String.fromCharCode(65 + i)}`}
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Image URL (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.imageUrl || ''}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  className="flex-1 px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                  placeholder="https://example.com/circuit.png"
                />
                {formData.imageUrl && (
                  <div className="w-10 h-10 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden shrink-0">
                    <img src={formData.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Assign to Round
              </label>
              <div className="flex gap-3">
                {[1, 2].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setFormData({ ...formData, round: r as 1 | 2 })}
                    className={`flex-1 py-2 rounded-xl border-2 transition-all font-bold text-sm ${formData.round === r
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300'
                      : 'border-gray-100 dark:border-gray-800 text-gray-400 hover:border-indigo-200'
                      }`}
                  >
                    Round {r}
                    <p className="text-[10px] font-normal opacity-70">
                      {r === 1 ? 'General MCQ' : 'Circuit MCQ'}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              Click the letter button to mark the correct answer. Currently correct: <strong>Option {String.fromCharCode(65 + formData.correctOptionIndex)}</strong>
            </p>

            <div className="flex gap-2">
              <button
                onClick={handleSave}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-medium text-sm transition-colors"
              >
                <Save className="w-4 h-4" />
                Save
              </button>
              <button
                onClick={() => { setIsEditing(null); setIsCreating(false); }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium text-sm transition-colors"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Questions list */}
      <div className="space-y-3">
        {filteredQuestions.map((q, index) => (
          <div
            key={q.id}
            className="group bg-white/40 backdrop-blur-2xl border border-white/50 shadow-sm rounded-2xl dark:bg-gray-800/60 dark:border-gray-700 p-5 hover:shadow-lg transition-all duration-300 hover:scale-[1.01] hover:bg-white/60 dark:hover:bg-gray-800/80"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded-lg">
                    Q{index + 1}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${q.round === 1
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                    }`}>
                    Round {q.round || 1}
                  </span>
                  <span className="text-xs text-gray-400">{q.marks} marks</span>
                </div>
                <p className="text-sm font-medium text-gray-900 dark:text-white mb-2">{q.text}</p>

                {q.imageUrl && (
                  <div
                    className="mb-3 w-48 h-28 rounded-xl overflow-hidden border border-gray-100 dark:border-gray-700 cursor-zoom-in relative group/img"
                    onClick={() => onZoom(q.imageUrl!)}
                  >
                    <img src={q.imageUrl} alt="Question" className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-110" />
                    <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover/img:opacity-100">
                      <Eye className="w-5 h-5 text-white" />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  {q.options.map((opt, i) => (
                    <div
                      key={i}
                      className={`text-xs px-2.5 py-1.5 rounded-lg ${i === q.correctOptionIndex
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-medium'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-100 dark:border-gray-700'
                        }`}
                    >
                      <span className="font-bold mr-1">{String.fromCharCode(65 + i)}.</span> {opt}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <button
                  onClick={() => startEdit(q)}
                  className="p-2 rounded-lg text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(q.id)}
                  className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}

        {filteredQuestions.length === 0 && (
          <div className="text-center py-12 text-gray-400 dark:text-gray-600">
            <HelpCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="font-medium">No questions in Round {activeRoundTab}</p>
            <p className="text-sm mt-1">Click "Add Q to Round {activeRoundTab}" to create content for this stage.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// Exam Settings Tab
// ============================================================
function ExamSettingsTab({ config, onRefresh }: { config: ExamConfig; onRefresh: () => void }) {
  const [title, setTitle] = useState(config.title);
  const [description, setDescription] = useState(config.description);


  const handleReset = () => {
    if (confirm('Are you sure? This will delete ALL student attempts and scores. This cannot be undone.')) {
      resetExam();
      onRefresh();
    }
  };

  const saveDetails = () => {
    updateExamConfig({ title, description });
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Exam details */}
      <div className="bg-white/40 backdrop-blur-2xl border border-white/50 shadow-lg rounded-2xl dark:bg-gray-800/70 dark:border-gray-700 p-6 animate-fade-in">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Exam Details</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200/50 dark:border-gray-700/50 bg-gray-50/50 dark:bg-gray-800/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none backdrop-blur-sm transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200/50 dark:border-gray-700/50 bg-gray-50/50 dark:bg-gray-800/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none backdrop-blur-sm transition-all"
              rows={3}
            />
          </div>
          <button onClick={saveDetails} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-medium text-sm transition-colors">
            <Save className="w-4 h-4" /> Save Details
          </button>
        </div>
      </div>

      {/* Exam specs */}
      <div className="bg-white/40 backdrop-blur-2xl border border-white/50 shadow-lg rounded-2xl dark:bg-gray-800/70 dark:border-gray-700 p-6 animate-fade-in" style={{ animationDelay: '0.1s' }}>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Exam Specifications</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 text-center">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{config.totalQuestions}</p>
            <p className="text-xs text-gray-500">Questions</p>
          </div>
          <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 text-center">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{config.totalMarks}</p>
            <p className="text-xs text-gray-500">Total Marks</p>
          </div>
          <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 text-center">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{config.durationMinutes}</p>
            <p className="text-xs text-gray-500">Minutes</p>
          </div>
          <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 text-center">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">2</p>
            <p className="text-xs text-gray-500">Marks/Question</p>
          </div>
        </div>
      </div>

      {/* Rounds Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in" style={{ animationDelay: '0.2s' }}>
        {/* Round 1 Settings */}
        <div className="bg-white/40 backdrop-blur-2xl border border-white/50 shadow-lg rounded-2xl dark:bg-gray-800/70 dark:border-gray-700 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-600 dark:text-indigo-300">
              <span className="font-bold text-lg">1</span>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Round 1 Permissions</h3>
              <p className="text-xs text-gray-500">General MCQ Assessment</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-800">
              <div className="flex items-center gap-3">
                {config.isRound1Visible ? <Eye className="w-5 h-5 text-emerald-500" /> : <EyeOff className="w-5 h-5 text-gray-400" />}
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">Visibility</p>
                  <p className="text-[10px] text-gray-500">Visible to students</p>
                </div>
              </div>
              <button
                onClick={() => {
                  updateExamConfig({ isRound1Visible: !config.isRound1Visible });
                  onRefresh();
                }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${config.isRound1Visible
                  ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300'
                  }`}
              >
                {config.isRound1Visible ? 'Visible' : 'Hidden'}
              </button>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-800">
              <div className="flex items-center gap-3">
                {config.isRound1Published ? <Play className="w-5 h-5 text-emerald-500" /> : <Pause className="w-5 h-5 text-gray-400" />}
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">Publish Status</p>
                  <p className="text-[10px] text-gray-500">Students can take Round 1</p>
                </div>
              </div>
              <button
                onClick={() => {
                  updateExamConfig({ isRound1Published: !config.isRound1Published });
                  onRefresh();
                }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${config.isRound1Published
                  ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300'
                  }`}
              >
                {config.isRound1Published ? 'Published' : 'Unpublished'}
              </button>
            </div>
          </div>
        </div>

        {/* Round 2 Settings */}
        <div className="bg-white/40 backdrop-blur-2xl border border-white/50 shadow-lg rounded-2xl dark:bg-gray-800/70 dark:border-gray-700 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-600 dark:text-amber-300">
              <span className="font-bold text-lg">2</span>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Round 2 Permissions</h3>
              <p className="text-xs text-gray-500">Advanced Circuit Assessment</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-800">
              <div className="flex items-center gap-3">
                {config.isRound2Visible ? <Eye className="w-5 h-5 text-emerald-500" /> : <EyeOff className="w-5 h-5 text-gray-400" />}
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">Visibility</p>
                  <p className="text-[10px] text-gray-500">Visible to qualifiers</p>
                </div>
              </div>
              <button
                onClick={() => {
                  updateExamConfig({ isRound2Visible: !config.isRound2Visible });
                  onRefresh();
                }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${config.isRound2Visible
                  ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300'
                  }`}
              >
                {config.isRound2Visible ? 'Visible' : 'Hidden'}
              </button>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-800">
              <div className="flex items-center gap-3">
                {config.isRound2Published ? <Play className="w-5 h-5 text-emerald-500" /> : <Pause className="w-5 h-5 text-gray-400" />}
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">Publish Status</p>
                  <p className="text-[10px] text-gray-500">Students can take Round 2</p>
                </div>
              </div>
              <button
                onClick={() => {
                  updateExamConfig({ isRound2Published: !config.isRound2Published });
                  onRefresh();
                }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${config.isRound2Published
                  ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300'
                  }`}
              >
                {config.isRound2Published ? 'Published' : 'Unpublished'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Global Controls */}
      <div className="bg-white/40 backdrop-blur-2xl border border-white/50 shadow-lg rounded-2xl dark:bg-gray-800/70 dark:border-gray-700 p-6 animate-fade-in" style={{ animationDelay: '0.3s' }}>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Danger Zone</h3>
        <div className="flex items-center justify-between p-4 rounded-xl bg-red-50/50 dark:bg-red-950/30 border border-red-200/50 dark:border-red-800/50 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <RotateCcw className="w-5 h-5 text-red-500" />
            <div>
              <p className="font-medium text-red-700 dark:text-red-300 text-sm">Reset Exam</p>
              <p className="text-xs text-red-500/80">Delete all attempts and allow students to retake</p>
            </div>
          </div>
          <button
            onClick={handleReset}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-red-500 hover:bg-red-600 text-white transition-colors"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Attempts Tab
// ============================================================
function AttemptsTab({ attempts }: { attempts: ExamAttempt[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Student Attempts ({attempts.length})
      </h3>

      {attempts.length === 0 ? (
        <div className="text-center py-12 text-gray-400 dark:text-gray-600">
          <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="font-medium">No attempts yet</p>
          <p className="text-sm mt-1">Student attempts will appear here</p>
        </div>
      ) : (
        <div className="space-y-4">
          {attempts.map((attempt) => {
            const isExpanded = expandedId === attempt.id;
            const isRound1Passed = attempt.round1Score > 6;

            return (
              <div
                key={attempt.id}
                className="bg-white/40 backdrop-blur-2xl border border-white/50 shadow-sm rounded-2xl dark:bg-gray-800/60 dark:border-gray-700 overflow-hidden hover:shadow-md transition-all duration-300 group"
              >
                <button
                  onClick={() => setExpandedId(isExpanded ? null : attempt.id)}
                  className="w-full p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                      {attempt.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 dark:text-white">{attempt.username}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <div className="flex items-center gap-1.5 font-bold text-[10px] text-gray-400">
                          <span>ROUND 1:</span>
                          <span className={`px-2 py-0.5 rounded-lg ${attempt.status === 'in_progress'
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50'
                            : isRound1Passed
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50'
                              : 'bg-red-100 text-red-700 dark:bg-red-900/50'
                            }`}>
                            {attempt.status === 'in_progress' ? 'IN PROGRESS' : isRound1Passed ? `PASSED (${attempt.round1Score})` : `FAILED (${attempt.round1Score})`}
                          </span>
                        </div>

                        {isRound1Passed && (
                          <div className="flex items-center gap-1.5 font-bold text-[10px] text-gray-400">
                            <span>ROUND 2:</span>
                            <span className={`px-2 py-0.5 rounded-lg ${attempt.round2Status === 'completed' || attempt.round2Status === 'timed_out'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50'
                              : attempt.round2Status === 'in_progress'
                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50'
                                : attempt.round2Status === 'disqualified'
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900/50'
                                  : 'bg-gray-100 text-gray-400 dark:bg-gray-700'
                              }`}>
                              {attempt.round2Status.replace('_', ' ').toUpperCase()} {attempt.round2Status === 'completed' ? `(${attempt.round2Score})` : ''}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="hidden md:block text-right">
                      <p className="text-[10px] text-gray-400 flex items-center justify-end gap-1">
                        <Clock className="w-3 h-3" /> {new Date(attempt.startedAt).toLocaleTimeString()}
                      </p>
                      <p className="text-[10px] text-gray-400 flex items-center justify-end gap-1">
                        <Wifi className="w-3 h-3" /> {attempt.ipAddress}
                      </p>
                    </div>
                    {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 border-t border-gray-100 dark:border-gray-800 pt-4 animate-slide-down">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                      <div className="p-3 rounded-xl bg-gray-50/50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800">
                        <h5 className="text-[10px] font-bold text-gray-400 uppercase mb-1">R1 Status</h5>
                        <p className={`text-sm font-bold ${isRound1Passed ? 'text-emerald-500' : (attempt.status === 'in_progress' ? 'text-blue-500' : 'text-red-500')}`}>
                          {attempt.status.toUpperCase()}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-gray-50/50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800">
                        <h5 className="text-[10px] font-bold text-gray-400 uppercase mb-1">R1 Score</h5>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{attempt.round1Score} / {attempt.totalMarks}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-gray-50/50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800">
                        <h5 className="text-[10px] font-bold text-gray-400 uppercase mb-1">R2 Status</h5>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{attempt.round2Status.replace('_', ' ').toUpperCase()}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-gray-50/50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800">
                        <h5 className="text-[10px] font-bold text-gray-400 uppercase mb-1">R2 Score</h5>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{attempt.round2Score} / {attempt.totalMarks}</p>
                      </div>
                    </div>

                    {(attempt.status === 'disqualified' || attempt.round2Status === 'disqualified') && attempt.disqualification && (
                      <div className="mb-4 p-4 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/50">
                        <div className="flex items-center gap-2 text-red-700 dark:text-red-300 font-bold text-sm mb-2">
                          <AlertTriangle className="w-4 h-4" />
                          Policy Violation Details
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-medium">
                          <p className="text-red-600/80"><strong>Reason:</strong> {attempt.disqualification.reason.replace(/_/g, ' ')}</p>
                          <p className="text-red-600/80"><strong>Time:</strong> {new Date(attempt.disqualification.timestamp).toLocaleString()}</p>
                          <p className="sm:col-span-2 text-red-600/80"><strong>Details:</strong> {attempt.disqualification.description}</p>
                        </div>
                      </div>
                    )}

                    <div className="p-4 rounded-xl bg-emerald-50/30 dark:bg-emerald-950/10 border border-emerald-100/50 dark:border-emerald-900/30 text-center">
                      <p className="text-[10px] text-emerald-600/70 dark:text-emerald-400/70 mb-1 uppercase font-bold tracking-wider">Final Combined Score</p>
                      <p className="text-3xl font-black text-emerald-700 dark:text-emerald-300">
                        Total: {attempt.round1Score + attempt.round2Score} / {attempt.totalMarks * 2}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================
// Students Tab
// ============================================================
function StudentsTab() {
  const students = getAllStudents();

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Registered Students ({students.length})
      </h3>

      {students.length === 0 ? (
        <div className="text-center py-12 text-gray-400 dark:text-gray-600">
          <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="font-medium">No students registered</p>
        </div>
      ) : (
        <div className="bg-white/40 backdrop-blur-2xl border border-white/50 shadow-lg rounded-2xl dark:bg-gray-800/70 dark:border-gray-700 overflow-hidden animate-fade-in">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50/50 dark:bg-gray-800/50 border-b border-gray-200/50 dark:border-gray-700/50 backdrop-blur-sm">
                  <th className="text-left text-xs font-semibold text-gray-500 dark:text-gray-400 px-4 py-3">Student</th>
                  <th className="text-left text-xs font-semibold text-gray-500 dark:text-gray-400 px-4 py-3">Email</th>
                  <th className="text-left text-xs font-semibold text-gray-500 dark:text-gray-400 px-4 py-3">IP Address</th>
                  <th className="text-left text-xs font-semibold text-gray-500 dark:text-gray-400 px-4 py-3">Registered</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr
                    key={student.id}
                    className="border-b border-gray-100/50 dark:border-gray-800/50 last:border-0 hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white text-xs font-bold">
                          {student.username.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-medium text-gray-900 dark:text-white">{student.username}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{student.email}</td>
                    <td className="px-4 py-3 text-sm font-mono text-gray-500 dark:text-gray-400">{student.ipAddress}</td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {new Date(student.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
