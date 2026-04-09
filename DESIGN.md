# ghost-writer CLI Design Document

## 1. Overview

**ghost-writer** is a CLI wrapper around the Ghost Admin API for an AI agent workflow. It enables pulling posts from Ghost as Markdown files, editing locally, and pushing back to Ghost.

### Use Case

Designed for AI agents that need to:
1. Fetch existing posts from Ghost for analysis or revision
2. Edit posts locally using any Markdown editor
3. Publish updated content back to Ghost

---

## 2. Tech Stack

| Component | Library | Purpose |
|-----------|---------|---------|
| Build Tool | Vite (library mode) | Bundle CLI for distribution |
| CLI Framework | Commander.js | Command-line argument parsing |
| Ghost API | @tryghost/admin-api | Read and write posts |
| Markdown → HTML | marked | Convert MD to HTML for push |
| HTML → Markdown | turndown | Convert HTML to MD for pull |
| Environment | dotenv | Load .env files |

---

## 3. Authentication

### Environment Variables

```bash
GHOST_URL=https://your-ghost-site.com
GHOST_ADMIN_API_KEY=your:admin-key-here
```

The CLI uses a single admin API key for both reading and writing. No separate content API key is required.

### Configuration Loading

- Load `.env` file from project root (if present)
- Environment variables can be set directly in the shell
- No config file mechanism — all settings via environment or CLI flags

---

## 4. Commands

### 4.1 `posts list`

Lists posts from Ghost.

```bash
ghost-writer posts list [--limit <n>]
```

**Arguments:**
| Flag | Type | Default | Description |
|------|------|---------|-------------|
| `--limit` | integer | 15 | Maximum number of posts to return |

**Output:** JSON array of posts
```json
[
  {
    "id": "abc123",
    "title": "My Post",
    "slug": "my-post",
    "status": "published",
    "updated_at": "2024-01-15T10:30:00.000Z"
  }
]
```

**Behavior:**
- Returns most recently updated posts first
- Returns empty array if no posts found

---

### 4.2 `posts get`

Fetches a single post by slug and saves as a Markdown file.

```bash
ghost-writer posts get --slug <slug> --filename <file>
```

**Arguments:**
| Flag | Type | Required | Description |
|------|------|----------|-------------|
| `--slug` | string | Yes | Post slug (URL path segment) |
| `--filename` | string | Yes | Output file path for Markdown |

**Output:** JSON object
```json
{
  "slug": "my-post",
  "title": "My Post",
  "filename": "/path/to/my-post.md",
  "success": true
}
```

**Behavior:**
- Uses Admin API with `?formats=html` to retrieve HTML content
- Converts HTML to Markdown using turndown
- Saves **raw Markdown body only** (no frontmatter)
- Exit with code 1 and stderr message on error

---

### 4.3 `posts push`

Reads a Markdown file and pushes it to Ghost as a post.

```bash
ghost-writer posts push --filename <file> [--slug <slug>]
```

**Arguments:**
| Flag | Type | Required | Description |
|------|------|----------|-------------|
| `--filename` | string | Yes | Markdown file path |
| `--slug` | string | No | Post slug (auto-generated from filename if omitted) |

**Output:** JSON object
```json
{
  "slug": "my-post",
  "url": "https://your-ghost-site.com/my-post",
  "id": "abc123",
  "success": true
}
```

**Behavior:**
- Reads Markdown file, extracts raw body (no frontmatter parsing)
- Converts Markdown to HTML using marked
- Posts to Ghost Admin API with `?source=html`
- Slug auto-generated from filename if not provided:
  - `my-post.md` → slug `my-post`
  - `My Post File.md` → slug `my-post-file`
- Exit with code 1 and stderr message on error

---

## 5. Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| Single admin key only | Simplifies auth setup; no need for separate content and admin keys |
| Admin API for read + write | Using `?formats=html` on read and `?source=html` on write keeps conversion simple |
| No frontmatter | Raw Markdown files are easier for AI agents to parse and edit |
| Slug from filename | Enables AI agents to control naming by choosing filenames |
| JSON output only | Machine-parseable output for agent consumption |
| No interactive prompts | Fully scriptable; AI agents pass all params via CLI |
| Simple error handling | Exit with code and stderr message; no complex error recovery |

---

## 6. File Structure

```
ghost-writer/
├── package.json
├── .env.example          # Template for required env vars
├── src/
│   ├── index.js          # CLI entry point (Commander setup)
│   ├── commands/
│   │   └── posts.js      # posts command group (list, get, push)
│   └── lib/
│       ├── ghost.js      # Ghost API client wrapper
│       └── converters.js # marked/turndown utilities
└── README.md
```

### Responsibilities

| File | Purpose |
|------|---------|
| `src/index.js` | Parse CLI args, register command groups, execute |
| `src/commands/posts.js` | Implement `posts list`, `posts get`, `posts push` |
| `src/lib/ghost.js` | Initialize Ghost API client, export CRUD methods |
| `src/lib/converters.js` | Export `htmlToMd()` and `mdToHtml()` functions |

---

## 7. Dependencies

```json
{
  "commander": "^12.0.0",
  "@tryghost/admin-api": "^0.11.0",
  "marked": "^12.0.0",
  "turndown": "^7.1.0",
  "dotenv": "^16.4.0"
}
```

---

## 8. Error Handling

All commands follow the same error contract:

| Scenario | Exit Code | Output |
|----------|-----------|--------|
| Success | 0 | JSON result to stdout |
| Missing required arg | 1 | Error message to stderr |
| File not found | 1 | Error message to stderr |
| Ghost API error | 1 | Error message to stderr |
| Network error | 1 | Error message to stderr |

---

## 9. Implementation Notes

### Ghost API Initialization

```javascript
const GhostAPI = require('@tryghost/admin-api');

const ghost = new GhostAPI({
  url: process.env.GHOST_URL,
  key: process.env.GHOST_ADMIN_API_KEY,
  version: 'v5.0'
});
```

### HTML to Markdown (pull)

```javascript
const TurndownService = require('turndown');

const td = new TurndownService();
const markdown = td.turndown(htmlContent);
```

### Markdown to HTML (push)

```javascript
const { marked } = require('marked');

const html = marked(markdown);
```

### Slug Generation

When auto-generating slugs from filenames:
1. Strip file extension (`.md`)
2. Convert to lowercase
3. Replace spaces with hyphens
4. Remove any characters that are not alphanumeric or hyphens
