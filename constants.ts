import { BoardData, Priority } from './types';

export const INITIAL_DATA: BoardData = {
  columns: [
    { id: 'todo', title: 'To Do', color: 'bg-slate-100 dark:bg-slate-800' },
    { id: 'in-progress', title: 'In Progress', color: 'bg-blue-50 dark:bg-blue-900/20' },
    { id: 'review', title: 'Review', color: 'bg-purple-50 dark:bg-purple-900/20' },
    { id: 'done', title: 'Done', color: 'bg-green-50 dark:bg-green-900/20' }
  ],
  tasks: [
    {
      id: 't1',
      title: 'Design System Audit',
      description: 'Review current color palette and typography for consistency.',
      priority: Priority.High,
      tags: ['Design', 'Audit'],
      columnId: 'todo',
      assignee: 'Alice'
    },
    {
      id: 't2',
      title: 'Integrate Gemini API',
      description: 'Connect to Google Gemini for AI insights generation.',
      priority: Priority.Critical,
      tags: ['Dev', 'AI'],
      columnId: 'in-progress',
      assignee: 'Bob',
      subtasks: [
        { id: 'st1', title: 'Get API Key', completed: true },
        { id: 'st2', title: 'Implement Service', completed: false }
      ]
    },
    {
      id: 't3',
      title: 'Q3 Marketing Plan',
      description: 'Draft initial outline for Q3 campaigns.',
      priority: Priority.Medium,
      tags: ['Marketing'],
      columnId: 'todo',
      assignee: 'Charlie'
    },
    {
      id: 't4',
      title: 'Fix Navigation Bug',
      description: 'Mobile menu not closing on selection.',
      priority: Priority.Low,
      tags: ['Bug', 'Mobile'],
      columnId: 'done',
      assignee: 'Dave'
    },
    {
      id: 't5',
      title: 'User Interviews',
      description: 'Conduct 5 user interviews for the new feature.',
      priority: Priority.High,
      tags: ['Research'],
      columnId: 'in-progress',
      assignee: 'Alice'
    }
  ]
};
