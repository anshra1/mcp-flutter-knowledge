#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import enquirer from 'enquirer';
import { runExtraction } from './extract-project.js';
import { StorageEngine } from '../knowledge-manager/storage-engine.js';
import { SearchEngine } from '../knowledge-manager/search-index.js';
import { 
  PatternCategory, 
  LearningCategory,
  SearchQuery 
} from '../knowledge-manager/knowledge-types.js';

const program = new Command();

program
  .name('flutter-knowledge')
  .description('Flutter Knowledge Management CLI')
  .version('1.0.0');

// Extract project command
program
  .command('extract')
  .description('Extract patterns and knowledge from a Flutter project')
  .argument('[path]', 'Path to Flutter project', process.cwd())
  .option('-p, --patterns', 'Extract patterns (default: true)', true)
  .option('-c, --confidence <number>', 'Minimum confidence threshold', '0.5')
  .option('--categories <categories>', 'Comma-separated list of categories to extract')
  .option('--no-save', 'Don\'t save to knowledge base')
  .option('-v, --verbose', 'Verbose output')
  .action(async (projectPath, options) => {
    try {
      console.log(chalk.blue('🚀 Extracting Flutter knowledge...\n'));
      
      const categories = options.categories 
        ? options.categories.split(',').map((c: string) => c.trim())
        : undefined;

      await runExtraction(projectPath, {
        extractPatterns: options.patterns,
        minConfidence: parseFloat(options.confidence),
        categories,
        saveToKnowledge: options.save !== false,
        verbose: options.verbose
      });

    } catch (error) {
      console.error(chalk.red('❌ Extraction failed:'), error);
      process.exit(1);
    }
  });

// Add learning command
program
  .command('add-learning')
  .description('Add a new learning or insight')
  .option('-t, --title <title>', 'Learning title')
  .option('-c, --content <content>', 'Learning content')
  .option('--category <category>', 'Learning category')
  .option('--tags <tags>', 'Comma-separated tags')
  .option('--project <project>', 'Project context')
  .option('-i, --interactive', 'Interactive mode')
  .action(async (options) => {
    try {
      const storage = new StorageEngine();
      
      let learningData;
      
      if (options.interactive) {
        learningData = await enquirer.prompt([
          {
            type: 'input',
            name: 'title',
            message: 'Learning title:',
            initial: options.title
          },
          {
            type: 'input',
            name: 'content',
            message: 'Learning content:',
            initial: options.content
          },
          {
            type: 'select',
            name: 'category',
            message: 'Category:',
            choices: [
              'debugging',
              'insights', 
              'best-practices',
              'gotchas',
              'optimization',
              'project-notes',
              'library-reviews'
            ],
            initial: options.category
          },
          {
            type: 'input',
            name: 'tags',
            message: 'Tags (comma-separated):',
            initial: options.tags
          },
          {
            type: 'input',
            name: 'projectContext',
            message: 'Project context (optional):',
            initial: options.project
          }
        ]) as any;
      } else {
        if (!options.title || !options.content || !options.category) {
          console.error(chalk.red('❌ Title, content, and category are required in non-interactive mode'));
          process.exit(1);
        }
        
        learningData = {
          title: options.title,
          content: options.content,
          category: options.category,
          tags: options.tags || '',
          projectContext: options.project
        };
      }

      const learningId = await storage.saveLearning({
        title: learningData.title,
        content: learningData.content,
        category: learningData.category as LearningCategory,
        tags: learningData.tags.split(',').map((t: string) => t.trim()).filter(Boolean),
        projectContext: learningData.projectContext
      });

      // Rebuild search index
      const patterns = await storage.getAllPatterns();
      const learnings = await storage.getAllLearnings();
      const search = new SearchEngine();
      await search.rebuildIndex(patterns, learnings);

      console.log(chalk.green(`✅ Learning saved with ID: ${learningId}`));

    } catch (error) {
      console.error(chalk.red('❌ Failed to save learning:'), error);
      process.exit(1);
    }
  });

// Add pattern command
program
  .command('add-pattern')
  .description('Add a new code pattern')
  .option('-n, --name <name>', 'Pattern name')
  .option('-d, --description <description>', 'Pattern description')
  .option('--category <category>', 'Pattern category')
  .option('-c, --code <code>', 'Pattern code')
  .option('--tags <tags>', 'Comma-separated tags')
  .option('--project <project>', 'Source project')
  .option('-i, --interactive', 'Interactive mode')
  .action(async (options) => {
    try {
      const storage = new StorageEngine();
      
      let patternData;
      
      if (options.interactive) {
        patternData = await enquirer.prompt([
          {
            type: 'input',
            name: 'name',
            message: 'Pattern name:',
            initial: options.name
          },
          {
            type: 'input',
            name: 'description',
            message: 'Pattern description:',
            initial: options.description
          },
          {
            type: 'select',
            name: 'category',
            message: 'Category:',
            choices: [
              'widgets',
              'state-management',
              'architecture',
              'integrations',
              'utilities',
              'testing',
              'performance',
              'ui-patterns'
            ],
            initial: options.category
          },
          {
            type: 'input',
            name: 'code',
            message: 'Pattern code:',
            initial: options.code
          },
          {
            type: 'input',
            name: 'tags',
            message: 'Tags (comma-separated):',
            initial: options.tags
          },
          {
            type: 'input',
            name: 'projectSource',
            message: 'Source project (optional):',
            initial: options.project
          }
        ]) as any;
      } else {
        if (!options.name || !options.description || !options.category || !options.code) {
          console.error(chalk.red('❌ Name, description, category, and code are required in non-interactive mode'));
          process.exit(1);
        }
        
        patternData = {
          name: options.name,
          description: options.description,
          category: options.category,
          code: options.code,
          tags: options.tags || '',
          projectSource: options.project
        };
      }

      const patternId = await storage.savePattern({
        name: patternData.name,
        description: patternData.description,
        category: patternData.category as PatternCategory,
        code: patternData.code,
        language: 'dart',
        tags: patternData.tags.split(',').map((t: string) => t.trim()).filter(Boolean),
        projectSource: patternData.projectSource
      });

      // Rebuild search index
      const patterns = await storage.getAllPatterns();
      const learnings = await storage.getAllLearnings();
      const search = new SearchEngine();
      await search.rebuildIndex(patterns, learnings);

      console.log(chalk.green(`✅ Pattern saved with ID: ${patternId}`));

    } catch (error) {
      console.error(chalk.red('❌ Failed to save pattern:'), error);
      process.exit(1);
    }
  });

// Search command
program
  .command('search')
  .description('Search Flutter knowledge')
  .argument('<query>', 'Search query')
  .option('-c, --category <category>', 'Filter by category')
  .option('-t, --tags <tags>', 'Filter by tags (comma-separated)')
  .option('-l, --limit <limit>', 'Maximum results', '10')
  .option('--project <project>', 'Filter by project source')
  .action(async (query, options) => {
    try {
      const search = new SearchEngine();
      
      const searchQuery: SearchQuery = {
        query,
        category: options.category as PatternCategory | LearningCategory,
        tags: options.tags ? options.tags.split(',').map((t: string) => t.trim()) : undefined,
        projectSource: options.project
      };

      const results = await search.search(searchQuery);
      const limitedResults = results.slice(0, parseInt(options.limit));

      console.log(chalk.blue(`🔍 Search results for "${query}":\n`));
      
      if (limitedResults.length === 0) {
        console.log(chalk.yellow('No results found.'));
        return;
      }

      limitedResults.forEach((result, index) => {
        console.log(chalk.cyan(`${index + 1}. ${result.title}`));
        console.log(chalk.gray(`   Type: ${result.type} | Category: ${result.category}`));
        console.log(chalk.gray(`   Score: ${result.relevanceScore.toFixed(1)} | Tags: ${result.tags.join(', ')}`));
        console.log(`   ${result.description}\n`);
      });

      console.log(chalk.green(`Found ${limitedResults.length} of ${results.length} total results`));

    } catch (error) {
      console.error(chalk.red('❌ Search failed:'), error);
      process.exit(1);
    }
  });

// Stats command
program
  .command('stats')
  .description('Show knowledge base statistics')
  .action(async () => {
    try {
      const storage = new StorageEngine();
      const stats = await storage.getStats();

      console.log(chalk.blue('📊 Knowledge Base Statistics:\n'));
      console.log(chalk.cyan('Overview:'));
      console.log(`  Patterns: ${stats.totalPatterns}`);
      console.log(`  Learnings: ${stats.totalLearnings}`);
      console.log(`  Projects: ${stats.totalProjects}`);
      console.log(`  Last Updated: ${new Date(stats.lastUpdated).toLocaleString()}\n`);

      if (Object.keys(stats.categoryCounts).length > 0) {
        console.log(chalk.cyan('Categories:'));
        Object.entries(stats.categoryCounts).forEach(([category, count]) => {
          console.log(`  ${category}: ${count}`);
        });
        console.log();
      }

      if (stats.mostUsedPatterns.length > 0) {
        console.log(chalk.cyan('Most Used Patterns:'));
        stats.mostUsedPatterns.slice(0, 5).forEach((pattern, index) => {
          console.log(`  ${index + 1}. ${pattern.name} (used ${pattern.count} times)`);
        });
      }

    } catch (error) {
      console.error(chalk.red('❌ Failed to get stats:'), error);
      process.exit(1);
    }
  });

// List command
program
  .command('list')
  .description('List patterns or learnings')
  .argument('<type>', 'Type to list: patterns, learnings, or projects')
  .option('-c, --category <category>', 'Filter by category')
  .option('-l, --limit <limit>', 'Maximum results', '20')
  .action(async (type, options) => {
    try {
      const storage = new StorageEngine();

      switch (type) {
        case 'patterns': {
          const patterns = await storage.getAllPatterns();
          const filtered = options.category 
            ? patterns.filter(p => p.category === options.category)
            : patterns;
          const limited = filtered.slice(0, parseInt(options.limit));

          console.log(chalk.blue(`📋 Patterns (${limited.length} of ${filtered.length}):\n`));
          limited.forEach((pattern, index) => {
            console.log(chalk.cyan(`${index + 1}. ${pattern.name}`));
            console.log(chalk.gray(`   Category: ${pattern.category} | Tags: ${pattern.tags.join(', ')}`));
            console.log(chalk.gray(`   Project: ${pattern.projectSource || 'Unknown'} | Used: ${pattern.usageCount} times`));
            console.log(`   ${pattern.description}\n`);
          });
          break;
        }

        case 'learnings': {
          const learnings = await storage.getAllLearnings();
          const filtered = options.category 
            ? learnings.filter(l => l.category === options.category)
            : learnings;
          const limited = filtered.slice(0, parseInt(options.limit));

          console.log(chalk.blue(`📚 Learnings (${limited.length} of ${filtered.length}):\n`));
          limited.forEach((learning, index) => {
            console.log(chalk.cyan(`${index + 1}. ${learning.title}`));
            console.log(chalk.gray(`   Category: ${learning.category} | Tags: ${learning.tags.join(', ')}`));
            console.log(chalk.gray(`   Project: ${learning.projectContext || 'General'} | Added: ${new Date(learning.dateAdded).toLocaleDateString()}`));
            console.log(`   ${learning.content.substring(0, 200)}${learning.content.length > 200 ? '...' : ''}\n`);
          });
          break;
        }

        case 'projects': {
          const projects = await storage.getAllProjectInsights();
          const limited = projects.slice(0, parseInt(options.limit));

          console.log(chalk.blue(`🏗️ Projects (${limited.length}):\n`));
          limited.forEach((project, index) => {
            console.log(chalk.cyan(`${index + 1}. ${project.projectName}`));
            console.log(chalk.gray(`   Path: ${project.projectPath}`));
            console.log(chalk.gray(`   Architecture: ${project.architecture}`));
            console.log(chalk.gray(`   State Management: ${project.stateManagement.join(', ')}`));
            console.log(chalk.gray(`   Analyzed: ${new Date(project.dateAnalyzed).toLocaleDateString()}\n`));
          });
          break;
        }

        default:
          console.error(chalk.red('❌ Invalid type. Use: patterns, learnings, or projects'));
          process.exit(1);
      }

    } catch (error) {
      console.error(chalk.red('❌ Failed to list items:'), error);
      process.exit(1);
    }
  });

// Start MCP server command
program
  .command('server')
  .description('Start the MCP server')
  .action(async () => {
    try {
      console.log(chalk.blue('🚀 Starting Flutter Knowledge MCP Server...\n'));
      
      // Import and start the server - just run the server script directly
      const serverModule = await import('../server.js');
      // The server script runs automatically when imported
      
    } catch (error) {
      console.error(chalk.red('❌ Failed to start server:'), error);
      process.exit(1);
    }
  });

// Parse command line arguments
program.parse();

// If no command provided, show help
if (process.argv.length === 2) {
  program.help();
}