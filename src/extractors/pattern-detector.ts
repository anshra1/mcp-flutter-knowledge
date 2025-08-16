import { DartClass, DartAnalyzer, ProjectStructure } from './dart-analyzer.js';
import { FlutterPattern, PatternCategory } from '../knowledge-manager/knowledge-types.js';

export interface DetectedPattern {
  name: string;
  category: PatternCategory;
  description: string;
  code: string;
  confidence: number; // 0-1 score of how confident we are this is a useful pattern
  tags: string[];
  dependencies: string[];
  examples: string[];
  relatedClasses: string[];
}

export class PatternDetector {
  private analyzer: DartAnalyzer;

  constructor() {
    this.analyzer = new DartAnalyzer();
  }

  async detectPatterns(projectStructure: ProjectStructure): Promise<DetectedPattern[]> {
    const patterns: DetectedPattern[] = [];

    // Detect widget patterns
    patterns.push(...this.detectWidgetPatterns(projectStructure.widgets));
    
    // Detect state management patterns
    patterns.push(...this.detectStateManagementPatterns(projectStructure.blocs, projectStructure.cubits));
    
    // Detect architecture patterns
    patterns.push(...this.detectArchitecturePatterns(projectStructure));
    
    // Detect utility patterns
    patterns.push(...this.detectUtilityPatterns(projectStructure.utilities));
    
    // Detect integration patterns
    patterns.push(...this.detectIntegrationPatterns(projectStructure));

    return patterns.filter(p => p.confidence > 0.3); // Filter out low-confidence patterns
  }

  private detectWidgetPatterns(widgets: DartClass[]): DetectedPattern[] {
    const patterns: DetectedPattern[] = [];

    // Custom widget patterns
    const customWidgets = widgets.filter(w => 
      !this.isBuiltInWidget(w.name) && 
      (w.isStateless || w.isStateful)
    );

    for (const widget of customWidgets) {
      if (this.isReusableWidget(widget)) {
        patterns.push({
          name: `Custom ${widget.name} Widget`,
          category: 'widgets',
          description: `Reusable ${widget.isStateful ? 'stateful' : 'stateless'} widget: ${widget.name}`,
          code: this.extractWidgetCode(widget),
          confidence: this.calculateWidgetConfidence(widget),
          tags: this.generateWidgetTags(widget),
          dependencies: this.extractWidgetDependencies(widget),
          examples: [],
          relatedClasses: []
        });
      }
    }

    // Form widget patterns
    const formWidgets = widgets.filter(w => 
      w.name.toLowerCase().includes('form') || 
      w.methods.some(m => m.name.includes('validate'))
    );

    if (formWidgets.length > 0) {
      patterns.push({
        name: 'Form Widget Pattern',
        category: 'widgets',
        description: 'Custom form implementation with validation',
        code: this.extractFormPattern(formWidgets),
        confidence: 0.8,
        tags: ['form', 'validation', 'input'],
        dependencies: ['flutter/material.dart'],
        examples: formWidgets.map(w => w.name),
        relatedClasses: formWidgets.map(w => w.name)
      });
    }

    // List/Grid patterns
    const listWidgets = widgets.filter(w =>
      w.name.toLowerCase().includes('list') ||
      w.name.toLowerCase().includes('grid') ||
      w.methods.some(m => m.name.includes('itemBuilder'))
    );

    if (listWidgets.length > 0) {
      patterns.push({
        name: 'Custom List/Grid Pattern',
        category: 'widgets',
        description: 'Custom list or grid implementation',
        code: this.extractListPattern(listWidgets),
        confidence: 0.7,
        tags: ['list', 'grid', 'itembuilder'],
        dependencies: ['flutter/material.dart'],
        examples: listWidgets.map(w => w.name),
        relatedClasses: listWidgets.map(w => w.name)
      });
    }

    return patterns;
  }

  private detectStateManagementPatterns(blocs: DartClass[], cubits: DartClass[]): DetectedPattern[] {
    const patterns: DetectedPattern[] = [];

    // BLoC patterns
    if (blocs.length > 0) {
      patterns.push({
        name: 'BLoC State Management Pattern',
        category: 'state-management',
        description: 'Business Logic Component implementation',
        code: this.extractBlocPattern(blocs),
        confidence: 0.9,
        tags: ['bloc', 'state-management', 'events'],
        dependencies: ['flutter_bloc'],
        examples: blocs.map(b => b.name),
        relatedClasses: blocs.map(b => b.name)
      });
    }

    // Cubit patterns
    if (cubits.length > 0) {
      patterns.push({
        name: 'Cubit State Management Pattern',
        category: 'state-management',
        description: 'Simplified BLoC using Cubit',
        code: this.extractCubitPattern(cubits),
        confidence: 0.9,
        tags: ['cubit', 'state-management', 'simple'],
        dependencies: ['flutter_bloc'],
        examples: cubits.map(c => c.name),
        relatedClasses: cubits.map(c => c.name)
      });
    }

    // State + Event patterns
    const stateEvents = this.findStateEventPatterns(blocs);
    if (stateEvents.length > 0) {
      patterns.push({
        name: 'State-Event Architecture Pattern',
        category: 'state-management',
        description: 'Structured state and event definitions',
        code: this.extractStateEventPattern(stateEvents),
        confidence: 0.8,
        tags: ['state', 'events', 'architecture'],
        dependencies: ['equatable', 'flutter_bloc'],
        examples: stateEvents,
        relatedClasses: stateEvents
      });
    }

    return patterns;
  }

  private detectArchitecturePatterns(structure: ProjectStructure): DetectedPattern[] {
    const patterns: DetectedPattern[] = [];

    // Clean Architecture detection
    if (this.hasCleanArchitecture(structure)) {
      patterns.push({
        name: 'Clean Architecture Pattern',
        category: 'architecture',
        description: 'Clean Architecture implementation with data/domain/presentation layers',
        code: this.extractCleanArchPattern(structure),
        confidence: 0.9,
        tags: ['clean-architecture', 'layers', 'separation-of-concerns'],
        dependencies: Object.keys(structure.dependencies),
        examples: ['Repository pattern', 'Use cases', 'Entity models'],
        relatedClasses: [
          ...structure.repositories.map(r => r.name),
          ...structure.entities.map(e => e.name)
        ]
      });
    }

    // Repository pattern
    if (structure.repositories.length > 0) {
      patterns.push({
        name: 'Repository Pattern',
        category: 'architecture',
        description: 'Data access abstraction layer',
        code: this.extractRepositoryPattern(structure.repositories),
        confidence: 0.8,
        tags: ['repository', 'data-access', 'abstraction'],
        dependencies: ['dartz'],
        examples: structure.repositories.map(r => r.name),
        relatedClasses: structure.repositories.map(r => r.name)
      });
    }

    // Dependency Injection pattern
    const diPattern = this.detectDependencyInjection(structure);
    if (diPattern) {
      patterns.push(diPattern);
    }

    return patterns;
  }

  private detectUtilityPatterns(utilities: DartClass[]): DetectedPattern[] {
    const patterns: DetectedPattern[] = [];

    // Extension patterns
    const extensions = utilities.filter(u => u.type === 'mixin' || u.name.includes('Extension'));
    if (extensions.length > 0) {
      patterns.push({
        name: 'Extension Methods Pattern',
        category: 'utilities',
        description: 'Custom extension methods for enhanced functionality',
        code: this.extractExtensionPattern(extensions),
        confidence: 0.7,
        tags: ['extensions', 'utilities', 'helper-methods'],
        dependencies: [],
        examples: extensions.map(e => e.name),
        relatedClasses: extensions.map(e => e.name)
      });
    }

    // Helper/Utility classes
    const helpers = utilities.filter(u => 
      u.name.includes('Helper') || 
      u.name.includes('Utils') ||
      u.methods.filter(m => m.isStatic).length > 2
    );

    if (helpers.length > 0) {
      patterns.push({
        name: 'Utility Helper Pattern',
        category: 'utilities',
        description: 'Static utility methods for common operations',
        code: this.extractHelperPattern(helpers),
        confidence: 0.6,
        tags: ['utilities', 'helpers', 'static-methods'],
        dependencies: [],
        examples: helpers.map(h => h.name),
        relatedClasses: helpers.map(h => h.name)
      });
    }

    return patterns;
  }

  private detectIntegrationPatterns(structure: ProjectStructure): DetectedPattern[] {
    const patterns: DetectedPattern[] = [];

    // API integration patterns
    const apiClasses = structure.services.filter(s => 
      s.name.toLowerCase().includes('api') ||
      s.name.toLowerCase().includes('client') ||
      s.methods.some(m => m.name.includes('get') || m.name.includes('post'))
    );

    if (apiClasses.length > 0) {
      patterns.push({
        name: 'API Integration Pattern',
        category: 'integrations',
        description: 'HTTP API client implementation',
        code: this.extractApiPattern(apiClasses),
        confidence: 0.8,
        tags: ['api', 'http', 'client', 'integration'],
        dependencies: ['http', 'dio'],
        examples: apiClasses.map(a => a.name),
        relatedClasses: apiClasses.map(a => a.name)
      });
    }

    // Local storage patterns
    const storageClasses = structure.services.filter(s =>
      s.name.toLowerCase().includes('storage') ||
      s.name.toLowerCase().includes('cache') ||
      s.imports.some(i => i.includes('hive') || i.includes('shared_preferences'))
    );

    if (storageClasses.length > 0) {
      patterns.push({
        name: 'Local Storage Pattern',
        category: 'integrations',
        description: 'Local data persistence implementation',
        code: this.extractStoragePattern(storageClasses),
        confidence: 0.7,
        tags: ['storage', 'persistence', 'cache'],
        dependencies: ['hive', 'shared_preferences'],
        examples: storageClasses.map(s => s.name),
        relatedClasses: storageClasses.map(s => s.name)
      });
    }

    return patterns;
  }

  // Helper methods for pattern detection

  private isBuiltInWidget(name: string): boolean {
    const builtInWidgets = [
      'Container', 'Row', 'Column', 'Stack', 'Scaffold', 'AppBar',
      'Text', 'Button', 'TextField', 'ListView', 'GridView', 'Card',
      'Drawer', 'FloatingActionButton', 'IconButton', 'RaisedButton',
      'FlatButton', 'ElevatedButton', 'TextButton', 'OutlinedButton'
    ];
    return builtInWidgets.includes(name);
  }

  private isReusableWidget(widget: DartClass): boolean {
    // Check if widget has parameters (configurable)
    const hasParameters = widget.constructors.some(c => c.parameters.length > 0);
    
    // Check if it's not too specific (doesn't contain "Page" or "Screen")
    const isGeneric = !widget.name.includes('Page') && !widget.name.includes('Screen');
    
    // Check if it has meaningful functionality
    const hasMethods = widget.methods.length > 1; // More than just build method
    
    return hasParameters && isGeneric && (hasMethods || widget.properties.length > 0);
  }

  private calculateWidgetConfidence(widget: DartClass): number {
    let confidence = 0.5;
    
    // Boost confidence for configurable widgets
    if (widget.constructors.some(c => c.parameters.length > 2)) {
      confidence += 0.2;
    }
    
    // Boost for documented widgets
    if (widget.documentation) {
      confidence += 0.1;
    }
    
    // Boost for widgets with multiple methods
    if (widget.methods.length > 2) {
      confidence += 0.1;
    }
    
    // Reduce confidence for very simple widgets
    if (widget.methods.length === 1 && widget.properties.length === 0) {
      confidence -= 0.2;
    }
    
    return Math.min(1, Math.max(0, confidence));
  }

  private generateWidgetTags(widget: DartClass): string[] {
    const tags = ['widget'];
    
    if (widget.isStateful) tags.push('stateful');
    if (widget.isStateless) tags.push('stateless');
    
    // Add semantic tags based on name
    const name = widget.name.toLowerCase();
    if (name.includes('button')) tags.push('button', 'interactive');
    if (name.includes('card')) tags.push('card', 'layout');
    if (name.includes('list')) tags.push('list', 'scrollable');
    if (name.includes('form')) tags.push('form', 'input');
    if (name.includes('dialog')) tags.push('dialog', 'modal');
    if (name.includes('bottom')) tags.push('bottom-sheet', 'modal');
    
    return tags;
  }

  private hasCleanArchitecture(structure: ProjectStructure): boolean {
    const hasDataLayer = structure.dartFiles.some(f => f.includes('/data/'));
    const hasDomainLayer = structure.dartFiles.some(f => f.includes('/domain/'));
    const hasPresentationLayer = structure.dartFiles.some(f => f.includes('/presentation/'));
    
    return hasDataLayer && hasDomainLayer && hasPresentationLayer;
  }

  private findStateEventPatterns(blocs: DartClass[]): string[] {
    // Look for State and Event classes related to BLoCs
    return blocs
      .filter(b => b.name.includes('State') || b.name.includes('Event'))
      .map(b => b.name);
  }

  private detectDependencyInjection(structure: ProjectStructure): DetectedPattern | null {
    const hasGetIt = 'get_it' in structure.dependencies;
    const hasDiFiles = structure.dartFiles.some(f => 
      f.includes('/di/') || f.includes('injection') || f.includes('dependencies')
    );
    
    if (hasGetIt || hasDiFiles) {
      return {
        name: 'Dependency Injection Pattern',
        category: 'architecture',
        description: 'Dependency injection setup for loose coupling',
        code: '// DI setup with GetIt or similar',
        confidence: 0.8,
        tags: ['dependency-injection', 'di', 'get-it', 'loose-coupling'],
        dependencies: ['get_it'],
        examples: ['Service locator', 'DI container'],
        relatedClasses: []
      };
    }
    
    return null;
  }

  // Code extraction methods (simplified - would need full file reading)
  private extractWidgetCode(widget: DartClass): string {
    return `// ${widget.name} - ${widget.isStateful ? 'Stateful' : 'Stateless'} Widget
class ${widget.name} extends ${widget.extends || 'StatelessWidget'} {
  // Implementation would be extracted from actual file
  // File: ${widget.filePath}
}`;
  }

  private extractFormPattern(formWidgets: DartClass[]): string {
    return `// Form Widget Pattern
// Examples: ${formWidgets.map(w => w.name).join(', ')}
// Common form implementation with validation`;
  }

  private extractListPattern(listWidgets: DartClass[]): string {
    return `// List/Grid Pattern
// Examples: ${listWidgets.map(w => w.name).join(', ')}
// Custom list implementations`;
  }

  private extractBlocPattern(blocs: DartClass[]): string {
    return `// BLoC Pattern Implementation
// BLoCs: ${blocs.map(b => b.name).join(', ')}
// Business Logic Component with events and states`;
  }

  private extractCubitPattern(cubits: DartClass[]): string {
    return `// Cubit Pattern Implementation
// Cubits: ${cubits.map(c => c.name).join(', ')}
// Simplified state management`;
  }

  private extractStateEventPattern(stateEvents: string[]): string {
    return `// State-Event Pattern
// Classes: ${stateEvents.join(', ')}
// Structured state and event definitions`;
  }

  private extractCleanArchPattern(structure: ProjectStructure): string {
    return `// Clean Architecture Pattern
// Project: ${structure.projectName}
// Layers: data, domain, presentation
// Repositories: ${structure.repositories.length}
// Entities: ${structure.entities.length}`;
  }

  private extractRepositoryPattern(repositories: DartClass[]): string {
    return `// Repository Pattern
// Repositories: ${repositories.map(r => r.name).join(', ')}
// Data access abstraction`;
  }

  private extractExtensionPattern(extensions: DartClass[]): string {
    return `// Extension Methods Pattern
// Extensions: ${extensions.map(e => e.name).join(', ')}
// Enhanced functionality for existing types`;
  }

  private extractHelperPattern(helpers: DartClass[]): string {
    return `// Utility Helper Pattern
// Helpers: ${helpers.map(h => h.name).join(', ')}
// Static utility methods`;
  }

  private extractApiPattern(apiClasses: DartClass[]): string {
    return `// API Integration Pattern
// API Classes: ${apiClasses.map(a => a.name).join(', ')}
// HTTP client implementation`;
  }

  private extractStoragePattern(storageClasses: DartClass[]): string {
    return `// Local Storage Pattern
// Storage Classes: ${storageClasses.map(s => s.name).join(', ')}
// Local data persistence`;
  }

  private extractWidgetDependencies(widget: DartClass): string[] {
    return widget.imports.filter(i => 
      i.startsWith('package:') || i.includes('material') || i.includes('cupertino')
    );
  }
}