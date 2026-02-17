import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Task, Priority } from '../types';
import { GripVertical, CheckSquare, Sparkles } from 'lucide-react';

interface TaskCardProps {
  task: Task;
  onClick: (task: Task) => void;
}

interface TaskCardBaseProps extends TaskCardProps {
  style?: React.CSSProperties;
  attributes?: any;
  listeners?: any;
  setNodeRef?: (node: HTMLElement | null) => void;
  isDragging?: boolean;
}

export const TaskCardBase: React.FC<TaskCardBaseProps> = ({ 
  task, 
  onClick, 
  style, 
  attributes, 
  listeners, 
  setNodeRef, 
  isDragging 
}) => {
  const priorityColors = {
    [Priority.Low]: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
    [Priority.Medium]: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    [Priority.High]: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
    [Priority.Critical]: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`
        group relative p-4 mb-3 rounded-xl border border-slate-200 dark:border-slate-700 
        bg-white dark:bg-slate-800 shadow-sm hover:shadow-md dark:shadow-none 
        transition-all duration-200 cursor-grab active:cursor-grabbing touch-none
        ${isDragging ? 'opacity-0' : ''}
      `}
      onClick={(e) => {
        // Prevent click if it was a drag
        onClick(task);
      }}
    >
      <div 
        className="absolute top-3 right-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <GripVertical size={16} />
      </div>

      <div className="flex items-start justify-between mb-2">
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${priorityColors[task.priority]}`}>
          {task.priority}
        </span>
        {task.subtasks && task.subtasks.length > 0 && (
           <span className="text-xs text-slate-400 flex items-center gap-1">
             <CheckSquare size={12} />
             {task.subtasks.filter(t => t.completed).length}/{task.subtasks.length}
           </span>
        )}
      </div>

      <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-1 pr-6 leading-tight">
        {task.title}
      </h3>
      
      <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">
        {task.description}
      </p>

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/50">
        <div className="flex items-center gap-2">
          {task.assignee && (
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-[10px] text-white font-bold border-2 border-white dark:border-slate-800">
              {task.assignee.charAt(0)}
            </div>
          )}
          <div className="flex gap-1">
             {task.tags.slice(0, 2).map(tag => (
               <span key={tag} className="text-[10px] text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-400 px-1.5 py-0.5 rounded">
                 #{tag}
               </span>
             ))}
          </div>
        </div>
        
        <div className="flex items-center gap-2 text-slate-400">
           {task.id === 't2' && <Sparkles size={14} className="text-amber-400" />}
        </div>
      </div>
    </div>
  );
};

export const TaskCard: React.FC<TaskCardProps> = ({ task, onClick }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { task }
  });

  // When dragging with an overlay, we don't apply transform to the original item
  // so it stays in place as a placeholder (which we hide via opacity-0).
  const style = transform && !isDragging ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  return (
    <TaskCardBase
      task={task}
      onClick={onClick}
      style={style}
      attributes={attributes}
      listeners={listeners}
      setNodeRef={setNodeRef}
      isDragging={isDragging}
    />
  );
};