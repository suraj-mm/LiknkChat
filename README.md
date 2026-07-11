# LinkChat

**Cross-LLM Conversation Continuity Extension**
## Project Overview

LinkChat is a Chrome browser extension designed to enable seamless conversation continuity across multiple Large Language Model (LLM) platforms, including ChatGPT, Claude, Gemini, and Perplexity.
The extension allows users to extract an active conversation from one platform, generate a structured summary, preserve important context, and continue the same discussion on another LLM without manually copying large amounts of chat history.

### Problem Statement
Users frequently switch between different AI platforms to leverage their unique strengths. However, this often results in:
* Loss of conversation history
* Loss of reasoning context
* Repetitive prompt creation
* Reduced productivity
LinkChat solves this problem by automatically preserving, summarizing, and transferring conversation context between LLMs.


# 2. Key Features
### Conversation Extraction
* Automatically detects the active LLM platform.
* Extracts conversation messages directly from the page.
### Intelligent Summarization
* Identifies:

  * Goals
  * Decisions
  * Tasks
  * Important facts
  * Creates a concise context summary.
### Cross-Platform Continuity
* Transfer conversations between:
  * ChatGPT
  * Claude
  * Gemini
  * Perplexity
### Continuity Prompt Generation
* Generates structured prompts for the target LLM.
* Maintains conversation flow and context.
### Local Data Storage
* Stores conversations in IndexedDB.
* No backend server required.
### Floating Overlay UI

* Draggable interface available on supported LLM websites.
* Non-intrusive and lightweight.

# 3. System Architecture
## Core Components
### Background Layer
Responsible for:
* Message handling
* Data persistence
* Cross-platform navigation

### Content Layer
Responsible for:
* Platform detection
* DOM extraction
* Overlay rendering

### Extractor Layer
Platform-specific conversation parsers:
* ChatGPT Extractor
* Claude Extractor
* Gemini Extractor
* Perplexity Extractor

### Continuity Engine
Responsible for:
* Context analysis
* Goal extraction
* Task extraction
* Prompt generation

### Storage Layer
Built using Dexie.js and IndexedDB.
Stores:
* Chats
* Tasks
* Goals
* Facts
### Navigation Layer

Handles movement between supported LLM platforms.

# 4. Workflow
### Step 1
User opens an LLM platform.
### Step 2
LinkChat detects the active platform.
### Step 3
Conversation messages are extracted.
### Step 4
Conversation data is stored locally.
### Step 5
Continuity Engine generates:
* Summary
* Goals
* Decisions
* Tasks
* Context Prompt
### Step 6
User selects another LLM platform.
### Step 7
LinkChat opens the selected platform and injects the generated context prompt.
### Step 8
Conversation continues without losing context.

# 5. Technology Stack
### Frontend
* React 19
* Tailwind CSS
### Language
* TypeScript
### Build System
* Vite
* CRXJS Vite Plugin
### State Management
* Zustand
### Storage
* IndexedDB
* Dexie.js

### Browser Extension Framework
* Chrome Manifest V3
  
# 7. Core Modules
### Extractors
Responsible for extracting conversations from supported platforms.

### Continuity Engine
Responsible for:
* Summarization
* Goal extraction
* Task extraction
* Prompt generation

### Storage Engine
Responsible for:
* Local persistence
* Fast retrieval
* Conversation indexing

### Overlay Interface
Responsible for:
* User interaction
* Summary display
* Prompt generation
* Navigation controls

### Side Panel
Provides:
* Conversation history
* Detailed summaries
* Prompt management
* Conversation deletion

---

# 8. Installation
## Prerequisites
* Node.js 16+
* npm
* Google Chrome

## Setup

```bash
git clone https://github.com/suraj-mm/LiknkChat
cd LiknkChat
npm install
npm run dev
```

### Load Extension
1. Open Chrome.
2. Navigate to chrome://extensions.
3. Enable Developer Mode.
4. Click Load Unpacked.
5. Select the generated dist folder.

---

# 9. Build & Deployment
### Production Build

```bash
npm run build
```

Output:
* popup.js
* background.js
* overlay.js
* manifest.json

### Chrome Web Store Deployment
1. Build the project.
2. Zip the dist folder.
3. Upload to Chrome Web Store Developer Console.
4. Submit for review.

---
# 10. Security
* No cloud storage
* No external database
* No telemetry tracking
* No user data collection
* All conversations remain on the user's device

---

# 11. Performance
### Optimization Highlights
* Lightweight content scripts
* Fast DOM extraction
* IndexedDB persistence
* Shadow DOM UI isolation
* Efficient TypeScript architecture

---

# 12. Current Limitations
* Supports only ChatGPT, Claude, Gemini, and Perplexity.
* Requires internet access.
* Older conversations cannot be recovered unless previously extracted.
* Extremely large conversations may require prompt truncation.

---

# 13. Future Enhancements

* Multi-conversation merging
* Cloud synchronization
* Advanced semantic analysis
* Search and tagging
* PDF/Markdown export
* Additional LLM support (Copilot, DeepSeek, Grok, etc.)

---
## Tech Stack
- React + TypeScript
- Vite + @crxjs/vite-plugin
- TailwindCSS
- Zustand
- Dexie.js (IndexedDB)

## Development
1. Run `npm install`
2. Run `npm run dev`
3. Load the `dist` folder as an unpacked extension in Chrome.
# LinkChat 🔗

### Cross-LLM Conversation Continuity Browser Extension


# 14. Conclusion

LinkChat is a productivity-focused browser extension that eliminates context loss when switching between AI platforms. By combining conversation extraction, intelligent summarization, local storage, and automated prompt generation, it enables a continuous workflow across multiple LLM ecosystems.
