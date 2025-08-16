export interface FlutterPattern {
  id: string;
  name: string;
  category: PatternCategory;
  description: string;
  code: string;
  language: 'dart' | 'yaml' | 'json';
  tags: string[];
  projectSource?: string;
  dateAdded: string;
  lastUpdated: string;
  usageCount: number;
  dependencies?: string[];
  relatedPatterns?: string[];
}

export interface FlutterLearning {
  id: string;
  title: string;
  content: string;
  category: LearningCategory;
  tags: string[];
  dateAdded: string;
  projectContext?: string;
  codeExamples?: CodeExample[];
  references?: string[];
}

export interface CodeExample {
  description: string;
  code: string;
  language: 'dart' | 'yaml' | 'json' | 'markdown';
  filePath?: string;
}

export interface ProjectInsight {
  projectName: string;
  projectPath: string;
  dateAnalyzed: string;
  architecture: string;
  stateManagement: string[];
  dependencies: string[];
  customWidgets: string[];
  patterns: string[];
  learnings: string[];
  notes: string;
}

export type PatternCategory = 
  | 'widgets'
  | 'state-management'
  | 'architecture'
  | 'integrations'
  | 'utilities'
  | 'testing'
  | 'performance'
  | 'ui-patterns';

export type LearningCategory =
  | 'debugging'
  | 'insights'
  | 'best-practices'
  | 'gotchas'
  | 'optimization'
  | 'project-notes'
  | 'library-reviews';

export interface SearchQuery {
  query: string;
  category?: PatternCategory | LearningCategory;
  tags?: string[];
  dateRange?: {
    start: string;
    end: string;
  };
  projectSource?: string;
}

export interface SearchResult {
  type: 'pattern' | 'learning' | 'insight';
  id: string;
  title: string;
  description: string;
  relevanceScore: number;
  category: string;
  tags: string[];
  content?: string;
}

export interface KnowledgeStats {
  totalPatterns: number;
  totalLearnings: number;
  totalProjects: number;
  categoryCounts: Record<string, number>;
  lastUpdated: string;
  mostUsedPatterns: Array<{id: string; name: string; count: number}>;
  recentActivity: Array<{date: string; action: string; item: string}>;
}