import React, { useState } from 'react';
import { Task, Priority } from '../types';
import { X, Calendar, User, Tag, CheckSquare, Sparkles, Wand2 } from 'lucide-react';
import { suggestSubtasks } from '../services/geminiService';
import { Button } from './ui/Button';

interface TaskDetailModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (updatedTask: Task) => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({ task, isOpen, onClose, onUpdate }) => {
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isOpen || !task) return null;

  const handleGenerateSubtasks = async () => {
    setIsGenerating(true);
    const suggestions = await suggestSubtasks(task.title);
    const newSubtasks = suggestions.map((title, idx) => ({
      id: `gen-${Date.now()}-${idx}`,
      title,
      completed: false
    }));
    
    onUpdate({
      ...task,
      subtasks: [...(task.subtasks || []), ...newSubtasks]
    });
    setIsGenerating(false);
  };

  const toggleSubtask = (subtaskId: string) => {
    const updatedSubtasks = task.subtasks?.map(st => 
      st.id === subtaskId ? { ...st, completed: !st.completed } : st
    );
    onUpdate({ ...task, subtasks: updatedSubtasks });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end sm:justify-center p-0 sm:p-4 bg-black/20 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-900 w-full sm:max-w-xl h-full sm:h-auto sm:max-h-[85vh] sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-slide-in">
        
        {/* Banner */}
        <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-600 relative shrink-0">
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 text-white rounded-full transition-colors backdrop-blur-md"
          >
            <X size={20} />
          </button>
        </div>

        {/* Header Content */}
        <div className="px-8 -mt-8 mb-6 relative">
          <div className="flex items-end justify-between">
            <div className="bg-white dark:bg-slate-800 p-1 rounded-xl shadow-lg inline-block">
               <div className="w-16 h-16 bg-slate-100 dark:bg-slate-700 rounded-lg flex items-center justify-center text-2xl">
                 📝
               </div>
            </div>
            <div className={`px-3 py-1 rounded-full text-sm font-bold uppercase tracking-wide
              ${task.priority === Priority.Critical ? 'bg-red-100 text-red-600 dark:bg-red-900/50 dark:text-red-300' :
                task.priority === Priority.High ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/50 dark:text-orange-300' :
                'bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300'}
            `}>
              {task.priority}
            </div>
          </div>
          <h2 className="text-2xl font-display font-bold text-slate-900 dark:text-white mt-4">{task.title}</h2>
        </div>

        {/* Scrollable Body */}
        <div className="px-8 pb-8 overflow-y-auto flex-1 space-y-8">
          
          <div className="grid grid-cols-2 gap-4">
             <div className="space-y-1">
               <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Assignee</label>
               <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium">
                 <div className="w-6 h-6 rounded-full bg-indigo-500 flex items-center justify-center text-white text-xs">
                   {task.assignee ? task.assignee.charAt(0) : '?'}
                 </div>
                 {task.assignee || 'Unassigned'}
               </div>
             </div>
             <div className="space-y-1">
               <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Due Date</label>
               <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium">
                 <Calendar size={16} className="text-slate-400" />
                 Today
               </div>
             </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Description</label>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
              {task.description}
            </p>
          </div>

          <div className="space-y-3">
             <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <CheckSquare size={14} /> Subtasks
                </label>
                <button 
                  onClick={handleGenerateSubtasks}
                  disabled={isGenerating}
                  className="text-xs flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-medium disabled:opacity-50"
                >
                  {isGenerating ? <span className="animate-spin">✨</span> : <Wand2 size={12} />}
                  AI Generate
                </button>
             </div>
             
             <div className="space-y-2">
               {task.subtasks && task.subtasks.length > 0 ? (
                 task.subtasks.map(st => (
                   <div 
                    key={st.id} 
                    className="flex items-center gap-3 p-3 rounded-lg border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
                    onClick={() => toggleSubtask(st.id)}
                   >
                     <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors
                       ${st.completed 
                         ? 'bg-indigo-500 border-indigo-500 text-white' 
                         : 'border-slate-300 dark:border-slate-600 group-hover:border-indigo-400'
                       }
                     `}>
                       {st.completed && <CheckSquare size={12} />}
                     </div>
                     <span className={`text-sm ${st.completed ? 'text-slate-400 line-through' : 'text-slate-700 dark:text-slate-200'}`}>
                       {st.title}
                     </span>
                   </div>
                 ))
               ) : (
                 <div className="text-sm text-slate-400 italic p-4 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                   No subtasks yet. Click "AI Generate" to get suggestions.
                 </div>
               )}
             </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
           <div className="flex gap-2">
             {task.tags.map(tag => (
               <span key={tag} className="px-2 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs font-medium text-slate-500">
                 #{tag}
               </span>
             ))}
           </div>
           <Button variant="primary" onClick={onClose}>Done</Button>
        </div>

      </div>
    </div>
  );
};