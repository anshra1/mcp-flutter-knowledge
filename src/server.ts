#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { StorageEngine } from './knowledge-manager/storage-engine.js';
import { SearchEngine } from './knowledge-manager/search-index.js';
import { 
  FlutterPattern, 
  FlutterLearning, 
  SearchQuery,
  PatternCategory,
  LearningCategory 
} from './knowledge-manager/knowledge-types.js';

class FlutterKnowledgeServer {
  private server: Server;
  private storage: StorageEngine;
  private search: SearchEngine;

  constructor() {
    this.server = new Server(
      {
        name: 'flutter-knowledge-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          resources: {},
          tools: {},
        },
      }
    );

    this.storage = new StorageEngine();
    this.search = new SearchEngine();
    
    this.setupToolHandlers();
    this.setupResourceHandlers();
  }

  private setupToolHandlers(): void {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'search_flutter_knowledge',
            description: 'Search through accumulated Flutter knowledge including patterns, learnings, and insights',
            inputSchema: {
              type: 'object',
              properties: {
                query: {
                  type: 'string',
                  description: 'Search query for Flutter knowledge'
                },
                category: {
                  type: 'string',
                  enum: ['widgets', 'state-management', 'architecture', 'integrations', 'utilities', 'testing', 'performance', 'ui-patterns', 'debugging', 'insights', 'best-practices', 'gotchas', 'optimization', 'project-notes', 'library-reviews'],
                  description: 'Optional category filter'
                },
                tags: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Optional tags to filter by'
                },
                limit: {
                  type: 'number',
                  description: 'Maximum number of results (default: 10)',
                  default: 10
                }
              },
              required: ['query']
            }
          },
          {
            name: 'add_flutter_pattern',
            description: 'Add a new Flutter code pattern to the knowledge base',
            inputSchema: {
              type: 'object',
              properties: {
                name: {
                  type: 'string',
                  description: 'Name of the pattern'
                },
                description: {
                  type: 'string',
                  description: 'Description of what the pattern does'
                },
                category: {
                  type: 'string',
                  enum: ['widgets', 'state-management', 'architecture', 'integrations', 'utilities', 'testing', 'performance', 'ui-patterns'],
                  description: 'Category of the pattern'
                },
                code: {
                  type: 'string',
                  description: 'The actual code for the pattern'
                },
                language: {
                  type: 'string',
                  enum: ['dart', 'yaml', 'json'],
                  description: 'Programming language of the code',
                  default: 'dart'
                },
                tags: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Tags for categorizing and searching'
                },
                projectSource: {
                  type: 'string',
                  description: 'Optional source project name'
                },
                dependencies: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Required dependencies for this pattern'
                }
              },
              required: ['name', 'description', 'category', 'code', 'tags']
            }
          },
          {
            name: 'add_flutter_learning',
            description: 'Add a new learning or insight to the knowledge base',
            inputSchema: {
              type: 'object',
              properties: {
                title: {
                  type: 'string',
                  description: 'Title of the learning'
                },
                content: {
                  type: 'string',
                  description: 'Detailed content of the learning'
                },
                category: {
                  type: 'string',
                  enum: ['debugging', 'insights', 'best-practices', 'gotchas', 'optimization', 'project-notes', 'library-reviews'],
                  description: 'Category of the learning'
                },
                tags: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Tags for categorizing and searching'
                },
                projectContext: {
                  type: 'string',
                  description: 'Optional project context where this was learned'
                }
              },
              required: ['title', 'content', 'category', 'tags']
            }
          },
          {
            name: 'find_similar_patterns',
            description: 'Find patterns similar to a given pattern ID',
            inputSchema: {
              type: 'object',
              properties: {
                patternId: {
                  type: 'string',
                  description: 'ID of the pattern to find similarities for'
                },
                limit: {
                  type: 'number',
                  description: 'Maximum number of similar patterns to return',
                  default: 5
                }
              },
              required: ['patternId']
            }
          },
          {
            name: 'get_knowledge_stats',
            description: 'Get statistics about the knowledge base',
            inputSchema: {
              type: 'object',
              properties: {}
            }
          },
          {
            name: 'suggest_tags',
            description: 'Get tag suggestions based on input',
            inputSchema: {
              type: 'object',
              properties: {
                input: {
                  type: 'string',
                  description: 'Partial tag input to get suggestions for'
                }
              },
              required: ['input']
            }
          },
          {
            name: 'update_pattern_usage',
            description: 'Increment usage count for a pattern',
            inputSchema: {
              type: 'object',
              properties: {
                patternId: {
                  type: 'string',
                  description: 'ID of the pattern that was used'
                }
              },
              required: ['patternId']
            }
          }
        ]
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'search_flutter_knowledge':
            return await this.handleSearch(args as any);
          
          case 'add_flutter_pattern':
            return await this.handleAddPattern(args as any);
          
          case 'add_flutter_learning':
            return await this.handleAddLearning(args as any);
          
          case 'find_similar_patterns':
            return await this.handleFindSimilar(args as any);
          
          case 'get_knowledge_stats':
            return await this.handleGetStats();
          
          case 'suggest_tags':
            return await this.handleSuggestTags(args as any);
          
          case 'update_pattern_usage':
            return await this.handleUpdateUsage(args as any);
          
          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ]
        };
      }
    });
  }

  private setupResourceHandlers(): void {
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => {
      return {
        resources: [
          {
            uri: 'flutter-knowledge://patterns',
            mimeType: 'application/json',
            name: 'Flutter Patterns',
            description: 'All stored Flutter code patterns'
          },
          {
            uri: 'flutter-knowledge://learnings',
            mimeType: 'application/json', 
            name: 'Flutter Learnings',
            description: 'All stored Flutter learnings and insights'
          },
          {
            uri: 'flutter-knowledge://stats',
            mimeType: 'application/json',
            name: 'Knowledge Base Statistics',
            description: 'Statistics about the knowledge base'
          }
        ]
      };
    });

    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      const { uri } = request.params;

      try {
        switch (uri) {
          case 'flutter-knowledge://patterns':
            const patterns = await this.storage.getAllPatterns();
            return {
              contents: [
                {
                  uri,
                  mimeType: 'application/json',
                  text: JSON.stringify(patterns, null, 2)
                }
              ]
            };

          case 'flutter-knowledge://learnings':
            const learnings = await this.storage.getAllLearnings();
            return {
              contents: [
                {
                  uri,
                  mimeType: 'application/json',
                  text: JSON.stringify(learnings, null, 2)
                }
              ]
            };

          case 'flutter-knowledge://stats':
            const stats = await this.storage.getStats();
            return {
              contents: [
                {
                  uri,
                  mimeType: 'application/json',
                  text: JSON.stringify(stats, null, 2)
                }
              ]
            };

          default:
            throw new Error(`Unknown resource: ${uri}`);
        }
      } catch (error) {
        throw new Error(`Failed to read resource ${uri}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    });
  }

  private async handleSearch(args: {
    query: string;
    category?: string;
    tags?: string[];
    limit?: number;
  }) {
    const searchQuery: SearchQuery = {
      query: args.query,
      category: args.category as PatternCategory | LearningCategory,
      tags: args.tags
    };

    const results = await this.search.search(searchQuery);
    const limitedResults = results.slice(0, args.limit || 10);

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            query: args.query,
            resultsCount: limitedResults.length,
            results: limitedResults
          }, null, 2)
        }
      ]
    };
  }

  private async handleAddPattern(args: {
    name: string;
    description: string;
    category: PatternCategory;
    code: string;
    language?: 'dart' | 'yaml' | 'json';
    tags: string[];
    projectSource?: string;
    dependencies?: string[];
  }) {
    const patternId = await this.storage.savePattern({
      name: args.name,
      description: args.description,
      category: args.category,
      code: args.code,
      language: args.language || 'dart',
      tags: args.tags,
      projectSource: args.projectSource,
      dependencies: args.dependencies || []
    });

    // Rebuild search index
    const patterns = await this.storage.getAllPatterns();
    const learnings = await this.storage.getAllLearnings();
    await this.search.rebuildIndex(patterns, learnings);

    return {
      content: [
        {
          type: 'text',
          text: `Flutter pattern "${args.name}" added successfully with ID: ${patternId}`
        }
      ]
    };
  }

  private async handleAddLearning(args: {
    title: string;
    content: string;
    category: LearningCategory;
    tags: string[];
    projectContext?: string;
  }) {
    const learningId = await this.storage.saveLearning({
      title: args.title,
      content: args.content,
      category: args.category,
      tags: args.tags,
      projectContext: args.projectContext
    });

    // Rebuild search index
    const patterns = await this.storage.getAllPatterns();
    const learnings = await this.storage.getAllLearnings();
    await this.search.rebuildIndex(patterns, learnings);

    return {
      content: [
        {
          type: 'text',
          text: `Flutter learning "${args.title}" added successfully with ID: ${learningId}`
        }
      ]
    };
  }

  private async handleFindSimilar(args: { patternId: string; limit?: number }) {
    const similarPatterns = await this.search.findSimilarPatterns(args.patternId, args.limit || 5);

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            patternId: args.patternId,
            similarPatterns
          }, null, 2)
        }
      ]
    };
  }

  private async handleGetStats() {
    const stats = await this.storage.getStats();

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(stats, null, 2)
        }
      ]
    };
  }

  private async handleSuggestTags(args: { input: string }) {
    const suggestions = await this.search.suggestTags(args.input);

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            input: args.input,
            suggestions
          }, null, 2)
        }
      ]
    };
  }

  private async handleUpdateUsage(args: { patternId: string }) {
    const pattern = await this.storage.getPattern(args.patternId);
    if (!pattern) {
      throw new Error(`Pattern with ID ${args.patternId} not found`);
    }

    await this.storage.updatePattern(args.patternId, {
      usageCount: pattern.usageCount + 1
    });

    return {
      content: [
        {
          type: 'text',
          text: `Usage count updated for pattern: ${pattern.name}`
        }
      ]
    };
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Flutter Knowledge MCP Server running on stdio');
  }
}

const server = new FlutterKnowledgeServer();
server.run().catch(console.error);