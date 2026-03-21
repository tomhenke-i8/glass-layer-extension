export interface ResumeAnalysis {
  thesis: string;
  marketValueRange?: {
    low: number;
    high: number;
    currency: string;
    basis: string;
  };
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
    salaryRange?: {
      low: number;
      high: number;
      currency: string;
    };
  }[];
  outreachTip: string;
}
