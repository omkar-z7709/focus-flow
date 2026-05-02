import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import Navbar from '../components/Navbar';
import Timer from '../components/Timer';
import TaskList from '../components/TaskList';
import ProductivityInsight from '../components/ProductivityInsight';
import StatsChart from '../components/StatsChart';

const FOCUS_TIME = 25 * 60;
const BREAK_TIME = 5 * 60;

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Timer state
  const [mode, setMode] = useState('focus');
  const [timeLeft, setTimeLeft] = useState(FOCUS_TIME);
  const [isRunning, setIsRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);
  const timerRef = useRef(null);

  // Tasks state
  const [tasks, setTasks] = useState([]);
  const [activeTaskId, setActiveTaskId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Stats state
  const [score, setScore] = useState({});
  const [weeklyData, setWeeklyData] = useState([]);

  // Redirect if not logged in
  useEffect(() => {
    if (!user && !localStorage.getItem('focusflow_token')) {
      navigate('/login');
    }
  }, [user, navigate]);

  // Load initial data
  useEffect(() => {
    if (user) {
      fetchTasks();
      fetchStats();
      fetchWeekly();
    }
  }, [user]);

  const fetchTasks = async () => {
    try {
      const res = await api.get('/tasks');
      setTasks(res.data);
      const active = res.data.find(t => t.active === 1);
      if (active) setActiveTaskId(active.id);
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch tasks', err);
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await api.get('/stats/score');
      setScore(res.data);
      setCompletedSessions(res.data.today_sessions || 0);
    } catch (err) {
      console.error('Failed to fetch stats', err);
    }
  };

  const fetchWeekly = async () => {
    try {
      const res = await api.get('/stats/weekly');
      setWeeklyData(res.data);
    } catch (err) {
      console.error('Failed to fetch weekly', err);
    }
  };

  // Timer logic
  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      handleTimerComplete();
    }
    return () => clearInterval(timerRef.current);
  }, [isRunning, timeLeft]);

  const handleTimerComplete = useCallback(async () => {
    setIsRunning(false);
    clearInterval(timerRef.current);

    if (mode === 'focus') {
      // Log session to backend
      try {
        await api.post('/sessions', {
          task_id: activeTaskId,
          mode: 'focus',
          duration: FOCUS_TIME
        });
      } catch (err) {
        console.error('Failed to log session', err);
      }

      setCompletedSessions((prev) => prev + 1);
      setMode('break');
      setTimeLeft(BREAK_TIME);
      setTimeout(() => setIsRunning(true), 500);

      // Refresh stats
      fetchStats();
      fetchWeekly();
    } else {
      setMode('focus');
      setTimeLeft(FOCUS_TIME);
    }
  }, [mode, activeTaskId]);

  const handleStart = () => setIsRunning(true);
  const handlePause = () => setIsRunning(false);
  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(mode === 'focus' ? FOCUS_TIME : BREAK_TIME);
  };

  // Task handlers
  const handleAddTask = async (taskData) => {
    try {
      const res = await api.post('/tasks', taskData);
      setTasks((prev) => [res.data, ...prev]);
      if (!activeTaskId) {
        setActiveTaskId(res.data.id);
        await api.post(`/tasks/${res.data.id}/activate`);
      }
    } catch (err) {
      console.error('Failed to add task', err);
    }
  };

  const handleSelectTask = async (id) => {
    try {
      await api.post(`/tasks/${id}/activate`);
      setActiveTaskId(id);
      setTasks((prev) => prev.map(t => ({ ...t, active: t.id === id ? 1 : 0 })));
    } catch (err) {
      console.error('Failed to activate task', err);
    }
  };

  const handleToggleComplete = async (id, completed) => {
    try {
      await api.put(`/tasks/${id}`, { completed });
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: completed ? 1 : 0 } : t)));
      if (completed) fetchStats();
    } catch (err) {
      console.error('Failed to update task', err);
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      if (activeTaskId === id) setActiveTaskId(null);
    } catch (err) {
      console.error('Failed to delete task', err);
    }
  };

  const activeTask = tasks.find((t) => t.id === activeTaskId);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-rose-200 border-t-rose-500 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500">Loading your focus space...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column */}
          <div>
            {activeTask && (
              <div className="card p-4 mb-6">
                <div className="text-xs text-gray-400 uppercase tracking-wider font-semibold mb-1">Current Focus</div>
                <div className="text-lg font-semibold text-gray-800 truncate">{activeTask.name}</div>
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-xs text-gray-500">Suggested: {activeTask.suggested_sessions} sessions</span>
                  {activeTask.is_hard === 1 && (
                    <span className="text-xs px-2 py-0.5 bg-red-100 text-red-600 rounded-full font-medium">Hard</span>
                  )}
                </div>
              </div>
            )}
            <div className="card">
              <Timer mode={mode} timeLeft={timeLeft} isRunning={isRunning}
                onStart={handleStart} onPause={handlePause} onReset={handleReset}
                completedSessions={completedSessions} />
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            <ProductivityInsight score={score} />
            <StatsChart weeklyData={weeklyData} />
            <TaskList tasks={tasks} activeTaskId={activeTaskId}
              onAddTask={handleAddTask} onSelectTask={handleSelectTask}
              onToggleComplete={handleToggleComplete} onDeleteTask={handleDeleteTask} />
          </div>
        </div>
      </main>

      <footer className="mt-12 py-6 text-center text-sm text-gray-400">
        FocusFlow – Built for productivity. Keep flowing.
      </footer>
    </div>
  );
}
