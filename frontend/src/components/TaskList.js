import React, { useState } from 'react';
import { Plus, Check, Trash2, Brain, Zap, Star } from 'lucide-react';

function suggestSessions(taskName, isHard) {
  const length = taskName.length;
  let base = 1;
  if (length > 40) base = 4;
  else if (length > 25) base = 3;
  else if (length > 12) base = 2;
  if (isHard) base += 1;
  return Math.min(base, 6);
}

export default function TaskList({ tasks, activeTaskId, onAddTask, onSelectTask, onToggleComplete, onDeleteTask }) {
  const [newTask, setNewTask] = useState('');
  const [isHard, setIsHard] = useState(false);

  const handleAdd = () => {
    if (newTask.trim()) {
      const suggested = suggestSessions(newTask.trim(), isHard);
      onAddTask({ name: newTask.trim(), is_hard: isHard, suggested_sessions: suggested });
      setNewTask('');
      setIsHard(false);
    }
  };

  const handleKeyPress = (e) => { if (e.key === 'Enter') handleAdd(); };

  return (
    <div className="card p-6">
      <div className="flex items-center gap-2 mb-6">
        <Brain className="text-indigo-500" size={22} />
        <h2 className="text-lg font-bold text-gray-800">Tasks</h2>
        <span className="ml-auto text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
          {tasks.filter(t => !t.completed).length} active
        </span>
      </div>

      <div className="flex flex-col gap-3 mb-6">
        <div className="flex gap-2">
          <input type="text" value={newTask} onChange={(e) => setNewTask(e.target.value)}
            onKeyPress={handleKeyPress} placeholder="What do you need to focus on?" className="input-field flex-1" />
          <button onClick={handleAdd} className="px-4 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl transition-all active:scale-95">
            <Plus size={20} />
          </button>
        </div>
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input type="checkbox" checked={isHard} onChange={(e) => setIsHard(e.target.checked)}
            className="w-4 h-4 text-indigo-500 rounded border-gray-300 focus:ring-indigo-500" />
          <span className="text-sm text-gray-600 flex items-center gap-1">
            <Star size={14} className="text-amber-500" /> Mark as difficult task (+1 session)
          </span>
        </label>
        {newTask.trim() && (
          <div className="text-xs text-indigo-600 bg-indigo-50 px-3 py-2 rounded-lg">
            💡 Suggested: <strong>{suggestSessions(newTask, isHard)} sessions</strong> for this task
          </div>
        )}
      </div>

      <div className="space-y-2 max-h-80 overflow-y-auto task-scroll">
        {tasks.length === 0 && (
          <div className="text-center py-8 text-gray-400 text-sm">
            <Brain size={32} className="mx-auto mb-2 opacity-30" />
            No tasks yet. Add one to get started!
          </div>
        )}
        {tasks.map((task) => (
          <div key={task.id} onClick={() => onSelectTask(task.id)}
            className={`group flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${
              task.id === activeTaskId ? 'bg-indigo-50 border-2 border-indigo-300 shadow-sm' : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
            } ${task.completed ? 'opacity-50' : ''}`}>
            <button onClick={(e) => { e.stopPropagation(); onToggleComplete(task.id, !task.completed); }}
              className={`flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                task.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-gray-300 hover:border-emerald-400 hover:bg-emerald-50'
              }`}>
              {task.completed && <Check size={14} />}
            </button>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium truncate ${task.completed ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                {task.name}
              </p>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                {task.is_hard === 1 && (
                  <span className="text-xs px-2 py-0.5 bg-red-100 text-red-600 rounded-full font-medium flex items-center gap-1">
                    <Star size={10} /> Hard
                  </span>
                )}
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <Zap size={12} /> {task.suggested_sessions} sessions
                </span>
                {task.id === activeTaskId && (
                  <span className="text-xs px-2 py-0.5 bg-indigo-100 text-indigo-600 rounded-full font-medium">Active</span>
                )}
              </div>
            </div>
            <button onClick={(e) => { e.stopPropagation(); onDeleteTask(task.id); }}
              className="opacity-0 group-hover:opacity-100 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
