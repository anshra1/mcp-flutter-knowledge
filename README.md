# Flutter Knowledge MCP Server

A Model Context Protocol (MCP) server for accumulating and managing Flutter development knowledge across all your projects. This tool helps you build a personal knowledge base of patterns, learnings, and insights that grows with every Flutter project you work on.

## Features

- 🧠 **Cross-Project Knowledge**: Accumulate knowledge from all your Flutter projects
- 🔍 **Pattern Detection**: Automatically detect and extract useful Flutter patterns
- 📚 **Learning Management**: Store and organize your development insights
- 🔎 **Smart Search**: Find relevant patterns and solutions quickly
- 🤖 **MCP Integration**: Works with Claude and other AI assistants
- 📊 **Project Analysis**: Analyze project structure and architecture patterns
- 🏗️ **Architecture Detection**: Recognize Clean Architecture, MVVM, MVC patterns
- 🔄 **State Management**: Track BLoC, Cubit, Provider, and other patterns

## Installation

```bash
cd mcp-flutter-knowledge
npm install
npm run build
```

## Quick Start

### 1. Extract Knowledge from Current Project

```bash
# Extract patterns from current Flutter project
npm run extract-project

# Or specify a project path
node dist/tools/cli.js extract /path/to/flutter/project
```

### 2. Add Manual Learning

```bash
# Interactive mode
node dist/tools/cli.js add-learning -i

# Direct input
node dist/tools/cli.js add-learning \
  --title "BlocBuilder Optimization" \
  --content "Use BlocBuilder instead of BlocConsumer when you only need to listen to state changes" \
  --category "insights" \
  --tags "bloc,optimization,performance"
```

### 3. Search Knowledge

```bash
# Search for patterns and learnings
node dist/tools/cli.js search "navigation"
node dist/tools/cli.js search "bloc pattern" --category state-management
```

### 4. Start MCP Server

```bash
# Start the MCP server for Claude integration
npm start
```

## CLI Commands

### Extract Project Patterns

```bash
# Extract from current directory
flutter-knowledge extract

# Extract from specific path
flutter-knowledge extract /path/to/project

# Extract with options
flutter-knowledge extract --confidence 0.7 --categories widgets,state-management --verbose
```

### Manage Knowledge

```bash
# Add learning
flutter-knowledge add-learning -i

# Add pattern
flutter-knowledge add-pattern -i

# Search knowledge
flutter-knowledge search "custom widget"

# List items
flutter-knowledge list patterns
flutter-knowledge list learnings
flutter-knowledge list projects

# View statistics
flutter-knowledge stats
```

## MCP Integration

### Configure with Claude Desktop

Add to your Claude Desktop MCP configuration:

```json
{
  "mcpServers": {
    "flutter-knowledge": {
      "command": "node",
      "args": ["/path/to/mcp-flutter-knowledge/dist/server.js"]
    }
  }
}
```

### Available MCP Tools

- `search_flutter_knowledge` - Search patterns and learnings
- `add_flutter_pattern` - Add new code patterns
- `add_flutter_learning` - Add new insights
- `find_similar_patterns` - Find related patterns
- `get_knowledge_stats` - View knowledge base statistics
- `suggest_tags` - Get tag suggestions

## Knowledge Categories

### Pattern Categories
- **widgets**: Custom widgets and UI components
- **state-management**: BLoC, Cubit, Provider patterns
- **architecture**: Clean Architecture, MVVM, MVC
- **integrations**: API clients, database connections
- **utilities**: Helper functions and extensions
- **testing**: Test patterns and utilities
- **performance**: Optimization techniques
- **ui-patterns**: UI/UX design patterns

### Learning Categories
- **debugging**: Problem-solving techniques
- **insights**: Development insights and tips
- **best-practices**: Recommended approaches
- **gotchas**: Common pitfalls and solutions
- **optimization**: Performance improvements
- **project-notes**: Project-specific learnings
- **library-reviews**: Third-party package evaluations

## Project Structure

```
mcp-flutter-knowledge/
├── src/
│   ├── server.ts                    # Main MCP server
│   ├── knowledge-manager/           # Knowledge storage and search
│   ├── extractors/                  # Code analysis and pattern detection
│   └── tools/                       # CLI tools and utilities
├── knowledge-base/                  # Stored knowledge (auto-generated)
│   ├── patterns/                    # Code patterns by category
│   ├── learnings/                   # Insights and learnings
│   ├── snippets/                    # Reusable code snippets
│   └── metadata/                    # Search index and statistics
└── dist/                           # Compiled JavaScript
```

## Usage Examples

### Scenario 1: Starting a New Project

```bash
# Search for similar patterns from previous projects
flutter-knowledge search "authentication flow"
flutter-knowledge search "api client setup"

# Extract patterns from your best reference project
flutter-knowledge extract ~/projects/my-best-flutter-app
```

### Scenario 2: Learning from a Problem

```bash
# Document a debugging solution
flutter-knowledge add-learning -i
# Title: "Memory Leak in StreamBuilder"
# Content: "Always dispose stream controllers in dispose() method..."
# Category: debugging
# Tags: streams, memory-leak, lifecycle
```

### Scenario 3: Sharing Patterns with Claude

```bash
# Start MCP server
npm start

# In Claude, you can now:
# "Search my Flutter knowledge for navigation patterns"
# "Add this widget pattern to my knowledge base"
# "Find similar patterns to this BLoC implementation"
```

## Advanced Features

### Pattern Detection

The system automatically detects:
- Custom widgets with reusable potential
- BLoC/Cubit state management patterns
- Repository and Clean Architecture patterns
- API integration patterns
- Form and validation patterns
- Navigation patterns
- Performance optimization techniques

### Search and Discovery

- **Semantic Search**: Find patterns by description or functionality
- **Tag-based Filtering**: Filter by technology, category, or project
- **Similarity Detection**: Find related patterns automatically
- **Usage Tracking**: See which patterns you use most often

### Knowledge Evolution

- **Cross-Project Insights**: Learn from patterns across all projects
- **Confidence Scoring**: Patterns are rated by usefulness and reusability
- **Relationship Mapping**: Understand how patterns relate to each other
- **Usage Analytics**: Track which knowledge is most valuable

## Configuration

### Environment Variables

- `KNOWLEDGE_BASE_PATH`: Custom path for knowledge storage
- `MIN_PATTERN_CONFIDENCE`: Minimum confidence for pattern extraction (0-1)
- `AUTO_EXTRACT_ON_SAVE`: Automatically extract patterns when files change

### Project-Specific Configuration

Create `.flutter-knowledge.json` in your project root:

```json
{
  "autoExtract": true,
  "categories": ["widgets", "state-management"],
  "minConfidence": 0.6,
  "excludePaths": ["build/", "test/"],
  "customTags": ["my-project-specific-tag"]
}
```

## Contributing

This is a personal knowledge management tool, but you can extend it by:

1. Adding new pattern detectors
2. Improving the search algorithm
3. Creating additional MCP tools
4. Enhancing the CLI interface

## License

MIT License - Use this tool to build your own Flutter expertise!

---

**Start building your Flutter knowledge empire today!** 🚀

Every project teaches you something new - now you can capture and reuse that knowledge across all your future Flutter development.