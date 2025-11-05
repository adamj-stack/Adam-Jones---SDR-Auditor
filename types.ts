
export type CallOutcome = 'Appointment Generated' | 'Good Follow-up' | 'Rejection';

export interface AnalysisScores {
  opening: number;
  tonality: number;
  flow: number;
}

export interface AnalysisResult {
  callOutcome: CallOutcome;
  overallQualityScore: number;
  openingStatement: {
    analysis: string;
    suggestion: string;
  };
  tonalityAndModulation: {
    analysis: string;
    suggestion: string;
  };
  callFlowAndProbing: {
    analysis: string;
    suggestions: string[];
  };
  actionablePointers: string[];
  scores: AnalysisScores;
  improvementAnalysis?: {
    whatImproved: string;
    stillNeedsWork: string;
  };
  followUpStrategy: {
    openingLine: string;
    talkingPoints: string[];
  };
  followUpEmail: string;
}

export interface CallHistoryItem {
  id: string;
  sdrName: string;
  analyzedAt: Date;
  analysis: AnalysisResult;
  audioFileName: string;
}
