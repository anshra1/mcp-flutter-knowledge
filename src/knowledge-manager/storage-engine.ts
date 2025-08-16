import fs from 'fs-extra';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { 
  FlutterPattern, 
  FlutterLearning, 
  ProjectInsight, 
  KnowledgeStats,
  PatternCategory,
  LearningCategory 
} from './knowledge-types.js';

export class StorageEngine {
  private knowledgeBasePath: string;

  constructor(basePath?: string) {
    this.knowledgeBasePath = basePath || path.join(process.cwd(), 'knowledge-base');
    this.ensureDirectoryStructure();
  }

  private async ensureDirectoryStructure(): Promise<void> {
    const dirs = [
      'patterns/widgets',
      'patterns/state-management', 
      'patterns/architecture',
      'patterns/integrations',
      'patterns/utilities',
      'patterns/testing',
      'patterns/performance',
      'patterns/ui-patterns',
      'learnings/debugging',
      'learnings/insights',
      'learnings/best-practices',
      'learnings/gotchas',
      'learnings/optimization',
      'learnings/project-notes',
      'learnings/library-reviews',
      'snippets/utilities',
      'snippets/widgets',
      'snippets/helpers',
      'metadata',
      'projects'
    ];

    for (const dir of dirs) {
      await fs.ensureDir(path.join(this.knowledgeBasePath, dir));
    }
  }

  // Pattern Management
  async savePattern(pattern: Omit<FlutterPattern, 'id' | 'dateAdded' | 'lastUpdated' | 'usageCount'>): Promise<string> {
    const id = uuidv4();
    const fullPattern: FlutterPattern = {
      ...pattern,
      id,
      dateAdded: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      usageCount: 0
    };

    const filePath = path.join(
      this.knowledgeBasePath,
      'patterns',
      pattern.category,
      `${this.sanitizeFilename(pattern.name)}-${id}.json`
    );

    await fs.writeJSON(filePath, fullPattern, { spaces: 2 });
    await this.updateStats();
    return id;
  }

  async getPattern(id: string): Promise<FlutterPattern | null> {
    const patterns = await this.getAllPatterns();
    return patterns.find(p => p.id === id) || null;
  }

  async getAllPatterns(): Promise<FlutterPattern[]> {
    const patterns: FlutterPattern[] = [];
    const patternsDir = path.join(this.knowledgeBasePath, 'patterns');
    
    const categories = await fs.readdir(patternsDir);
    
    for (const category of categories) {
      const categoryPath = path.join(patternsDir, category);
      const files = await fs.readdir(categoryPath);
      
      for (const file of files) {
        if (file.endsWith('.json')) {
          const filePath = path.join(categoryPath, file);
          const pattern = await fs.readJSON(filePath);
          patterns.push(pattern);
        }
      }
    }
    
    return patterns;
  }

  async updatePattern(id: string, updates: Partial<FlutterPattern>): Promise<boolean> {
    const pattern = await this.getPattern(id);
    if (!pattern) return false;

    const updatedPattern = {
      ...pattern,
      ...updates,
      lastUpdated: new Date().toISOString()
    };

    const oldPath = await this.findPatternPath(id);
    if (oldPath) {
      await fs.writeJSON(oldPath, updatedPattern, { spaces: 2 });
      await this.updateStats();
      return true;
    }
    return false;
  }

  async deletePattern(id: string): Promise<boolean> {
    const filePath = await this.findPatternPath(id);
    if (filePath) {
      await fs.remove(filePath);
      await this.updateStats();
      return true;
    }
    return false;
  }

  // Learning Management
  async saveLearning(learning: Omit<FlutterLearning, 'id' | 'dateAdded'>): Promise<string> {
    const id = uuidv4();
    const fullLearning: FlutterLearning = {
      ...learning,
      id,
      dateAdded: new Date().toISOString()
    };

    const filePath = path.join(
      this.knowledgeBasePath,
      'learnings',
      learning.category,
      `${this.sanitizeFilename(learning.title)}-${id}.json`
    );

    await fs.writeJSON(filePath, fullLearning, { spaces: 2 });
    await this.updateStats();
    return id;
  }

  async getAllLearnings(): Promise<FlutterLearning[]> {
    const learnings: FlutterLearning[] = [];
    const learningsDir = path.join(this.knowledgeBasePath, 'learnings');
    
    const categories = await fs.readdir(learningsDir);
    
    for (const category of categories) {
      const categoryPath = path.join(learningsDir, category);
      const files = await fs.readdir(categoryPath);
      
      for (const file of files) {
        if (file.endsWith('.json')) {
          const filePath = path.join(categoryPath, file);
          const learning = await fs.readJSON(filePath);
          learnings.push(learning);
        }
      }
    }
    
    return learnings;
  }

  // Project Insights Management
  async saveProjectInsight(insight: ProjectInsight): Promise<void> {
    const filePath = path.join(
      this.knowledgeBasePath,
      'projects',
      `${this.sanitizeFilename(insight.projectName)}-${Date.now()}.json`
    );

    await fs.writeJSON(filePath, insight, { spaces: 2 });
    await this.updateStats();
  }

  async getAllProjectInsights(): Promise<ProjectInsight[]> {
    const insights: ProjectInsight[] = [];
    const projectsDir = path.join(this.knowledgeBasePath, 'projects');
    
    try {
      const files = await fs.readdir(projectsDir);
      
      for (const file of files) {
        if (file.endsWith('.json')) {
          const filePath = path.join(projectsDir, file);
          const insight = await fs.readJSON(filePath);
          insights.push(insight);
        }
      }
    } catch (error) {
      // Directory might not exist yet
    }
    
    return insights;
  }

  // Statistics
  async getStats(): Promise<KnowledgeStats> {
    const statsPath = path.join(this.knowledgeBasePath, 'metadata', 'stats.json');
    
    try {
      return await fs.readJSON(statsPath);
    } catch (error) {
      return await this.generateStats();
    }
  }

  private async updateStats(): Promise<void> {
    const stats = await this.generateStats();
    const statsPath = path.join(this.knowledgeBasePath, 'metadata', 'stats.json');
    await fs.writeJSON(statsPath, stats, { spaces: 2 });
  }

  private async generateStats(): Promise<KnowledgeStats> {
    const patterns = await this.getAllPatterns();
    const learnings = await this.getAllLearnings();
    const projects = await this.getAllProjectInsights();

    const categoryCounts: Record<string, number> = {};
    
    patterns.forEach(p => {
      categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
    });
    
    learnings.forEach(l => {
      categoryCounts[l.category] = (categoryCounts[l.category] || 0) + 1;
    });

    const mostUsedPatterns = patterns
      .sort((a, b) => b.usageCount - a.usageCount)
      .slice(0, 10)
      .map(p => ({ id: p.id, name: p.name, count: p.usageCount }));

    return {
      totalPatterns: patterns.length,
      totalLearnings: learnings.length,
      totalProjects: projects.length,
      categoryCounts,
      lastUpdated: new Date().toISOString(),
      mostUsedPatterns,
      recentActivity: [] // TODO: Implement activity tracking
    };
  }

  // Helper methods
  private async findPatternPath(id: string): Promise<string | null> {
    const patternsDir = path.join(this.knowledgeBasePath, 'patterns');
    const categories = await fs.readdir(patternsDir);
    
    for (const category of categories) {
      const categoryPath = path.join(patternsDir, category);
      const files = await fs.readdir(categoryPath);
      
      for (const file of files) {
        if (file.includes(id)) {
          return path.join(categoryPath, file);
        }
      }
    }
    
    return null;
  }

  private sanitizeFilename(filename: string): string {
    return filename
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }
}