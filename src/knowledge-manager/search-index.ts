import fs from 'fs-extra';
import path from 'path';
import { 
  FlutterPattern, 
  FlutterLearning, 
  SearchQuery, 
  SearchResult,
  PatternCategory,
  LearningCategory 
} from './knowledge-types.js';

export interface SearchIndex {
  patterns: Array<{
    id: string;
    name: string;
    description: string;
    category: PatternCategory;
    tags: string[];
    content: string;
    projectSource?: string;
  }>;
  learnings: Array<{
    id: string;
    title: string;
    content: string;
    category: LearningCategory;
    tags: string[];
    projectContext?: string;
  }>;
  lastUpdated: string;
}

export class SearchEngine {
  private knowledgeBasePath: string;
  private indexPath: string;
  private searchIndex: SearchIndex | null = null;

  constructor(basePath?: string) {
    this.knowledgeBasePath = basePath || path.join(process.cwd(), 'knowledge-base');
    this.indexPath = path.join(this.knowledgeBasePath, 'metadata', 'search-index.json');
  }

  async search(query: SearchQuery): Promise<SearchResult[]> {
    await this.ensureIndexLoaded();
    
    const results: SearchResult[] = [];
    const queryLower = query.query.toLowerCase();
    
    // Search patterns
    for (const pattern of this.searchIndex!.patterns) {
      const score = this.calculateRelevanceScore(
        queryLower,
        pattern.name,
        pattern.description,
        pattern.content,
        pattern.tags,
        query
      );
      
      if (score > 0 && this.matchesFilters(pattern, query)) {
        results.push({
          type: 'pattern',
          id: pattern.id,
          title: pattern.name,
          description: pattern.description,
          relevanceScore: score,
          category: pattern.category,
          tags: pattern.tags,
          content: pattern.content
        });
      }
    }

    // Search learnings
    for (const learning of this.searchIndex!.learnings) {
      const score = this.calculateRelevanceScore(
        queryLower,
        learning.title,
        learning.content,
        learning.content,
        learning.tags,
        query
      );
      
      if (score > 0 && this.matchesFilters(learning, query)) {
        results.push({
          type: 'learning',
          id: learning.id,
          title: learning.title,
          description: this.extractDescription(learning.content),
          relevanceScore: score,
          category: learning.category,
          tags: learning.tags,
          content: learning.content
        });
      }
    }

    // Sort by relevance score
    return results.sort((a, b) => b.relevanceScore - a.relevanceScore);
  }

  async rebuildIndex(patterns: FlutterPattern[], learnings: FlutterLearning[]): Promise<void> {
    const index: SearchIndex = {
      patterns: patterns.map(p => ({
        id: p.id,
        name: p.name,
        description: p.description,
        category: p.category,
        tags: p.tags,
        content: p.code,
        projectSource: p.projectSource
      })),
      learnings: learnings.map(l => ({
        id: l.id,
        title: l.title,
        content: l.content,
        category: l.category,
        tags: l.tags,
        projectContext: l.projectContext
      })),
      lastUpdated: new Date().toISOString()
    };

    await fs.ensureDir(path.dirname(this.indexPath));
    await fs.writeJSON(this.indexPath, index, { spaces: 2 });
    this.searchIndex = index;
  }

  async findSimilarPatterns(patternId: string, limit: number = 5): Promise<SearchResult[]> {
    await this.ensureIndexLoaded();
    
    const targetPattern = this.searchIndex!.patterns.find(p => p.id === patternId);
    if (!targetPattern) return [];

    const similarities: Array<{pattern: any, score: number}> = [];
    
    for (const pattern of this.searchIndex!.patterns) {
      if (pattern.id === patternId) continue;
      
      const score = this.calculateSimilarityScore(targetPattern, pattern);
      if (score > 0.1) { // Minimum similarity threshold
        similarities.push({ pattern, score });
      }
    }

    return similarities
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(s => ({
        type: 'pattern' as const,
        id: s.pattern.id,
        title: s.pattern.name,
        description: s.pattern.description,
        relevanceScore: s.score,
        category: s.pattern.category,
        tags: s.pattern.tags,
        content: s.pattern.content
      }));
  }

  async suggestTags(input: string): Promise<string[]> {
    await this.ensureIndexLoaded();
    
    const allTags = new Set<string>();
    
    // Collect all tags from patterns and learnings
    this.searchIndex!.patterns.forEach(p => p.tags.forEach(tag => allTags.add(tag)));
    this.searchIndex!.learnings.forEach(l => l.tags.forEach(tag => allTags.add(tag)));
    
    const inputLower = input.toLowerCase();
    
    return Array.from(allTags)
      .filter(tag => tag.toLowerCase().includes(inputLower))
      .sort((a, b) => {
        // Prioritize exact matches and prefix matches
        const aStartsWith = a.toLowerCase().startsWith(inputLower);
        const bStartsWith = b.toLowerCase().startsWith(inputLower);
        
        if (aStartsWith && !bStartsWith) return -1;
        if (!aStartsWith && bStartsWith) return 1;
        
        return a.length - b.length; // Shorter tags first
      })
      .slice(0, 10);
  }

  private async ensureIndexLoaded(): Promise<void> {
    if (!this.searchIndex) {
      try {
        this.searchIndex = await fs.readJSON(this.indexPath);
      } catch (error) {
        // Index doesn't exist, create empty one
        this.searchIndex = {
          patterns: [],
          learnings: [],
          lastUpdated: new Date().toISOString()
        };
      }
    }
  }

  private calculateRelevanceScore(
    query: string,
    title: string,
    description: string,
    content: string,
    tags: string[],
    searchQuery: SearchQuery
  ): number {
    let score = 0;
    
    // Exact title match gets highest score
    if (title.toLowerCase().includes(query)) {
      score += title.toLowerCase() === query ? 100 : 50;
    }
    
    // Description match
    if (description.toLowerCase().includes(query)) {
      score += 30;
    }
    
    // Content match
    const contentMatches = (content.toLowerCase().match(new RegExp(query, 'g')) || []).length;
    score += contentMatches * 10;
    
    // Tag matches
    const tagMatches = tags.filter(tag => 
      tag.toLowerCase().includes(query) || 
      (searchQuery.tags && searchQuery.tags.includes(tag))
    ).length;
    score += tagMatches * 20;
    
    // Category boost if specified
    if (searchQuery.category && 
        (title.includes(searchQuery.category) || description.includes(searchQuery.category))) {
      score += 15;
    }
    
    return score;
  }

  private calculateSimilarityScore(pattern1: any, pattern2: any): number {
    let score = 0;
    
    // Category match
    if (pattern1.category === pattern2.category) {
      score += 0.3;
    }
    
    // Tag overlap
    const commonTags = pattern1.tags.filter((tag: string) => pattern2.tags.includes(tag));
    score += (commonTags.length / Math.max(pattern1.tags.length, pattern2.tags.length)) * 0.4;
    
    // Project source match
    if (pattern1.projectSource && pattern1.projectSource === pattern2.projectSource) {
      score += 0.2;
    }
    
    // Content similarity (basic keyword matching)
    const keywords1 = this.extractKeywords(pattern1.content);
    const keywords2 = this.extractKeywords(pattern2.content);
    const commonKeywords = keywords1.filter(kw => keywords2.includes(kw));
    score += (commonKeywords.length / Math.max(keywords1.length, keywords2.length)) * 0.1;
    
    return score;
  }

  private extractKeywords(content: string): string[] {
    // Simple keyword extraction - can be enhanced with more sophisticated NLP
    return content
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3)
      .filter(word => !['this', 'that', 'with', 'from', 'they', 'were', 'have', 'been'].includes(word));
  }

  private matchesFilters(item: any, query: SearchQuery): boolean {
    // Category filter
    if (query.category && item.category !== query.category) {
      return false;
    }
    
    // Tag filter
    if (query.tags && query.tags.length > 0) {
      const hasMatchingTag = query.tags.some(tag => item.tags.includes(tag));
      if (!hasMatchingTag) return false;
    }
    
    // Project source filter
    if (query.projectSource && item.projectSource !== query.projectSource) {
      return false;
    }
    
    // Date range filter (if applicable)
    // TODO: Implement date filtering
    
    return true;
  }

  private extractDescription(content: string, maxLength: number = 150): string {
    const cleaned = content.replace(/[#*`]/g, '').trim();
    if (cleaned.length <= maxLength) return cleaned;
    
    return cleaned.substring(0, maxLength) + '...';
  }
}