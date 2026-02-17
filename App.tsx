import React, { useState, useEffect } from 'react';
import { DndContext, DragEndEvent, DragOverlay, useSensor, useSensors, PointerSensor, DragStartEvent } from '@dnd-kit/core';
import { useDroppable } from '@dnd-kit/core';
import { Task, Column, BoardData, AIAnalysisResult } from './types';
import { INITIAL_DATA } from './constants';
import { TaskCard, TaskCardBase } from './components/TaskCard';
import { AIInsightsModal } from './components/AIInsightsModal';
import { TaskDetailModal } from './components/TaskDetailModal';
import { SecretaryWidget } from './components/SecretaryWidget';
import { analyzeBoard } from './services/geminiService';
import { Button } from './components/ui/Button';
import { 
  Layout, 
  Search, 
  Bell, 
  Plus, 
  Sparkles, 
  MoreHorizontal,
  Sun,
  Moon,
  KanbanSquare
} from 'lucide-react';

// Wrapper for Droppable Column
const DroppableColumn: React.FC<{ 
  column: Column; 
  tasks: Task[]; 
  onTaskClick: (t: Task) => void;
}> = ({ column, tasks, onTaskClick }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
  });

  return (
    <div 
      ref={setNodeRef}
      className={`flex-shrink-0 w-80 flex flex-col max-h-full rounded-xl transition-colors ${isOver ? 'bg-slate-50 dark:bg-slate-800/50' : ''}`}
    >
      <div className="flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${column.color.split(' ')[0].replace('bg-', 'bg-') || 'bg-slate-300'}`}></div>
          <h2 className="font-bold text-slate-700 dark:text-slate-200">{column.title}</h2>
          <span className="text-xs font-medium text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
            {tasks.length}
          </span>
        </div>
        <button className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
          <MoreHorizontal size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-1 pb-4 min-h-[150px]">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onClick={onTaskClick} />
        ))}
        <button className="w-full py-2 flex items-center justify-center gap-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50 rounded-lg border border-dashed border-slate-200 dark:border-slate-700 transition-colors text-sm font-medium">
          <Plus size={16} /> Add Task
        </button>
      </div>
    </div>
  );
};

export default function App() {
  const [data, setData] = useState<BoardData>(INITIAL_DATA);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // Theme Toggle Effect
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) {
      setActiveId(null);
      return;
    }

    if (active.id !== over.id) {
      // Find source task
      const task = data.tasks.find(t => t.id === active.id);
      if (task) {
        // Find if dropped over a column
        const isOverColumn = data.columns.find(c => c.id === over.id);
        
        if (isOverColumn && isOverColumn.id !== task.columnId) {
           // Move to that column
           setData(prev => ({
             ...prev,
             tasks: prev.tasks.map(t => 
               t.id === task.id ? { ...t, columnId: isOverColumn.id } : t
             )
           }));
        } 
      }
    }
    setActiveId(null);
  };

  const handleAIAnalysis = async () => {
    setShowAIModal(true);
    setIsAnalyzing(true);
    setAiAnalysis(null);
    try {
      const result = await analyzeBoard(data);
      setAiAnalysis(result);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const activeTask = activeId ? data.tasks.find(t => t.id === activeId) : null;

  return (
    <DndContext 
      sensors={sensors} 
      onDragStart={handleDragStart} 
      onDragEnd={handleDragEnd}
    >
      <div className="flex h-screen bg-white dark:bg-[#0F172A] transition-colors duration-300">
        
        {/* Sidebar */}
        <aside className="w-64 border-r border-slate-200 dark:border-slate-800 hidden md:flex flex-col bg-slate-50/50 dark:bg-slate-900/50">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-8">
              <div className="bg-indigo-600 p-2 rounded-lg shadow-lg shadow-indigo-500/30">
                <KanbanSquare className="text-white" size={24} />
              </div>
              <h1 className="text-xl font-display font-bold tracking-tight dark:text-white">KanbanAI</h1>
            </div>

            <nav className="space-y-1">
              {['Board', 'Timeline', 'Backlog', 'Reports'].map((item, i) => (
                <a key={item} href="#" className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${i === 0 ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                  <Layout size={18} />
                  {item}
                </a>
              ))}
            </nav>
          </div>

          <div className="mt-auto p-6 border-t border-slate-200 dark:border-slate-800">
             <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-4 text-white shadow-lg">
                <div className="flex items-center gap-2 mb-2">
                   <Sparkles size={16} />
                   <span className="font-bold text-sm">AI Insights</span>
                </div>
                <p className="text-xs text-indigo-100 mb-3">Your board health is at 78%. Optimization available.</p>
                <button 
                  onClick={handleAIAnalysis}
                  className="w-full py-1.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg text-xs font-semibold transition-colors"
                >
                  Run Analysis
                </button>
             </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          
          {/* Header */}
          <header className="h-16 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 bg-white dark:bg-[#0F172A]">
            <div className="flex items-center gap-4">
               <h2 className="text-lg font-bold text-slate-800 dark:text-white">Q3 Product Roadmap</h2>
               <div className="h-6 w-px bg-slate-200 dark:bg-slate-700"></div>
               <div className="flex -space-x-2">
                  {['A','B','C'].map((u, i) => (
                    <div key={i} className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-800 bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300">
                      {u}
                    </div>
                  ))}
                  <button className="w-8 h-8 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-400 hover:text-slate-600">
                    <Plus size={14} />
                  </button>
               </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative hidden sm:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input 
                  type="text" 
                  placeholder="Search tasks..." 
                  className="pl-9 pr-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 border-none text-sm text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 w-64"
                />
              </div>
              
              <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              
              <button className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors relative">
                <Bell size={20} />
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-900"></span>
              </button>

              <Button onClick={handleAIAnalysis} className="sm:hidden" size="sm">
                <Sparkles size={16} />
              </Button>
            </div>
          </header>

          {/* Kanban Board */}
          <div className="flex-1 overflow-x-auto overflow-y-hidden p-6">
            <div className="flex h-full gap-6">
              {data.columns.map(col => (
                <DroppableColumn 
                  key={col.id} 
                  column={col} 
                  tasks={data.tasks.filter(t => t.columnId === col.id)} 
                  onTaskClick={setSelectedTask}
                />
              ))}
            </div>
          </div>
        </main>
      </div>

      <SecretaryWidget boardData={data} />

      <DragOverlay>
        {activeTask ? (
          <div className="opacity-90 rotate-2 scale-105 cursor-grabbing">
             <TaskCardBase task={activeTask} onClick={() => {}} />
          </div>
        ) : null}
      </DragOverlay>

      <AIInsightsModal 
        isOpen={showAIModal} 
        onClose={() => setShowAIModal(false)} 
        analysis={aiAnalysis}
        isLoading={isAnalyzing}
      />

      <TaskDetailModal
        isOpen={!!selectedTask}
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
        onUpdate={(updated) => {
          setData(prev => ({
            ...prev,
            tasks: prev.tasks.map(t => t.id === updated.id ? updated : t)
          }));
        }}
      />
    </DndContext>
  );
}