export interface PageElement {
  id?: string;
  tag: string;
  text: string;
  ariaLabel?: string;
  role?: string;
  classes?: string[];
  bbox?: { top: number; left: number; width: number; height: number };
}

export interface GuidanceStep {
  description: string;
  targetText: string;
  targetRole?: string;
}

export interface PlanStepsResponse {
  steps: GuidanceStep[];
  canAchieve: boolean;
  message?: string;
}

export interface SessionLog {
  id?: string;
  created_at?: string;
  url: string;
  title?: string;
  goal: string;
  steps_json?: GuidanceStep[];
  completed_steps: number;
  total_steps: number;
  result: 'completed' | 'partial' | 'failed' | 'cancelled' | 'in_progress' | 'chat';
  duration_seconds?: number;
  tags?: string[];
}

export interface DailyReport {
  id?: string;
  created_at?: string;
  report_date: string;
  summary: string;
  suggested_automations: string[];
  suggested_tools: string[];
  session_count: number;
  raw_report?: any;
  metrics?: {
    totalSessions: number;
    completionRate: string;
    topSites: string[];
  };
}
