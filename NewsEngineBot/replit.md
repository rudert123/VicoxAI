# AI Learning Bot - 24/7 Autonomous Intelligence

## Overview

A comprehensive web-based AI learning bot that continuously scrapes news from multiple sources (BBC News, Reuters, TechCrunch), learns from the content using OpenAI's GPT-5, and provides an interactive REST API for querying learned knowledge. The system operates 24/7 with auto-restart capabilities, flexible scheduling, and automatic GitHub backups.

## Recent Changes

- **2025-10-26**: Implemented SQLite persistence and enhanced WebSocket real-time updates
  - Replaced in-memory storage with SQLite using better-sqlite3
  - All data now persists across restarts (knowledge, settings, jobs, logs)
  - Enhanced WebSocket to broadcast log events in real-time, not just stats
  - User-provided API keys and settings now survive server restarts
  - Verified 24/7 operational capability with persistent state

- **2025-10-26**: Initial implementation of full-stack AI learning bot
  - Completed frontend dashboard with real-time stats, console, scheduler, knowledge base, logs, and settings
  - Implemented backend with web scraping, OpenAI learning, GitHub backup, and WebSocket support
  - Added comprehensive logging and error handling
  - Integrated flexible scheduling system (5 seconds to daily intervals)

## User Preferences

- Users configure their own API credentials through the Settings interface
- No hardcoded API keys - all credentials are user-provided
- Supports both OpenAI and custom database configurations
- Prefers SQLite local storage with GitHub backup over cloud databases

## Project Architecture

### Tech Stack

**Frontend:**
- React with TypeScript
- Wouter for routing
- TanStack Query for data fetching
- shadcn/ui components with Tailwind CSS
- WebSocket for real-time updates
- Dark/light theme support

**Backend:**
- Express.js REST API
- WebSocket Server (ws)
- Node-cron for scheduling
- Axios + Cheerio for web scraping
- OpenAI GPT-5 for AI learning
- Winston for logging
- Octokit for GitHub integration
- In-memory storage (SQLite-compatible schema)

### Key Features

1. **Multi-Source Web Scraping**
   - BBC News, Reuters, TechCrunch
   - User-Agent rotation to avoid blocking
   - Fallback system: Direct scraping → RSS feeds → Static data
   - Configurable intervals: 5sec, 1min, 5min, 30min, 1hour, daily

2. **AI Learning Engine**
   - Uses OpenAI GPT-5 for content analysis
   - Extracts summaries, topics, and insights
   - Continuous learning from scraped articles
   - Deduplication to avoid redundant learning

3. **REST API Endpoints**
   - `/api/ask` - Chat with the bot (supports "hai" greeting)
   - `/api/knowledge` - Query knowledge base
   - `/api/stats` - Get real-time system statistics
   - `/api/schedule` - Configure scraping schedules
   - `/api/settings` - Manage API keys and configuration
   - `/api/logs` - View activity logs
   - `/api/backup` - Trigger manual GitHub backup
   - `/api/scrape/:source` - Manual scraping trigger

4. **Real-Time Updates**
   - WebSocket connection on `/ws`
   - Live stats broadcasting every 5 seconds
   - Automatic reconnection on disconnect
   - Status indicators for all scraping sources

5. **Settings & Configuration**
   - OpenAI API key input
   - GitHub repository configuration for backups
   - Auto-backup toggle
   - All credentials masked in UI for security

6. **Activity Logging**
   - Comprehensive logging (INFO, WARNING, ERROR, SUCCESS levels)
   - Filterable by log level
   - Downloadable log files
   - Persistent storage of last 1000 logs

7. **Knowledge Base Management**
   - Search and filter by source
   - Expandable article cards
   - Links to original sources
   - Topic categorization
   - AI-generated summaries

## File Structure

### Frontend (`client/src/`)
- `pages/` - All application pages
  - `dashboard.tsx` - Real-time stats and monitoring
  - `console.tsx` - Chat interface with bot
  - `scheduler.tsx` - Scraping schedule configuration
  - `knowledge.tsx` - Knowledge base browser
  - `logs.tsx` - Activity log viewer
  - `settings.tsx` - Configuration and API key management
- `components/` - Reusable UI components
  - `app-sidebar.tsx` - Navigation sidebar
  - `theme-toggle.tsx` - Dark/light mode switcher
  - `websocket-provider.tsx` - WebSocket connection manager
  - `ui/` - shadcn/ui components
- `hooks/` - Custom React hooks
  - `use-websocket.ts` - WebSocket connection hook

### Backend (`server/`)
- `routes.ts` - API endpoints and WebSocket server with real-time broadcasting
- `storage.ts` - SQLite storage implementation (SqliteStorage class)
- `db/` - Database layer
  - `sqlite.ts` - SQLite database initialization and schema
- `services/` - Business logic services
  - `logger.ts` - Logging service with DB persistence and WebSocket broadcasting
  - `openai.ts` - OpenAI GPT-5 integration
  - `scraper.ts` - Web scraping engine with fallbacks
  - `github.ts` - GitHub backup service
  - `scheduler.ts` - Cron-based job scheduler

### Shared (`shared/`)
- `schema.ts` - TypeScript types and Drizzle schemas for data models

## Data Models

1. **Knowledge** - Scraped and learned content
   - title, content, source, sourceUrl
   - topic, summary (AI-generated)
   - learningData (JSON insights)
   - scrapedAt timestamp

2. **ScrapingJob** - Scheduled scraping tasks
   - source (bbc, reuters, techcrunch)
   - status (active, idle, error, learning)
   - interval, enabled
   - articleCount, errorCount
   - lastRun, nextRun

3. **Setting** - User configurations
   - key-value pairs for API keys, GitHub credentials, etc.

4. **ActivityLog** - System activity tracking
   - level (INFO, WARNING, ERROR, SUCCESS)
   - message, source, metadata
   - timestamp

## Running the Application

The application runs via the "Start application" workflow which executes `npm run dev`:
- Starts Express backend on port 5000
- Starts Vite dev server for frontend
- Automatically restarts on file changes

## Environment Configuration

Users must configure the following through the Settings UI:
- `OPENAI_API_KEY` - OpenAI API key for learning
- `GITHUB_OWNER` - GitHub username for backups
- `GITHUB_REPO` - Repository name for backups
- `GITHUB_TOKEN` - Personal access token for GitHub

## 24/7 Operation

The system is designed for continuous operation:
- Scheduler runs in background with configurable intervals
- Auto-restart on errors (scheduler checks every 10 seconds)
- WebSocket automatic reconnection
- Comprehensive error logging for debugging
- Fallback mechanisms for all external dependencies

## Design System

Follows Linear + Material Design-inspired patterns:
- Primary color: `hsl(217 91% 60%)` - Professional blue
- Consistent spacing: 4px, 8px, 12px, 16px
- Inter font for UI, JetBrains Mono for code/logs
- Dark mode support with smooth transitions
- Elevation-based hover/active states

## Development Notes

- Uses SQLite database (better-sqlite3) for persistent storage
- Database file: `ai-bot.db` in project root
- All data persists across server restarts
- GitHub backup creates daily JSON snapshots
- WebSocket broadcasts stats every 5 seconds AND log events in real-time
- Scheduler checks for job updates every 10 seconds
- Logs limited to last 1000 entries to prevent database bloat
- Database uses WAL mode for better concurrency

## Security Considerations

- All API keys masked in UI with show/hide toggle
- No API key authentication on endpoints (add if needed for production)
- CORS enabled for development
- User-provided credentials not stored in code
- GitHub token requires repo write permissions

## Future Enhancements

- Anthropic AI as alternative to OpenAI
- Advanced knowledge graph visualization
- Webhook notifications for critical events
- Knowledge export (JSON, CSV, Markdown)
- API rate limiting and authentication
- PostgreSQL database for production
- Docker deployment support
