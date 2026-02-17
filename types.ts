export enum Priority {
  Low = 'Low',
  Medium = 'Medium',
  High = 'High',
  Critical = 'Critical'
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  tags: string[];
  assignee?: string;
  columnId: string;
  subtasks?: { id: string; title: string; completed: boolean }[];
}

export interface Column {
  id: string;
  title: string;
  color: string;
}

export interface BoardData {
  columns: Column[];
  tasks: Task[];
}

export interface AIAnalysisResult {
  summary: string;
  bottlenecks: string[];
  suggestions: string[];
  productivityScore: number;
}
