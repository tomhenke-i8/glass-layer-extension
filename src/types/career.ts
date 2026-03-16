export interface ResumeAnalysis {
  thesis: string;
  strengths: {
    title: string;
    description: string;
    relevantTo: string[];
  }[];
  artifacts: {
    raw: string;
    translated: string;
    category: string;
    signalLevel: "high" | "medium" | "low";
  }[];
  gaps: {
    skill: string;
    importance: "high" | "medium";
    suggestion: string;
  }[];
  targetCompanies: {
    name: string;
    why: string;
    roles: string[];
    matchScore: number;
    keySignal: string;
  }[];
  outreachTip: string;
}
