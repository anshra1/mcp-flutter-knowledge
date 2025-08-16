import fs from 'fs-extra';
import path from 'path';
import { glob } from 'glob';

export interface DartClass {
  name: string;
  type: 'class' | 'abstract class' | 'mixin' | 'enum';
  extends?: string;
  implementsInterfaces?: string[];
  mixins?: string[];
  isWidget: boolean;
  isStateful: boolean;
  isStateless: boolean;
  isInherited: boolean;
  methods: DartMethod[];
  properties: DartProperty[];
  constructors: DartConstructor[];
  filePath: string;
  imports: string[];
  documentation?: string;
}

export interface DartMethod {
  name: string;
  returnType?: string;
  parameters: DartParameter[];
  isAsync: boolean;
  isStatic: boolean;
  isPrivate: boolean;
  isOverride: boolean;
  documentation?: string;
  body?: string;
}

export interface DartProperty {
  name: string;
  type?: string;
  isStatic: boolean;
  isPrivate: boolean;
  isFinal: boolean;
  isConst: boolean;
  defaultValue?: string;
  documentation?: string;
}

export interface DartConstructor {
  name?: string; // null for default constructor
  parameters: DartParameter[];
  isConst: boolean;
  isFactory: boolean;
  isNamed: boolean;
  documentation?: string;
}

export interface DartParameter {
  name: string;
  type?: string;
  isRequired: boolean;
  isNamed: boolean;
  isPositional: boolean;
  defaultValue?: string;
  isCallback: boolean;
}

export interface ProjectStructure {
  projectName: string;
  projectPath: string;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  dartFiles: string[];
  widgets: DartClass[];
  blocs: DartClass[];
  cubits: DartClass[];
  repositories: DartClass[];
  entities: DartClass[];
  models: DartClass[];
  services: DartClass[];
  utilities: DartClass[];
  tests: string[];
}

export class DartAnalyzer {
  
  async analyzeProject(projectPath: string): Promise<ProjectStructure> {
    const pubspecPath = path.join(projectPath, 'pubspec.yaml');
    const pubspecContent = await fs.readFile(pubspecPath, 'utf-8');
    
    const projectName = this.extractProjectName(pubspecContent);
    const { dependencies, devDependencies } = this.extractDependencies(pubspecContent);
    
    const dartFiles = await this.findDartFiles(projectPath);
    const classes = await this.analyzeClasses(dartFiles);
    
    const structure: ProjectStructure = {
      projectName,
      projectPath,
      dependencies,
      devDependencies,
      dartFiles,
      widgets: classes.filter(c => c.isWidget),
      blocs: classes.filter(c => this.isBloc(c)),
      cubits: classes.filter(c => this.isCubit(c)),
      repositories: classes.filter(c => this.isRepository(c)),
      entities: classes.filter(c => this.isEntity(c)),
      models: classes.filter(c => this.isModel(c)),
      services: classes.filter(c => this.isService(c)),
      utilities: classes.filter(c => this.isUtility(c)),
      tests: await this.findTestFiles(projectPath)
    };

    return structure;
  }

  async analyzeFile(filePath: string): Promise<DartClass[]> {
    const content = await fs.readFile(filePath, 'utf-8');
    return this.parseClasses(content, filePath);
  }

  private async findDartFiles(projectPath: string): Promise<string[]> {
    const pattern = path.join(projectPath, 'lib/**/*.dart');
    return glob(pattern, { absolute: true });
  }

  private async findTestFiles(projectPath: string): Promise<string[]> {
    const pattern = path.join(projectPath, 'test/**/*.dart');
    return glob(pattern, { absolute: true });
  }

  private async analyzeClasses(dartFiles: string[]): Promise<DartClass[]> {
    const allClasses: DartClass[] = [];
    
    for (const filePath of dartFiles) {
      try {
        const classes = await this.analyzeFile(filePath);
        allClasses.push(...classes);
      } catch (error) {
        console.warn(`Failed to analyze file ${filePath}:`, error);
      }
    }
    
    return allClasses;
  }

  private parseClasses(content: string, filePath: string): DartClass[] {
    const classes: DartClass[] = [];
    const imports = this.extractImports(content);
    
    // Simple regex-based parsing (can be enhanced with a proper AST parser)
    const classRegex = /(?:abstract\s+)?(?:class|mixin|enum)\s+(\w+)(?:\s+extends\s+(\w+))?(?:\s+with\s+([\w,\s]+))?(?:\s+implements\s+([\w,\s]+))?\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/gs;
    
    let match;
    while ((match = classRegex.exec(content)) !== null) {
      const [fullMatch, className, extendsClass, mixinsList, implementsList, classBody] = match;
      
      const isAbstract = fullMatch.trim().startsWith('abstract');
      const type = fullMatch.includes('mixin') ? 'mixin' : 
                   fullMatch.includes('enum') ? 'enum' : 
                   isAbstract ? 'abstract class' : 'class';
      
      const mixins = mixinsList ? mixinsList.split(',').map(m => m.trim()) : [];
      const implementsInterfaces = implementsList ? implementsList.split(',').map(i => i.trim()) : [];
      
      const isWidget = this.checkIsWidget(extendsClass, implementsInterfaces, imports);
      const isStateful = this.checkIsStateful(extendsClass, implementsInterfaces);
      const isStateless = this.checkIsStateless(extendsClass, implementsInterfaces);
      const isInherited = this.checkIsInherited(extendsClass, implementsInterfaces);
      
      const methods = this.parseMethods(classBody);
      const properties = this.parseProperties(classBody);
      const constructors = this.parseConstructors(classBody, className);
      const documentation = this.extractDocumentation(content, fullMatch);
      
      classes.push({
        name: className,
        type,
        extends: extendsClass,
        implementsInterfaces,
        mixins,
        isWidget,
        isStateful,
        isStateless,
        isInherited,
        methods,
        properties,
        constructors,
        filePath,
        imports,
        documentation
      });
    }
    
    return classes;
  }

  private extractImports(content: string): string[] {
    const importRegex = /import\s+['"]([^'"]+)['"]/g;
    const imports: string[] = [];
    let match;
    
    while ((match = importRegex.exec(content)) !== null) {
      imports.push(match[1]);
    }
    
    return imports;
  }

  private parseMethods(classBody: string): DartMethod[] {
    const methods: DartMethod[] = [];
    
    // Simple method parsing - can be enhanced
    const methodRegex = /(?:@override\s+)?(?:static\s+)?(?:Future<[^>]+>\s+|[^()\s]+\s+)?(\w+)\s*\([^)]*\)\s*(?:async\s*)?\{/g;
    
    let match;
    while ((match = methodRegex.exec(classBody)) !== null) {
      const methodName = match[1];
      
      // Skip constructors and getters/setters for now
      if (methodName && !methodName.startsWith('_') && methodName !== 'get' && methodName !== 'set') {
        methods.push({
          name: methodName,
          parameters: [], // TODO: Parse parameters
          isAsync: match[0].includes('async'),
          isStatic: match[0].includes('static'),
          isPrivate: methodName.startsWith('_'),
          isOverride: match[0].includes('@override')
        });
      }
    }
    
    return methods;
  }

  private parseProperties(classBody: string): DartProperty[] {
    const properties: DartProperty[] = [];
    
    // Simple property parsing
    const propertyRegex = /(?:static\s+)?(?:final\s+|const\s+)?(?:late\s+)?([^=;\n]+)\s*(?:=|;)/g;
    
    let match;
    while ((match = propertyRegex.exec(classBody)) !== null) {
      const propertyDecl = match[1].trim();
      const parts = propertyDecl.split(/\s+/);
      const propertyName = parts[parts.length - 1];
      
      if (propertyName && !propertyName.includes('(') && !propertyName.includes(')')) {
        properties.push({
          name: propertyName,
          isStatic: match[0].includes('static'),
          isPrivate: propertyName.startsWith('_'),
          isFinal: match[0].includes('final'),
          isConst: match[0].includes('const')
        });
      }
    }
    
    return properties;
  }

  private parseConstructors(classBody: string, className: string): DartConstructor[] {
    const constructors: DartConstructor[] = [];
    
    // Constructor parsing
    const constructorRegex = new RegExp(`(?:const\\s+)?${className}(?:\\.(\\w+))?\\s*\\([^)]*\\)`, 'g');
    
    let match;
    while ((match = constructorRegex.exec(classBody)) !== null) {
      const namedConstructor = match[1];
      
      constructors.push({
        name: namedConstructor,
        parameters: [], // TODO: Parse parameters
        isConst: match[0].includes('const'),
        isFactory: match[0].includes('factory'),
        isNamed: !!namedConstructor
      });
    }
    
    return constructors;
  }

  private checkIsWidget(extendsClass?: string, implementsInterfaces?: string[], imports?: string[]): boolean {
    if (!extendsClass) return false;
    
    const widgetTypes = [
      'StatelessWidget', 'StatefulWidget', 'InheritedWidget', 'ProxyWidget',
      'Widget', 'RenderObjectWidget', 'SingleChildRenderObjectWidget',
      'MultiChildRenderObjectWidget', 'LeafRenderObjectWidget'
    ];
    
    return widgetTypes.includes(extendsClass) || 
           Boolean(implementsInterfaces && implementsInterfaces.some(i => widgetTypes.includes(i))) ||
           Boolean(imports && imports.some(i => i.includes('flutter/material') || i.includes('flutter/widgets')));
  }

  private checkIsStateful(extendsClass?: string, implementsInterfaces?: string[]): boolean {
    return extendsClass === 'StatefulWidget' || 
           extendsClass === 'State' ||
           Boolean(implementsInterfaces && implementsInterfaces.includes('StatefulWidget'));
  }

  private checkIsStateless(extendsClass?: string, implementsInterfaces?: string[]): boolean {
    return extendsClass === 'StatelessWidget' ||
           Boolean(implementsInterfaces && implementsInterfaces.includes('StatelessWidget'));
  }

  private checkIsInherited(extendsClass?: string, implementsInterfaces?: string[]): boolean {
    return extendsClass === 'InheritedWidget' ||
           Boolean(implementsInterfaces && implementsInterfaces.includes('InheritedWidget'));
  }

  private isBloc(dartClass: DartClass): boolean {
    return dartClass.name.endsWith('Bloc') || 
           dartClass.extends === 'Bloc' ||
           dartClass.implementsInterfaces?.includes('Bloc') ||
           dartClass.imports.some(i => i.includes('flutter_bloc'));
  }

  private isCubit(dartClass: DartClass): boolean {
    return dartClass.name.endsWith('Cubit') || 
           dartClass.extends === 'Cubit' ||
           dartClass.implementsInterfaces?.includes('Cubit') ||
           dartClass.imports.some(i => i.includes('flutter_bloc'));
  }

  private isRepository(dartClass: DartClass): boolean {
    return dartClass.name.includes('Repository') || 
           dartClass.filePath.includes('/repositories/');
  }

  private isEntity(dartClass: DartClass): boolean {
    return dartClass.filePath.includes('/entities/') ||
           dartClass.filePath.includes('/domain/');
  }

  private isModel(dartClass: DartClass): boolean {
    return dartClass.filePath.includes('/models/') ||
           dartClass.filePath.includes('/data/') ||
           dartClass.name.endsWith('Model');
  }

  private isService(dartClass: DartClass): boolean {
    return dartClass.name.includes('Service') || 
           dartClass.filePath.includes('/services/');
  }

  private isUtility(dartClass: DartClass): boolean {
    return dartClass.filePath.includes('/utils/') ||
           dartClass.filePath.includes('/utilities/') ||
           dartClass.filePath.includes('/helpers/');
  }

  private extractProjectName(pubspecContent: string): string {
    const nameMatch = pubspecContent.match(/^name:\s*(.+)$/m);
    return nameMatch ? nameMatch[1].trim() : 'unknown';
  }

  private extractDependencies(pubspecContent: string): {
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
  } {
    const dependencies: Record<string, string> = {};
    const devDependencies: Record<string, string> = {};
    
    // Simple YAML parsing for dependencies
    const depSection = pubspecContent.match(/^dependencies:\s*$(.*?)^(?:\w+:|$)/ms);
    if (depSection) {
      const depLines = depSection[1].split('\n');
      for (const line of depLines) {
        const match = line.match(/^\s*([^:]+):\s*(.+)$/);
        if (match) {
          dependencies[match[1].trim()] = match[2].trim();
        }
      }
    }
    
    const devDepSection = pubspecContent.match(/^dev_dependencies:\s*$(.*?)^(?:\w+:|$)/ms);
    if (devDepSection) {
      const devDepLines = devDepSection[1].split('\n');
      for (const line of devDepLines) {
        const match = line.match(/^\s*([^:]+):\s*(.+)$/);
        if (match) {
          devDependencies[match[1].trim()] = match[2].trim();
        }
      }
    }
    
    return { dependencies, devDependencies };
  }

  private extractDocumentation(content: string, classMatch: string): string | undefined {
    const classIndex = content.indexOf(classMatch);
    const beforeClass = content.substring(0, classIndex);
    
    // Look for documentation comments before the class
    const docMatch = beforeClass.match(/\/\*\*(.*?)\*\/\s*$/s);
    if (docMatch) {
      return docMatch[1].trim();
    }
    
    // Look for single-line comments
    const singleLineMatch = beforeClass.match(/(?:^|\n)((?:\s*\/\/.*\n)+)\s*$/);
    if (singleLineMatch) {
      return singleLineMatch[1]
        .split('\n')
        .map(line => line.replace(/^\s*\/\/\s?/, ''))
        .join('\n')
        .trim();
    }
    
    return undefined;
  }
}