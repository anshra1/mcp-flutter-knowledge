import { DartAnalyzer } from '../extractors/dart-analyzer.js';
import { PatternDetector } from '../extractors/pattern-detector.js';
import { StorageEngine } from '../knowledge-manager/storage-engine.js';
import { SearchEngine } from '../knowledge-manager/search-index.js';
import { FlutterPattern, ProjectInsight } from '../knowledge-manager/knowledge-types.js';

export interface ExtractionOptions {
  projectPath: string;
  extractPatterns?: boolean;
  saveToKnowledge?: boolean;
  minConfidence?: number;
  categories?: string[];
  verbose?: boolean;
}

export interface ExtractionResult {
  projectName: string;
  patternsFound: number;
  patternsExtracted: FlutterPattern[];
  insights: ProjectInsight;
  errors: string[];
  warnings: string[];
}

export class ProjectExtractor {
  private analyzer: DartAnalyzer;
  private detector: PatternDetector;
  private storage: StorageEngine;
  private search: SearchEngine;

  constructor() {
    this.analyzer = new DartAnalyzer();
    this.detector = new PatternDetector();
    this.storage = new StorageEngine();
    this.search = new SearchEngine();
  }

  async extractProject(options: ExtractionOptions): Promise<ExtractionResult> {
    const result: ExtractionResult = {
      projectName: '',
      patternsFound: 0,
      patternsExtracted: [],
      insights: {} as ProjectInsight,
      errors: [],
      warnings: []
    };

    try {
      if (options.verbose) {
        console.log(`🔍 Analyzing Flutter project at: ${options.projectPath}`);
      }

      // Step 1: Analyze project structure
      const projectStructure = await this.analyzer.analyzeProject(options.projectPath);
      result.projectName = projectStructure.projectName;

      if (options.verbose) {
        console.log(`📊 Found ${projectStructure.widgets.length} widgets, ${projectStructure.blocs.length} blocs, ${projectStructure.cubits.length} cubits`);
      }

      // Step 2: Create project insight
      result.insights = {
        projectName: projectStructure.projectName,
        projectPath: options.projectPath,
        dateAnalyzed: new Date().toISOString(),
        architecture: this.determineArchitecture(projectStructure),
        stateManagement: this.determineStateManagement(projectStructure),
        dependencies: Object.keys(projectStructure.dependencies),
        customWidgets: projectStructure.widgets.map(w => w.name),
        patterns: [],
        learnings: [],
        notes: this.generateProjectNotes(projectStructure)
      };

      // Step 3: Detect patterns if requested
      if (options.extractPatterns !== false) {
        if (options.verbose) {
          console.log('🔍 Detecting patterns...');
        }

        const detectedPatterns = await this.detector.detectPatterns(projectStructure);
        result.patternsFound = detectedPatterns.length;

        // Filter by confidence threshold
        const minConfidence = options.minConfidence || 0.5;
        const filteredPatterns = detectedPatterns.filter(p => p.confidence >= minConfidence);

        // Filter by categories if specified
        const finalPatterns = options.categories && options.categories.length > 0
          ? filteredPatterns.filter(p => options.categories!.includes(p.category))
          : filteredPatterns;

        if (options.verbose) {
          console.log(`✨ Found ${finalPatterns.length} high-confidence patterns`);
        }

        // Step 4: Convert to Flutter patterns and save if requested
        for (const detectedPattern of finalPatterns) {
          try {
            const flutterPattern: Omit<FlutterPattern, 'id' | 'dateAdded' | 'lastUpdated' | 'usageCount'> = {
              name: detectedPattern.name,
              category: detectedPattern.category,
              description: detectedPattern.description,
              code: await this.enrichPatternCode(detectedPattern, projectStructure),
              language: 'dart',
              tags: detectedPattern.tags,
              projectSource: projectStructure.projectName,
              dependencies: detectedPattern.dependencies,
              relatedPatterns: []
            };

            if (options.saveToKnowledge !== false) {
              const patternId = await this.storage.savePattern(flutterPattern);
              (flutterPattern as any).id = patternId;
              if (options.verbose) {
                console.log(`💾 Saved pattern: ${detectedPattern.name} (${patternId})`);
              }
            }

            result.patternsExtracted.push(flutterPattern as FlutterPattern);
            result.insights.patterns.push(detectedPattern.name);

          } catch (error) {
            result.errors.push(`Failed to save pattern ${detectedPattern.name}: ${error}`);
          }
        }
      }

      // Step 5: Save project insights
      if (options.saveToKnowledge !== false) {
        await this.storage.saveProjectInsight(result.insights);
        if (options.verbose) {
          console.log('📝 Saved project insights');
        }
      }

      // Step 6: Rebuild search index if patterns were saved
      if (options.saveToKnowledge !== false && result.patternsExtracted.length > 0) {
        const allPatterns = await this.storage.getAllPatterns();
        const allLearnings = await this.storage.getAllLearnings();
        await this.search.rebuildIndex(allPatterns, allLearnings);
        if (options.verbose) {
          console.log('🔎 Rebuilt search index');
        }
      }

      // Step 7: Generate warnings and recommendations
      result.warnings = this.generateWarnings(projectStructure);

      if (options.verbose) {
        console.log(`✅ Extraction complete! Found ${result.patternsExtracted.length} patterns`);
      }

    } catch (error) {
      result.errors.push(`Extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return result;
  }

  async extractFromCurrentProject(): Promise<ExtractionResult> {
    // Try to find Flutter project in current directory
    const currentDir = process.cwd();
    return this.extractProject({
      projectPath: currentDir,
      extractPatterns: true,
      saveToKnowledge: true,
      verbose: true
    });
  }

  private determineArchitecture(structure: any): string {
    const hasDataLayer = structure.dartFiles.some((f: string) => f.includes('/data/'));
    const hasDomainLayer = structure.dartFiles.some((f: string) => f.includes('/domain/'));
    const hasPresentationLayer = structure.dartFiles.some((f: string) => f.includes('/presentation/'));

    if (hasDataLayer && hasDomainLayer && hasPresentationLayer) {
      return 'Clean Architecture';
    }

    if (structure.dartFiles.some((f: string) => f.includes('/models/')) &&
        structure.dartFiles.some((f: string) => f.includes('/views/')) &&
        structure.dartFiles.some((f: string) => f.includes('/controllers/'))) {
      return 'MVC';
    }

    if (structure.dartFiles.some((f: string) => f.includes('/viewmodels/'))) {
      return 'MVVM';
    }

    return 'Basic Flutter Structure';
  }

  private determineStateManagement(structure: any): string[] {
    const stateManagement: string[] = [];

    if (structure.blocs.length > 0 || 'flutter_bloc' in structure.dependencies) {
      stateManagement.push('BLoC/Cubit');
    }

    if ('provider' in structure.dependencies) {
      stateManagement.push('Provider');
    }

    if ('riverpod' in structure.dependencies) {
      stateManagement.push('Riverpod');
    }

    if ('get' in structure.dependencies) {
      stateManagement.push('GetX');
    }

    if ('mobx' in structure.dependencies) {
      stateManagement.push('MobX');
    }

    if (stateManagement.length === 0) {
      stateManagement.push('setState');
    }

    return stateManagement;
  }

  private generateProjectNotes(structure: any): string {
    const notes: string[] = [];

    notes.push(`Project Structure:`);
    notes.push(`- ${structure.widgets.length} custom widgets`);
    notes.push(`- ${structure.blocs.length} BLoCs`);
    notes.push(`- ${structure.cubits.length} Cubits`);
    notes.push(`- ${structure.repositories.length} repositories`);
    notes.push(`- ${structure.services.length} services`);

    notes.push(`\nKey Dependencies:`);
    const keyDeps = Object.keys(structure.dependencies).filter(dep => 
      !['flutter', 'cupertino_icons'].includes(dep)
    ).slice(0, 10);
    notes.push(...keyDeps.map(dep => `- ${dep}: ${structure.dependencies[dep]}`));

    if (structure.dependencies['flutter_bloc']) {
      notes.push(`\n✅ Uses BLoC pattern for state management`);
    }

    if (structure.dependencies['get_it']) {
      notes.push(`✅ Uses dependency injection with GetIt`);
    }

    if (structure.dependencies['dartz']) {
      notes.push(`✅ Uses functional programming with dartz`);
    }

    return notes.join('\n');
  }

  private async enrichPatternCode(pattern: any, structure: any): Promise<string> {
    // For now, return the basic code. In a real implementation,
    // this would read the actual files and extract the relevant code
    let enrichedCode = pattern.code;

    // Add context about the project
    enrichedCode += `\n\n// Pattern detected in project: ${structure.projectName}`;
    enrichedCode += `\n// Confidence: ${(pattern.confidence * 100).toFixed(1)}%`;

    if (pattern.relatedClasses.length > 0) {
      enrichedCode += `\n// Related classes: ${pattern.relatedClasses.join(', ')}`;
    }

    if (pattern.dependencies.length > 0) {
      enrichedCode += `\n// Dependencies: ${pattern.dependencies.join(', ')}`;
    }

    return enrichedCode;
  }

  private generateWarnings(structure: any): string[] {
    const warnings: string[] = [];

    // Check for potential issues
    if (structure.widgets.length === 0) {
      warnings.push('No custom widgets found - this might be a new or very simple project');
    }

    if (structure.widgets.length > 50) {
      warnings.push('Large number of widgets detected - consider organizing into feature modules');
    }

    if (structure.blocs.length === 0 && structure.cubits.length === 0 && 
        !('provider' in structure.dependencies) && !('riverpod' in structure.dependencies)) {
      warnings.push('No explicit state management pattern detected - consider using BLoC, Provider, or Riverpod');
    }

    if (Object.keys(structure.dependencies).length > 20) {
      warnings.push('Many dependencies detected - review if all are necessary');
    }

    if (!structure.dartFiles.some((f: string) => f.includes('test'))) {
      warnings.push('No test files detected - consider adding unit and widget tests');
    }

    return warnings;
  }
}

// CLI usage
export async function runExtraction(projectPath?: string, options?: Partial<ExtractionOptions>): Promise<void> {
  const extractor = new ProjectExtractor();
  
  const extractionOptions: ExtractionOptions = {
    projectPath: projectPath || process.cwd(),
    extractPatterns: true,
    saveToKnowledge: true,
    minConfidence: 0.5,
    verbose: true,
    ...options
  };

  console.log('🚀 Starting Flutter project extraction...\n');

  const result = await extractor.extractProject(extractionOptions);

  // Display results
  console.log(`\n📊 Extraction Results for "${result.projectName}":`);
  console.log(`├─ Patterns found: ${result.patternsFound}`);
  console.log(`├─ Patterns extracted: ${result.patternsExtracted.length}`);
  console.log(`├─ Errors: ${result.errors.length}`);
  console.log(`└─ Warnings: ${result.warnings.length}`);

  if (result.patternsExtracted.length > 0) {
    console.log(`\n✨ Extracted Patterns:`);
    result.patternsExtracted.forEach((pattern, index) => {
      console.log(`${index + 1}. ${pattern.name} (${pattern.category})`);
      console.log(`   Tags: ${pattern.tags.join(', ')}`);
    });
  }

  if (result.warnings.length > 0) {
    console.log(`\n⚠️  Warnings:`);
    result.warnings.forEach(warning => console.log(`- ${warning}`));
  }

  if (result.errors.length > 0) {
    console.log(`\n❌ Errors:`);
    result.errors.forEach(error => console.log(`- ${error}`));
  }

  console.log(`\n🎉 Extraction complete! Your Flutter knowledge base has been updated.`);
}