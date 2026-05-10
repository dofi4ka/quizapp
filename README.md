# AI Quiz Practice App

A production-ready AI quiz web app built with Astro, React, Tailwind CSS, and daisyUI.

## Features

- **Topic-based Practice**: Questions are grouped by topics.
- **Coverage Tracking**: Automatically tracks which questions you've mastered (`correct_answers >= incorrect_answers + 3`).
- **Smart Queue**: Prioritizes uncovered questions in a shuffled order.
- **AI Evaluation**: Uses OpenAI to evaluate your free-text answers as `correct`, `partial`, or `incorrect` with helpful feedback.
- **Automatic Sessions**: No sign-up required. Progress is tracked via secure HTTP-only cookies.
- **Backend-only LLM Calls**: Secure architecture where all OpenAI communication happens on the server.
- **Rate Limiting**: Built-in per-session rate limiting to protect the evaluation endpoint.

## Tech Stack

- **Framework**: Astro (SSR mode)
- **UI**: React (Astro Islands)
- **Styling**: Tailwind CSS + daisyUI
- **Database**: Astro DB (libSQL/SQLite)
- **AI**: OpenAI API with Structured Outputs (Zod)
- **Package Manager**: Bun

## Setup Instructions

1. **Install dependencies**
   ```bash
   bun install
   ```

2. **Environment Variables**
   Copy the example env file and add your OpenAI API key:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set `OPENAI_API_KEY`.

3. **Initialize Database**
   The local SQLite database will be created automatically when you start the dev server.

4. **Run Development Server**
   ```bash
   bun run dev
   ```

5. **Open App**
   Visit `http://localhost:4321` in your browser.

## Project Structure

- `src/components/App.tsx`: Main React island containing the UI.
- `src/pages/index.astro`: Main entry point.
- `src/pages/api/`: Backend API routes for topics and answer evaluation.
- `src/lib/`: Core business logic (OpenAI client, rate limiting, coverage math, validation).
- `src/data/topics.ts`: Seed dataset of topics and questions.
- `src/middleware.ts`: Automatic session management via cookies.
- `db/config.ts`: Database schema definition for Astro DB.
