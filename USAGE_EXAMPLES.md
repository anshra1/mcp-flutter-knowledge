# Flutter Knowledge MCP Server - Usage Examples

This document shows real examples of how to use the Flutter Knowledge MCP Server that was just created and tested with your current project.

## 🎯 What Was Accomplished

Your MCP server successfully:
- ✅ Analyzed your Flutter project structure 
- ✅ Extracted 6 patterns automatically (Clean Architecture, BLoC, Cubit, Repository, DI, Form patterns)
- ✅ Stored 3 manual learning entries
- ✅ Built a searchable knowledge base
- ✅ Created a fully functional CLI
- ✅ Prepared for Claude integration

## 📊 Current Knowledge Base Status

```
Overview:
  Patterns: 7
  Learnings: 3  
  Projects: 1
  Categories: 6 (architecture, state-management, widgets, best-practices, debugging, insights)
```

## 🚀 Quick Start Examples

### 1. Extract Knowledge from Your Project
```bash
cd mcp-flutter-knowledge
node dist/tools/cli.js extract "/path/to/your/flutter/project" --verbose
```

**What it extracted from your current project:**
- Clean Architecture Pattern (3 layers: data/domain/presentation)
- BLoC and Cubit state management patterns  
- Repository pattern implementation
- Dependency injection with GetIt
- Form widget patterns
- Custom widget implementations

### 2. Search Your Knowledge
```bash
# Search for state management patterns
node dist/tools/cli.js search "bloc"

# Results: BLoC Pattern, Cubit Pattern, Clean Architecture Pattern

# Search for debugging solutions  
node dist/tools/cli.js search "memory leak"

# Results: StreamBuilder memory leak prevention tips
```

### 3. Add Learning from Experience
```bash
# Add a debugging insight
node dist/tools/cli.js add-learning \
  --title "Memory Leaks in StreamBuilder" \
  --content "Always dispose StreamControllers in dispose() method..." \
  --category "debugging" \
  --tags "streams,memory-leak,lifecycle"

# Add best practices
node dist/tools/cli.js add-learning \
  --title "Flutter Widget Key Best Practices" \
  --content "Use keys when widget order can change..." \
  --category "best-practices" \
  --tags "keys,widgets,state-management"
```

### 4. Add Code Patterns
```bash
# Add a reusable widget pattern
node dist/tools/cli.js add-pattern \
  --name "Custom Loading Button" \
  --description "Button with loading indicator" \
  --category "widgets" \
  --code "class LoadingButton extends StatelessWidget { ... }" \
  --tags "button,loading,async,reusable"
```

## 🤖 Claude Integration

### Setup in Claude Desktop
```json
{
  "mcpServers": {
    "flutter-knowledge": {
      "command": "node",
      "args": ["/home/ansh/Studio Projects/Clone/context_for_ai/mcp-flutter-knowledge/dist/server.js"]
    }
  }
}
```

### Use with Claude
Once configured, you can ask Claude:

**"Search my Flutter knowledge for navigation patterns"**
- Claude will use `search_flutter_knowledge` tool
- Returns patterns and learnings about navigation

**"Add this widget pattern to my knowledge base"**
- Claude will use `add_flutter_pattern` tool  
- Saves the pattern for future reference

**"What similar patterns do I have to this BLoC implementation?"**
- Claude will use `find_similar_patterns` tool
- Shows related state management patterns

## 📖 Real Examples from Your Project

### Extracted Patterns

1. **Clean Architecture Pattern** (architecture)
   - Detected data/domain/presentation layers
   - Repository pattern with 4 repositories
   - Entity models and use cases
   - Confidence: 90%

2. **BLoC State Management** (state-management)  
   - Found 4 BLoCs: FileExplorerCubit, SettingsCubit, WorkspaceCubit, ThemeCubit
   - Event/State pattern implementation
   - Flutter BLoC dependency detected

3. **Custom Widget Patterns** (widgets)
   - Form widgets with validation
   - File tree widgets with selection
   - Settings form components

### Learning Examples

1. **BlocBuilder vs BlocConsumer** (insights)
   - When to use each widget type
   - Performance considerations
   - Use cases and examples

2. **Memory Management** (debugging)
   - StreamBuilder memory leak prevention
   - Lifecycle management best practices
   - Common pitfalls and solutions

3. **Widget Keys** (best-practices)
   - When and how to use keys
   - Different key types and use cases
   - Performance implications

## 🔄 Workflow Examples

### Daily Development Workflow

1. **Morning**: Search for relevant patterns
   ```bash
   node dist/tools/cli.js search "authentication"
   node dist/tools/cli.js search "api client"
   ```

2. **During Development**: Add learnings as you solve problems
   ```bash
   node dist/tools/cli.js add-learning -i
   # Interactive mode for quick entry
   ```

3. **End of Day**: Extract patterns from today's work
   ```bash
   node dist/tools/cli.js extract ./current-project --categories widgets,utilities
   ```

### Project Retrospective

```bash
# Extract all patterns from completed project
node dist/tools/cli.js extract ~/projects/my-flutter-app

# Add project-specific learnings
node dist/tools/cli.js add-learning \
  --title "Project X Architecture Decisions" \
  --content "Chose Clean Architecture because..." \
  --category "project-notes" \
  --project "my-flutter-app"

# Review knowledge growth
node dist/tools/cli.js stats
node dist/tools/cli.js list learnings --category project-notes
```

## 🎯 Advanced Use Cases

### Cross-Project Pattern Analysis
```bash
# Compare patterns across projects
node dist/tools/cli.js search "repository pattern" --project project-a
node dist/tools/cli.js search "repository pattern" --project project-b

# Find similar implementations
node dist/tools/cli.js find-similar <pattern-id>
```

### Knowledge Curation
```bash
# List all patterns by category
node dist/tools/cli.js list patterns --category state-management
node dist/tools/cli.js list patterns --category widgets

# Review and organize learnings
node dist/tools/cli.js list learnings --category debugging
node dist/tools/cli.js list learnings --category best-practices
```

### Team Knowledge Sharing
```bash
# Export patterns for team sharing
# (Future enhancement: export functionality)

# Search for onboarding-relevant knowledge
node dist/tools/cli.js search "architecture" --category architecture
node dist/tools/cli.js search "getting started" --tags onboarding
```

## 📈 Knowledge Growth Over Time

Your knowledge base will grow organically:

1. **Week 1**: Extract patterns from current project (7 patterns)
2. **Month 1**: Add 20+ learnings from daily development  
3. **Month 3**: Accumulate patterns from 5+ projects
4. **Month 6**: Build comprehensive Flutter expertise database
5. **Year 1**: Become your personalized Flutter AI assistant

## 🎉 Success Metrics

Track your knowledge growth:
```bash
node dist/tools/cli.js stats
```

Monitor:
- **Pattern Count**: Growing library of reusable code
- **Learning Count**: Accumulated debugging solutions and insights  
- **Project Count**: Cross-project pattern recognition
- **Search Usage**: How often you reference your knowledge
- **Pattern Usage**: Which patterns you reuse most

---

**Your Flutter knowledge empire starts here!** 🚀

Every bug you solve, every pattern you create, every insight you gain - now captured and searchable forever.