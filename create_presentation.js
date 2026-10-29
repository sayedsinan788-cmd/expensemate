const pptxgen = require('pptxgenjs');
const path = require('path');
const fs = require('fs');

async function buildPresentation() {
  const pres = new pptxgen();

  // 16:9 Widescreen Layout (13.333" x 7.5")
  pres.defineLayout({ name: 'CUSTOM_16x9', width: 13.333, height: 7.5 });
  pres.layout = 'CUSTOM_16x9';

  // Master Color Palette
  const C = {
    NAVY_DARK: '0B132B',       // Deep navy for title/conclusion
    NAVY_CARD: '1C2541',       // Contrast card navy
    TEAL: '10B981',            // Primary Teal / Emerald accent
    TEAL_DARK: '0D9488',       // Darker teal for small headers
    TEAL_LIGHT: 'ECFDF5',      // Soft teal tint for badge backgrounds
    BG_LIGHT: 'F8FAFC',        // Clean slate-tinted white for content slides
    CARD_BG: 'FFFFFF',         // Crisp white card fill
    CARD_BORDER: 'E2E8F0',     // Subtle border
    TEXT_MAIN: '0F172A',       // Slate 900 for primary headings
    TEXT_MUTED: '475569',      // Slate 600 for body descriptions
    TEXT_DIM: '64748B',        // Slate 500 for captions
    TEXT_WHITE: 'FFFFFF',      // White
    AMBER: 'F59E0B',           // Amber accent
    BLUE: '3B82F6',            // Blue accent
    INDIGO: '6366F1',          // Indigo accent
  };

  const FONT_FAMILY = 'Calibri';

  // Helper: check if file exists
  const hasFile = (f) => fs.existsSync(f);

  // Common Header Generator for Content Slides
  function addHeader(slide, category, title, subtitle, slideNum) {
    // Category pill
    slide.addShape(pres.ShapeType.roundRect, {
      x: 0.8,
      y: 0.45,
      w: 2.2,
      h: 0.35,
      rectRadius: 0.15,
      fill: { color: C.TEAL_LIGHT },
      line: { color: C.TEAL, width: 1 },
    });
    slide.addText(category.toUpperCase(), {
      x: 0.8,
      y: 0.45,
      w: 2.2,
      h: 0.35,
      fontSize: 10,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEAL_DARK,
      align: 'center',
      valign: 'middle',
    });

    // Title
    slide.addText(title, {
      x: 0.8,
      y: 0.85,
      w: 10.5,
      h: 0.55,
      fontSize: 26,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEXT_MAIN,
      valign: 'top',
    });

    // Subtitle
    if (subtitle) {
      slide.addText(subtitle, {
        x: 0.8,
        y: 1.38,
        w: 10.5,
        h: 0.35,
        fontSize: 13,
        fontFace: FONT_FAMILY,
        color: C.TEXT_MUTED,
        valign: 'top',
      });
    }

    // Top Right Slide Number & Institution
    slide.addText(`${slideNum} / 16`, {
      x: 11.2,
      y: 0.45,
      w: 1.3,
      h: 0.35,
      fontSize: 12,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEXT_DIM,
      align: 'right',
      valign: 'middle',
    });

    // Bottom Footer Line
    slide.addShape(pres.ShapeType.line, {
      x: 0.8,
      y: 7.05,
      w: 11.733,
      h: 0,
      line: { color: C.CARD_BORDER, width: 1 },
    });
    slide.addText('ExpenseMate — Personal Finance Management System  |  KMCT IETM — APJ KTU', {
      x: 0.8,
      y: 7.1,
      w: 10.0,
      h: 0.3,
      fontSize: 9,
      fontFace: FONT_FAMILY,
      color: C.TEXT_DIM,
      valign: 'middle',
    });
  }

  // ==========================================
  // SLIDE 1: TITLE SLIDE
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.NAVY_DARK };

    // Decorative Accent Grid
    slide.addShape(pres.ShapeType.roundRect, {
      x: 0.8,
      y: 0.8,
      w: 3.4,
      h: 0.4,
      rectRadius: 0.2,
      fill: { color: '132A46' },
      line: { color: C.TEAL, width: 1 },
    });
    slide.addText('BCA (HONOURS) S5 MINI PROJECT REVIEW', {
      x: 0.8,
      y: 0.8,
      w: 3.4,
      h: 0.4,
      fontSize: 10,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEAL,
      align: 'center',
      valign: 'middle',
    });

    // Project Title
    slide.addText('ExpenseMate', {
      x: 0.8,
      y: 1.45,
      w: 10.0,
      h: 1.0,
      fontSize: 48,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEXT_WHITE,
    });

    // Subtitle & Tagline
    slide.addText('Personal Finance Management System', {
      x: 0.8,
      y: 2.45,
      w: 10.0,
      h: 0.5,
      fontSize: 22,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEAL,
    });
    slide.addText('TRACK  •  PLAN  •  SAVE', {
      x: 0.8,
      y: 2.95,
      w: 8.0,
      h: 0.4,
      fontSize: 13,
      fontFace: FONT_FAMILY,
      color: '94A3B8',
    });

    // Left info card (Institution & Guide)
    slide.addShape(pres.ShapeType.roundRect, {
      x: 0.8,
      y: 3.6,
      w: 5.6,
      h: 3.2,
      rectRadius: 0.15,
      fill: { color: '132238' },
      line: { color: '203A5F', width: 1 },
    });
    slide.addText('INSTITUTION & AFFILIATION', {
      x: 1.1,
      y: 3.8,
      w: 5.0,
      h: 0.25,
      fontSize: 10,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEAL,
    });
    slide.addText('KMCT Institute of Emerging Technology and Management', {
      x: 1.1,
      y: 4.1,
      w: 5.0,
      h: 0.55,
      fontSize: 15,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEXT_WHITE,
    });
    slide.addText('Department of Computer Applications (BCA Honours)\nMukkam, Kozhikode, Kerala  |  APJ KTU', {
      x: 1.1,
      y: 4.65,
      w: 5.0,
      h: 0.5,
      fontSize: 11.5,
      fontFace: FONT_FAMILY,
      color: 'CBD5E1',
      lineSpacing: 16,
    });

    // Project Guide Highlight Sub-card
    slide.addShape(pres.ShapeType.roundRect, {
      x: 1.05,
      y: 5.25,
      w: 5.1,
      h: 1.35,
      rectRadius: 0.1,
      fill: { color: '0E1B2E' },
      line: { color: C.TEAL, width: 1 },
    });
    slide.addText('PROJECT GUIDE', {
      x: 1.25,
      y: 5.35,
      w: 4.7,
      h: 0.25,
      fontSize: 9.5,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEAL,
    });
    slide.addText('Ms. Aysha Hanna A T', {
      x: 1.25,
      y: 5.62,
      w: 4.7,
      h: 0.35,
      fontSize: 14.5,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEXT_WHITE,
    });
    slide.addText('Assistant Professor, Dept. of Computer Applications', {
      x: 1.25,
      y: 5.98,
      w: 4.7,
      h: 0.45,
      fontSize: 11,
      fontFace: FONT_FAMILY,
      color: '94A3B8',
    });

    // Right info card (Team Members & Timeline)
    slide.addShape(pres.ShapeType.roundRect, {
      x: 6.8,
      y: 3.6,
      w: 5.7,
      h: 3.2,
      rectRadius: 0.15,
      fill: { color: '132238' },
      line: { color: '203A5F', width: 1 },
    });
    slide.addText('PROJECT TEAM & SUBMISSION', {
      x: 7.1,
      y: 3.8,
      w: 5.1,
      h: 0.25,
      fontSize: 10,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEAL,
    });

    slide.addText('Team Members (BCA S5):', {
      x: 7.1,
      y: 4.1,
      w: 5.1,
      h: 0.3,
      fontSize: 12.5,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEXT_WHITE,
    });
    slide.addText('• Sayed Sinan\n• Muhammad Althaf\n• Muhammad Rizwan', {
      x: 7.1,
      y: 4.4,
      w: 5.1,
      h: 0.95,
      fontSize: 13.5,
      fontFace: FONT_FAMILY,
      color: 'CBD5E1',
      lineSpacing: 20,
    });

    // Submission sub-box
    slide.addShape(pres.ShapeType.roundRect, {
      x: 7.05,
      y: 5.45,
      w: 5.2,
      h: 1.15,
      rectRadius: 0.1,
      fill: { color: '0E1B2E' },
      line: { color: '203A5F', width: 1 },
    });
    slide.addText('BCA (Honours) Semester 5 Mini Project Review', {
      x: 7.25,
      y: 5.58,
      w: 4.8,
      h: 0.3,
      fontSize: 11.5,
      fontFace: FONT_FAMILY,
      color: 'CBD5E1',
    });
    slide.addText('Date of Review: October 2026', {
      x: 7.25,
      y: 5.92,
      w: 4.8,
      h: 0.35,
      fontSize: 13,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEAL,
    });

    // Brand logo if available
    if (hasFile('screenshots/logo_dark.png')) {
      slide.addImage({
        path: 'screenshots/logo_dark.png',
        x: 9.2,
        y: 1.2,
        w: 3.3,
        h: 1.4,
      });
    }

    slide.addNotes(
      'Good morning respected evaluators, faculty members, and our project guide Ms. Aysha Hanna A T. Today, our team—Sayed Sinan, Muhammad Althaf, and Muhammad Rizwan—presents ExpenseMate, a full-stack personal finance management system developed as our BCA Honours Semester 5 mini project at KMCT IETM under APJ Abdul Kalam Technological University.'
    );
  }

  // ==========================================
  // SLIDE 2: AGENDA
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'OVERVIEW', 'Presentation Agenda', 'A structured overview of the mini project review', '02');

    const pillars = [
      {
        num: '01',
        title: 'Project Methodology',
        color: C.TEAL,
        tag: 'ARCHITECTURE & LOGIC',
        points: [
          'Agile-Iterative SDLC model',
          'Multi-tier client-server architecture',
          'User & administrator workflow paths',
          'Categorization & calculation algorithms',
          'AI privacy & data isolation design',
        ],
      },
      {
        num: '02',
        title: 'Implementation',
        color: C.BLUE,
        tag: 'MODULES & TECH STACK',
        points: [
          'Full-stack technology stack (React + Express + SQLite)',
          '5 core modules: Finance, Budgets, Analytics, AI, Admin',
          'Feedback subsystem with admin resolution workflow',
          'Application interfaces (Auth, Dashboard, Transactions)',
          'Advanced analytics & AI chat interface showcases',
        ],
      },
      {
        num: '03',
        title: 'Results & Analysis',
        color: C.INDIGO,
        tag: 'EVALUATION & HORIZONS',
        points: [
          'Quantitative feature performance evaluation',
          '100% automated test suite pass rate (112 tests)',
          'Comparison against expected outcomes & PRD',
          'Architectural constraints & design trade-offs',
          'Conclusion & future development scope',
        ],
      },
    ];

    pillars.forEach((p, idx) => {
      const x = 0.8 + idx * 4.0;
      slide.addShape(pres.ShapeType.roundRect, {
        x: x,
        y: 1.9,
        w: 3.733,
        h: 4.8,
        rectRadius: 0.15,
        fill: { color: C.CARD_BG },
        line: { color: C.CARD_BORDER, width: 1 },
      });

      // Top colored bar
      slide.addShape(pres.ShapeType.roundRect, {
        x: x,
        y: 1.9,
        w: 3.733,
        h: 0.7,
        rectRadius: 0.15,
        fill: { color: p.color },
      });
      slide.addText(`${p.num}. ${p.title}`, {
        x: x + 0.2,
        y: 1.95,
        w: 3.333,
        h: 0.6,
        fontSize: 16,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEXT_WHITE,
        valign: 'middle',
      });

      slide.addText(p.tag, {
        x: x + 0.3,
        y: 2.75,
        w: 3.133,
        h: 0.3,
        fontSize: 10,
        fontFace: FONT_FAMILY,
        bold: true,
        color: p.color,
      });

      const bulletText = p.points.map((pt) => `•  ${pt}`).join('\n\n');
      slide.addText(bulletText, {
        x: x + 0.3,
        y: 3.15,
        w: 3.133,
        h: 3.3,
        fontSize: 13,
        fontFace: FONT_FAMILY,
        color: C.TEXT_MUTED,
        lineSpacing: 18,
      });
    });

    slide.addNotes(
      'Our presentation is structured into three main sections. First, we cover the project methodology, system architecture, and core algorithms. Second, we present the implementation details, technologies, modules, and user interfaces. Finally, we analyze the performance evaluation, compare outcomes, and discuss future scope.'
    );
  }

  // ==========================================
  // SLIDE 3: INTRODUCTION & PROBLEM STATEMENT
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'BACKGROUND', 'Introduction & Problem Statement', 'Addressing challenges in personal financial tracking and advisory', '03');

    // Left Column: The Problem
    slide.addShape(pres.ShapeType.roundRect, {
      x: 0.8,
      y: 1.9,
      w: 5.7,
      h: 4.8,
      rectRadius: 0.15,
      fill: { color: C.CARD_BG },
      line: { color: 'FCA5A5', width: 1.5 },
    });
    slide.addShape(pres.ShapeType.roundRect, {
      x: 1.1,
      y: 2.15,
      w: 2.5,
      h: 0.35,
      rectRadius: 0.15,
      fill: { color: 'FEE2E2' },
    });
    slide.addText('THE CORE CHALLENGES', {
      x: 1.1,
      y: 2.15,
      w: 2.5,
      h: 0.35,
      fontSize: 10,
      fontFace: FONT_FAMILY,
      bold: true,
      color: 'B91C1C',
      align: 'center',
      valign: 'middle',
    });

    slide.addText('Manual & Fragmented Record-Keeping', {
      x: 1.1,
      y: 2.65,
      w: 5.1,
      h: 0.4,
      fontSize: 18,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEXT_MAIN,
    });

    const problemBullets = [
      'Disorganized tracking across physical notes, memory, and disparate spreadsheets.',
      'High user friction leading to abandoned budgeting routines within weeks.',
      'Commercial banking apps demand invasive financial credentials, compromising privacy.',
      'No personalized financial recommendations grounded in verified monthly surplus.',
      'Inability to easily categorize expenses and monitor category budget thresholds.',
    ];
    slide.addText(problemBullets.map((b) => `✕  ${b}`).join('\n\n'), {
      x: 1.1,
      y: 3.15,
      w: 5.1,
      h: 3.3,
      fontSize: 13,
      fontFace: FONT_FAMILY,
      color: C.TEXT_MUTED,
      lineSpacing: 18,
    });

    // Right Column: The Solution
    slide.addShape(pres.ShapeType.roundRect, {
      x: 6.8,
      y: 1.9,
      w: 5.7,
      h: 4.8,
      rectRadius: 0.15,
      fill: { color: C.CARD_BG },
      line: { color: '86EFAC', width: 1.5 },
    });
    slide.addShape(pres.ShapeType.roundRect, {
      x: 7.1,
      y: 2.15,
      w: 2.5,
      h: 0.35,
      rectRadius: 0.15,
      fill: { color: C.TEAL_LIGHT },
    });
    slide.addText('THE EXPENSEMATE SOLUTION', {
      x: 7.1,
      y: 2.15,
      w: 2.5,
      h: 0.35,
      fontSize: 10,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEAL_DARK,
      align: 'center',
      valign: 'middle',
    });

    slide.addText('Privacy-First Intelligent Personal Finance', {
      x: 7.1,
      y: 2.65,
      w: 5.1,
      h: 0.4,
      fontSize: 18,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEXT_MAIN,
    });

    const solutionBullets = [
      'Intuitive transaction management with instant income/expense categorization.',
      'Dynamic budget progress bars with automatic 90% threshold alerts.',
      'Target-based savings goal trackers with deadline counters and progress metrics.',
      'Isolated AI Financial Assistant powered by Gemini with strict zero-leakage proxy.',
      'Self-contained, lightning-fast SQLite engine requiring zero external DB server.',
    ];
    slide.addText(solutionBullets.map((b) => `✓  ${b}`).join('\n\n'), {
      x: 7.1,
      y: 3.15,
      w: 5.1,
      h: 3.3,
      fontSize: 13,
      fontFace: FONT_FAMILY,
      color: C.TEXT_MUTED,
      lineSpacing: 18,
    });

    slide.addNotes(
      'Individuals often abandon personal budgeting because manual spreadsheets are cumbersome, while commercial alternatives demand sensitive banking passwords. ExpenseMate solves this by offering an effortless, privacy-preserving tracking tool combined with an isolated AI financial assistant.'
    );
  }

  // ==========================================
  // SLIDE 4: SECTION 1 – PROJECT METHODOLOGY
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'METHODOLOGY', 'Approach & Development Model', 'Structured 5-phase Agile-Iterative lifecycle model', '04');

    const phases = [
      {
        step: '01',
        title: 'Requirement Analysis',
        desc: 'Defined PRD & TDD specifications\nEstablished AI privacy boundary\nMapped user & admin roles',
      },
      {
        step: '02',
        title: 'System & DB Design',
        desc: 'Relational schema design\nSQLite migration architecture\nComponent wireframing & UX',
      },
      {
        step: '03',
        title: 'Modular Development',
        desc: 'React 18 frontend with Vite\nNode/Express RESTful APIs\nGemini AI proxy integration',
      },
      {
        step: '04',
        title: 'Testing & Verification',
        desc: '112 automated Vitest tests\nAuth & role security checks\nConcurrency & SQL integrity',
      },
      {
        step: '05',
        title: 'Packaging & Deploy',
        desc: 'Vercel serverless builds\nCapacitor Android wrapper\nDual-database persistence',
      },
    ];

    phases.forEach((ph, idx) => {
      const x = 0.8 + idx * 2.4;
      slide.addShape(pres.ShapeType.roundRect, {
        x: x,
        y: 2.0,
        w: 2.15,
        h: 3.6,
        rectRadius: 0.15,
        fill: { color: C.CARD_BG },
        line: { color: C.CARD_BORDER, width: 1 },
      });

      // Step Number circle
      slide.addShape(pres.ShapeType.ellipse, {
        x: x + 0.725,
        y: 2.25,
        w: 0.7,
        h: 0.7,
        fill: { color: C.TEAL },
      });
      slide.addText(ph.step, {
        x: x + 0.725,
        y: 2.25,
        w: 0.7,
        h: 0.7,
        fontSize: 14,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEXT_WHITE,
        align: 'center',
        valign: 'middle',
      });

      slide.addText(ph.title, {
        x: x + 0.1,
        y: 3.15,
        w: 1.95,
        h: 0.5,
        fontSize: 13,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEXT_MAIN,
        align: 'center',
      });

      slide.addText(ph.desc, {
        x: x + 0.15,
        y: 3.75,
        w: 1.85,
        h: 1.6,
        fontSize: 11,
        fontFace: FONT_FAMILY,
        color: C.TEXT_MUTED,
        align: 'center',
        lineSpacing: 16,
      });

      // Flow arrow between cards
      if (idx < 4) {
        slide.addText('→', {
          x: x + 2.15,
          y: 3.4,
          w: 0.25,
          h: 0.5,
          fontSize: 18,
          fontFace: FONT_FAMILY,
          bold: true,
          color: C.TEAL,
          align: 'center',
          valign: 'middle',
        });
      }
    });

    // Bottom summary banner
    slide.addShape(pres.ShapeType.roundRect, {
      x: 0.8,
      y: 5.85,
      w: 11.733,
      h: 0.95,
      rectRadius: 0.15,
      fill: { color: C.NAVY_CARD },
    });
    slide.addText('AGILE ADVANTAGE: Rapid sprint iterations with continuous automated test integration enabled fast feature rollout while strictly maintaining database integrity and privacy isolation.', {
      x: 1.1,
      y: 5.95,
      w: 11.133,
      h: 0.75,
      fontSize: 13,
      fontFace: FONT_FAMILY,
      color: C.TEXT_WHITE,
      valign: 'middle',
      lineSpacing: 18,
    });

    slide.addNotes(
      'We followed an Agile-Iterative SDLC model spanning five phases. Beginning with PRD specification, we proceeded to relational schema design, modular full-stack development, rigorous automated testing with Vitest, and cross-platform packaging with Capacitor for Android.'
    );
  }

  // ==========================================
  // SLIDE 5: SYSTEM ARCHITECTURE
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'METHODOLOGY', 'System Architecture', 'Multi-tier architecture with strict server-side security & AI isolation', '05');

    const tiers = [
      {
        title: 'Presentation Tier (Client)',
        color: C.TEAL,
        badge: 'UI & INTERACTION',
        desc: '• React 18 Single-Page Application (Vite)\n• Responsive Web & Capacitor Android App\n• Lucide Icons & Responsive Charts\n• LocalStorage Sync & Offline Queue',
      },
      {
        title: 'Application Tier (Backend API)',
        color: C.BLUE,
        badge: 'BUSINESS LOGIC & SECURITY',
        desc: '• Node.js & Express.js REST API Layer\n• JWT Token Auth & Bcrypt Password Hash\n• Role-Based Access Control (User vs Admin)\n• Input Validation & Rate Limiting Middleware',
      },
      {
        title: 'Data Tier (Local Persistence)',
        color: C.INDIGO,
        badge: 'ZERO-SERVER EMBEDDED SQL',
        desc: '• SQLite Engine via sql.js (WebAssembly)\n• Bidirectional Dual Persistence to Disk\n• ACID Transactions & Foreign Key Cascades\n• Zero external database server overhead',
      },
      {
        title: 'AI Advisory Tier (Isolated Proxy)',
        color: '9333EA',
        badge: 'STRICT PRIVACY BOUNDARY',
        desc: '• Google Gemini API (@google/genai)\n• Backend Context Grounding Service\n• Anonymized Financial Summaries Only\n• Zero Direct Access to SQLite Database',
      },
    ];

    tiers.forEach((t, idx) => {
      const x = 0.8 + idx * 3.0;
      slide.addShape(pres.ShapeType.roundRect, {
        x: x,
        y: 1.9,
        w: 2.75,
        h: 4.8,
        rectRadius: 0.15,
        fill: { color: C.CARD_BG },
        line: { color: C.CARD_BORDER, width: 1 },
      });

      slide.addShape(pres.ShapeType.roundRect, {
        x: x,
        y: 1.9,
        w: 2.75,
        h: 0.55,
        rectRadius: 0.15,
        fill: { color: t.color },
      });
      slide.addText(t.title, {
        x: x + 0.1,
        y: 1.9,
        w: 2.55,
        h: 0.55,
        fontSize: 12,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEXT_WHITE,
        align: 'center',
        valign: 'middle',
      });

      slide.addText(t.badge, {
        x: x + 0.15,
        y: 2.6,
        w: 2.45,
        h: 0.3,
        fontSize: 9,
        fontFace: FONT_FAMILY,
        bold: true,
        color: t.color,
        align: 'center',
      });

      slide.addText(t.desc, {
        x: x + 0.2,
        y: 3.0,
        w: 2.35,
        h: 3.5,
        fontSize: 12,
        fontFace: FONT_FAMILY,
        color: C.TEXT_MUTED,
        lineSpacing: 20,
      });
    });

    slide.addNotes(
      'ExpenseMate employs a decoupled multi-tier architecture. A core architectural principle is the strict boundary isolating the Gemini AI provider: it receives only sanitized, server-calculated financial summaries explicitly requested by the user, and has zero direct access to the database.'
    );
  }

  // ==========================================
  // SLIDE 6: SYSTEM WORKFLOWS
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'METHODOLOGY', 'System Workflows', 'End-to-end user financial journey & administrative management flows', '06');

    // Left: User Workflow
    slide.addShape(pres.ShapeType.roundRect, {
      x: 0.8,
      y: 1.9,
      w: 5.7,
      h: 4.8,
      rectRadius: 0.15,
      fill: { color: C.CARD_BG },
      line: { color: C.CARD_BORDER, width: 1 },
    });
    slide.addShape(pres.ShapeType.roundRect, {
      x: 1.1,
      y: 2.15,
      w: 2.5,
      h: 0.35,
      rectRadius: 0.15,
      fill: { color: C.TEAL_LIGHT },
    });
    slide.addText('PRIMARY USER WORKFLOW', {
      x: 1.1,
      y: 2.15,
      w: 2.5,
      h: 0.35,
      fontSize: 10,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEAL_DARK,
      align: 'center',
      valign: 'middle',
    });

    const userSteps = [
      { step: '1. Auth & Session', detail: 'Register or sign in with JWT token issuance and profile initialization.' },
      { step: '2. Transaction Logging', detail: 'Record income/expense with categories, custom amounts, dates, and notes.' },
      { step: '3. Budgets & Goals', detail: 'Set monthly limits with 90% threshold alerts and define savings goals.' },
      { step: '4. Visual Analytics', detail: 'Inspect cash-flow graphs, category percentages, and monthly surplus/deficit.' },
      { step: '5. AI Advisory & Feedback', detail: 'Ask affordability questions to AI Assistant and submit feedback ratings.' },
    ];
    let uY = 2.65;
    userSteps.forEach((s) => {
      slide.addText(s.step, {
        x: 1.1,
        y: uY,
        w: 5.1,
        h: 0.28,
        fontSize: 13,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEXT_MAIN,
      });
      slide.addText(s.detail, {
        x: 1.1,
        y: uY + 0.28,
        w: 5.1,
        h: 0.45,
        fontSize: 11,
        fontFace: FONT_FAMILY,
        color: C.TEXT_MUTED,
      });
      uY += 0.8;
    });

    // Right: Admin Workflow
    slide.addShape(pres.ShapeType.roundRect, {
      x: 6.8,
      y: 1.9,
      w: 5.7,
      h: 4.8,
      rectRadius: 0.15,
      fill: { color: C.CARD_BG },
      line: { color: C.CARD_BORDER, width: 1 },
    });
    slide.addShape(pres.ShapeType.roundRect, {
      x: 7.1,
      y: 2.15,
      w: 2.8,
      h: 0.35,
      rectRadius: 0.15,
      fill: { color: 'EFF6FF' },
    });
    slide.addText('ADMINISTRATOR WORKFLOW', {
      x: 7.1,
      y: 2.15,
      w: 2.8,
      h: 0.35,
      fontSize: 10,
      fontFace: FONT_FAMILY,
      bold: true,
      color: '1D4ED8',
      align: 'center',
      valign: 'middle',
    });

    const adminSteps = [
      { step: '1. Privileged Sign-In', detail: 'Dedicated admin credentials validated against server-side role check.' },
      { step: '2. Overview Monitoring', detail: 'Live metrics on total users, transactions, active admins, and system health.' },
      { step: '3. Category Management', detail: 'Create, update, and manage global system income and expense categories.' },
      { step: '4. Feedback Moderation', detail: 'Filter submissions, update status (Pending → Reviewed → Resolved), add notes.' },
      { step: '5. Database Operations', detail: 'Trigger one-click SQLite backups, inspect uptime, and verify AI connectivity.' },
    ];
    let aY = 2.65;
    adminSteps.forEach((s) => {
      slide.addText(s.step, {
        x: 7.1,
        y: aY,
        w: 5.1,
        h: 0.28,
        fontSize: 13,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEXT_MAIN,
      });
      slide.addText(s.detail, {
        x: 7.1,
        y: aY + 0.28,
        w: 5.1,
        h: 0.45,
        fontSize: 11,
        fontFace: FONT_FAMILY,
        color: C.TEXT_MUTED,
      });
      aY += 0.8;
    });

    slide.addNotes(
      'This workflow comparison illustrates the separate lifecycles for standard users versus administrators. While users manage transactions, budgets, goals, and AI chats, administrators access a dedicated portal to manage categories, monitor system health, and review submitted user feedback.'
    );
  }

  // ==========================================
  // SLIDE 7: ALGORITHMS & CORE LOGIC
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'METHODOLOGY', 'Algorithms & Core Logic', 'Deterministic financial calculations and prompt construction rules', '07');

    const algoCards = [
      {
        title: 'Budget & Surplus Calculation',
        badge: 'FINANCIAL EQUATIONS',
        bullets: [
          'Monthly Surplus: Surplus = Total Income - Total Expenses',
          'Budget Utilization: (Spent in Category / Budget Limit) * 100',
          'Automated status tagging: Normal (<75%), Warning (75-90%), Exceeded (>100%)',
          'Savings Progress: (Current Saved / Target Amount) * 100',
        ],
      },
      {
        title: 'Expense Categorization Logic',
        badge: 'DATA STRUCTURING',
        bullets: [
          'Hierarchical resolution: System-wide default vs. Private user categories',
          'Deterministic type separation: Strict "income" vs. "expense" ledger rules',
          'Cascading category deletions preserve transaction history via nullification',
          'Auto-tagging icons and hex color codes for visual distinction',
        ],
      },
      {
        title: 'Analytics Aggregation Engine',
        badge: 'SQL AGGREGATIONS',
        bullets: [
          'Time-series rollups using strftime("%Y-%m", transaction_date)',
          'Category-wise distribution percentages calculated dynamically',
          'Recent transaction ordering indexed by (user_id, transaction_date DESC)',
          'Indexed lookups ensure sub-50ms analytics rendering',
        ],
      },
      {
        title: 'AI Prompt Grounding & Isolation',
        badge: 'SECURITY & CONTEXT',
        bullets: [
          'Backend calculates ground-truth surplus and spending gap prior to AI call',
          'Transmits only anonymized summary metrics—never raw transaction logs',
          'Gemini instructed strictly to ground recommendations in confirmed records',
          'System prompt prohibits hallucinating income, balances, or transactions',
        ],
      },
    ];

    algoCards.forEach((c, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.8 + col * 6.0;
      const y = 1.9 + row * 2.5;

      slide.addShape(pres.ShapeType.roundRect, {
        x: x,
        y: y,
        w: 5.7,
        h: 2.3,
        rectRadius: 0.15,
        fill: { color: C.CARD_BG },
        line: { color: C.CARD_BORDER, width: 1 },
      });

      slide.addText(c.title, {
        x: x + 0.3,
        y: y + 0.2,
        w: 3.8,
        h: 0.35,
        fontSize: 14,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEXT_MAIN,
      });

      slide.addText(c.badge, {
        x: x + 4.1,
        y: y + 0.2,
        w: 1.4,
        h: 0.25,
        fontSize: 9,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEAL_DARK,
        align: 'right',
      });

      const bullets = c.bullets.map((b) => `•  ${b}`).join('\n');
      slide.addText(bullets, {
        x: x + 0.3,
        y: y + 0.6,
        w: 5.1,
        h: 1.5,
        fontSize: 11,
        fontFace: FONT_FAMILY,
        color: C.TEXT_MUTED,
        lineSpacing: 16,
      });
    });

    slide.addNotes(
      'Our computational logic relies on deterministic accounting formulas for budget and surplus tracking. When users ask financial affordability questions, the backend computes the exact surplus and budget gap server-side, passing only verified summary figures to the AI model to guarantee accuracy.'
    );
  }

  // ==========================================
  // SLIDE 8: SECTION 2 – MODULES DEVELOPED
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'IMPLEMENTATION', 'Modules Developed', 'Five core interconnected subsystems powering ExpenseMate', '08');

    const modules = [
      {
        title: 'User Finance Module',
        tag: 'CORE ACCOUNTING',
        color: C.TEAL,
        bullets: [
          'Income & expense manual tracking',
          'Quick-add modal from any page',
          'Custom category management',
          'Transaction search, filter & export',
        ],
      },
      {
        title: 'Budgets & Goals',
        tag: 'FINANCIAL PLANNING',
        color: C.BLUE,
        bullets: [
          'Monthly category spending caps',
          'Real-time percentage progress bars',
          'Target-based savings milestones',
          'Deadline countdown & target tracking',
        ],
      },
      {
        title: 'Analytics & Reporting',
        tag: 'DATA VISUALIZATION',
        color: C.INDIGO,
        bullets: [
          'Monthly cash flow charts',
          'Category expense distribution',
          'Net surplus & deficit summaries',
          'Financial health ratio indicators',
        ],
      },
      {
        title: 'AI Financial Assistant',
        tag: 'INTELLIGENT ADVISORY',
        color: '9333EA',
        bullets: [
          'Gemini 2.5 Flash chat interface',
          'Affordability query evaluation',
          'Ground-truth calculation checks',
          'Zero database credentials leakage',
        ],
      },
      {
        title: 'Feedback & Admin Portal',
        tag: 'OPERATIONS & FEEDBACK',
        color: C.NAVY_CARD,
        bullets: [
          'User star ratings & bug reporting',
          'Admin review & response workflow',
          'User account status moderation',
          'Live system health & DB backups',
        ],
      },
    ];

    modules.forEach((m, idx) => {
      const x = 0.8 + idx * 2.4;
      slide.addShape(pres.ShapeType.roundRect, {
        x: x,
        y: 1.9,
        w: 2.15,
        h: 4.8,
        rectRadius: 0.15,
        fill: { color: C.CARD_BG },
        line: { color: C.CARD_BORDER, width: 1 },
      });

      slide.addShape(pres.ShapeType.roundRect, {
        x: x,
        y: 1.9,
        w: 2.15,
        h: 0.6,
        rectRadius: 0.15,
        fill: { color: m.color },
      });
      slide.addText(m.title, {
        x: x + 0.1,
        y: 1.9,
        w: 1.95,
        h: 0.6,
        fontSize: 12,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEXT_WHITE,
        align: 'center',
        valign: 'middle',
      });

      slide.addText(m.tag, {
        x: x + 0.1,
        y: 2.65,
        w: 1.95,
        h: 0.3,
        fontSize: 9,
        fontFace: FONT_FAMILY,
        bold: true,
        color: m.color,
        align: 'center',
      });

      const bullets = m.bullets.map((b) => `•  ${b}`).join('\n\n');
      slide.addText(bullets, {
        x: x + 0.15,
        y: 3.1,
        w: 1.85,
        h: 3.3,
        fontSize: 11,
        fontFace: FONT_FAMILY,
        color: C.TEXT_MUTED,
        lineSpacing: 18,
      });
    });

    slide.addNotes(
      'ExpenseMate consists of five modular subsystems. The User Finance, Budgets, and Analytics modules form the core financial tracking engine; the AI Financial Assistant delivers intelligent advice; and the Feedback and Admin portal ensures ongoing monitoring, user moderation, and quality control.'
    );
  }

  // ==========================================
  // SLIDE 9: TECHNOLOGIES USED
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'IMPLEMENTATION', 'Technologies Used', 'Production-grade open-source stack spanning client, server, and AI', '09');

    const techColumns = [
      {
        layer: 'Frontend & Mobile',
        color: C.TEAL,
        techs: [
          { name: 'React 18', role: 'Declarative component-based UI' },
          { name: 'TypeScript', role: 'Full compile-time type safety' },
          { name: 'Vite 6', role: 'High-speed HMR build tool' },
          { name: 'Tailwind CSS', role: 'Modern responsive styling' },
          { name: 'Lucide Icons', role: 'Consistent vector icon suite' },
          { name: 'Capacitor 6', role: 'Android native app packaging' },
        ],
      },
      {
        layer: 'Backend & Security',
        color: C.BLUE,
        techs: [
          { name: 'Node.js 20+', role: 'Event-driven JavaScript runtime' },
          { name: 'Express.js', role: 'Lightweight REST API framework' },
          { name: 'TypeScript', role: 'Shared models across client/server' },
          { name: 'JWT Tokens', role: 'Stateless bearer authentication' },
          { name: 'Bcrypt.js', role: 'Salted password hash security' },
          { name: 'Rate Limiter', role: 'Brute-force attack prevention' },
        ],
      },
      {
        layer: 'Database & Storage',
        color: C.INDIGO,
        techs: [
          { name: 'SQLite 3', role: 'ACID-compliant relational engine' },
          { name: 'sql.js (Wasm)', role: 'Embedded zero-server runtime' },
          { name: 'SQL Migrations', role: 'Automated schema versioning' },
          { name: 'Dual Persistence', role: 'Bidirectional root/server sync' },
          { name: 'Foreign Keys', role: 'Enforced relational integrity' },
          { name: 'LocalStorage', role: 'Client-side offline sync queue' },
        ],
      },
      {
        layer: 'AI & Engineering',
        color: '9333EA',
        techs: [
          { name: 'Google Gemini', role: 'Generative financial advisory' },
          { name: '@google/genai', role: 'Official SDK integration' },
          { name: 'Context Service', role: 'Sanitized financial grounding' },
          { name: 'Vitest', role: 'Unit & integration test runner' },
          { name: 'Git & GitHub', role: 'Version control & collaboration' },
          { name: 'Vercel API', role: 'Serverless deployment ready' },
        ],
      },
    ];

    techColumns.forEach((c, idx) => {
      const x = 0.8 + idx * 3.0;
      slide.addShape(pres.ShapeType.roundRect, {
        x: x,
        y: 1.9,
        w: 2.75,
        h: 4.8,
        rectRadius: 0.15,
        fill: { color: C.CARD_BG },
        line: { color: C.CARD_BORDER, width: 1 },
      });

      slide.addShape(pres.ShapeType.roundRect, {
        x: x,
        y: 1.9,
        w: 2.75,
        h: 0.55,
        rectRadius: 0.15,
        fill: { color: c.color },
      });
      slide.addText(c.layer, {
        x: x + 0.1,
        y: 1.9,
        w: 2.55,
        h: 0.55,
        fontSize: 13,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEXT_WHITE,
        align: 'center',
        valign: 'middle',
      });

      let tY = 2.65;
      c.techs.forEach((t) => {
        slide.addText(t.name, {
          x: x + 0.2,
          y: tY,
          w: 2.35,
          h: 0.28,
          fontSize: 12,
          fontFace: FONT_FAMILY,
          bold: true,
          color: C.TEXT_MAIN,
        });
        slide.addText(t.role, {
          x: x + 0.2,
          y: tY + 0.26,
          w: 2.35,
          h: 0.35,
          fontSize: 10,
          fontFace: FONT_FAMILY,
          color: C.TEXT_MUTED,
        });
        tY += 0.65;
      });
    });

    slide.addNotes(
      'Our technology choices prioritize performance, security, and zero-setup deployment. We chose React 18 and Vite for rapid frontend responsiveness, Node.js and Express for backend reliability, and sql.js to run SQLite directly in WebAssembly, completely eliminating the need for an external database daemon.'
    );
  }

  // ==========================================
  // SLIDE 10: KEY FUNCTIONALITIES
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'IMPLEMENTATION', 'Key Functionalities', 'Five core practical capabilities implemented in ExpenseMate', '10');

    const features = [
      {
        num: '01',
        title: 'Comprehensive Income & Expense Tracking',
        desc: 'Instant recording with category classification, custom notes, date filters, and full text search across transaction history.',
      },
      {
        num: '02',
        title: 'Proactive Budget Threshold Monitoring',
        desc: 'Category spending caps with dynamic progress bars, percentage alerts, and automatic warnings when spending reaches 90%.',
      },
      {
        num: '03',
        title: 'Milestone-Driven Savings Goals',
        desc: 'Set custom targets for emergency funds or purchases, track deposit contributions, and monitor automated deadline countdowns.',
      },
      {
        num: '04',
        title: 'Interactive Financial Analytics & Charts',
        desc: 'Visual monthly cash flow, category expense distribution percentages, and real-time calculation of net savings surplus or deficit.',
      },
      {
        num: '05',
        title: 'Privacy-Preserving AI Financial Assistant',
        desc: 'Ask complex affordability questions like "Can I afford a laptop this month?" grounded strictly in server-verified surplus figures.',
      },
    ];

    let fY = 1.9;
    features.forEach((f) => {
      slide.addShape(pres.ShapeType.roundRect, {
        x: 0.8,
        y: fY,
        w: 11.733,
        h: 0.85,
        rectRadius: 0.12,
        fill: { color: C.CARD_BG },
        line: { color: C.CARD_BORDER, width: 1 },
      });

      // Number badge
      slide.addShape(pres.ShapeType.roundRect, {
        x: 1.0,
        y: fY + 0.15,
        w: 0.75,
        h: 0.55,
        rectRadius: 0.1,
        fill: { color: C.TEAL_LIGHT },
        line: { color: C.TEAL, width: 1 },
      });
      slide.addText(f.num, {
        x: 1.0,
        y: fY + 0.15,
        w: 0.75,
        h: 0.55,
        fontSize: 14,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEAL_DARK,
        align: 'center',
        valign: 'middle',
      });

      slide.addText(f.title, {
        x: 1.95,
        y: fY + 0.12,
        w: 9.8,
        h: 0.3,
        fontSize: 14,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEXT_MAIN,
      });

      slide.addText(f.desc, {
        x: 1.95,
        y: fY + 0.42,
        w: 10.3,
        h: 0.35,
        fontSize: 12,
        fontFace: FONT_FAMILY,
        color: C.TEXT_MUTED,
      });

      fY += 0.98;
    });

    slide.addNotes(
      'This slide highlights the five most impactful capabilities of ExpenseMate. Users can record transactions with zero friction, monitor budget thresholds visually, track dedicated savings milestones, inspect interactive charts, and consult a privacy-preserving AI assistant for purchase affordability advice.'
    );
  }

  // ==========================================
  // SLIDE 11: APPLICATION INTERFACES (PART 1)
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'USER INTERFACES', 'Application Interfaces (Part 1)', 'User onboarding, secure authentication, and financial dashboard', '11');

    const frames = [
      {
        title: 'Landing & Onboarding',
        subtitle: 'Marketing Hero & Feature Overview',
        imgPath: 'screenshots/home.jpeg',
        fallbackIcon: '🏠',
        features: ['Dark-navy modern branding', 'Clear Call-to-Actions (Login/Register)', 'Interactive feature highlights'],
      },
      {
        title: 'Authentication Portal',
        subtitle: 'User & Admin Tabbed Sign-In',
        imgPath: 'screenshots/login.jpeg',
        fallbackIcon: '🔐',
        features: ['Clean tabbed User vs Admin mode', 'Bcrypt password authentication', 'Password reset with email token'],
      },
      {
        title: 'Account Registration',
        subtitle: 'User Profile & Currency Selection',
        imgPath: 'screenshots/creation.jpeg',
        fallbackIcon: '📝',
        features: ['Name, email, and password setup', 'Default currency selection (₹ / $)', 'Automated seed sample transactions'],
      },
    ];

    frames.forEach((fr, idx) => {
      const x = 0.8 + idx * 4.0;

      slide.addShape(pres.ShapeType.roundRect, {
        x: x,
        y: 1.9,
        w: 3.733,
        h: 4.8,
        rectRadius: 0.15,
        fill: { color: C.CARD_BG },
        line: { color: C.CARD_BORDER, width: 1 },
      });

      slide.addText(fr.title, {
        x: x + 0.2,
        y: 2.05,
        w: 3.333,
        h: 0.35,
        fontSize: 15,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEXT_MAIN,
        align: 'center',
      });
      slide.addText(fr.subtitle, {
        x: x + 0.2,
        y: 2.38,
        w: 3.333,
        h: 0.25,
        fontSize: 10,
        fontFace: FONT_FAMILY,
        color: C.TEXT_MUTED,
        align: 'center',
      });

      // Image Container / Screenshot Frame
      const imgY = 2.75;
      const imgW = 3.333;
      const imgH = 2.4;

      if (hasFile(fr.imgPath)) {
        slide.addImage({
          path: fr.imgPath,
          x: x + 0.2,
          y: imgY,
          w: imgW,
          h: imgH,
        });
      } else {
        // Mockup Placeholder
        slide.addShape(pres.ShapeType.roundRect, {
          x: x + 0.2,
          y: imgY,
          w: imgW,
          h: imgH,
          rectRadius: 0.1,
          fill: { color: 'F1F5F9' },
          line: { color: C.CARD_BORDER, width: 1, dashType: 'dash' },
        });
        slide.addText(`[ SCREENSHOT PLACEHOLDER ]\n${fr.title}`, {
          x: x + 0.3,
          y: imgY + 0.8,
          w: imgW - 0.2,
          h: 0.8,
          fontSize: 12,
          fontFace: FONT_FAMILY,
          bold: true,
          color: C.TEXT_DIM,
          align: 'center',
        });
      }

      // Feature bullet tags below image
      let bY = 5.3;
      fr.features.forEach((feat) => {
        slide.addText(`✓  ${feat}`, {
          x: x + 0.25,
          y: bY,
          w: 3.2,
          h: 0.3,
          fontSize: 10,
          fontFace: FONT_FAMILY,
          color: C.TEXT_MUTED,
        });
        bY += 0.32;
      });
    });

    slide.addNotes(
      'Slide 11 illustrates the initial user entry points. Our responsive landing page welcomes visitors with clear calls to action, while the authentication screen provides a secure gateway separating standard user accounts from administrative operators.'
    );
  }

  // ==========================================
  // SLIDE 12: APPLICATION INTERFACES (PART 2)
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'USER INTERFACES', 'Application Interfaces (Part 2)', 'Analytics, AI advisory chat, user feedback, and admin monitoring', '12');

    const interfaceGrid = [
      {
        title: 'Analytics & Reporting',
        badge: 'DATA VISUALIZATION',
        desc: 'Interactive cash-flow graphs, category expense distributions, and real-time surplus vs. deficit indicators.',
        frameColor: C.TEAL,
      },
      {
        title: 'AI Financial Assistant',
        badge: 'INTELLIGENT ADVISOR',
        desc: 'Natural language chat powered by Gemini; calculates purchase affordability against verified monthly surplus.',
        frameColor: '9333EA',
      },
      {
        title: 'User Feedback Portal',
        badge: 'USER EXPERIENCE',
        desc: 'Dedicated page for submitting bug reports, feature requests, and 1-5 star ratings with live submission history.',
        frameColor: C.BLUE,
      },
      {
        title: 'Admin Monitoring Portal',
        badge: 'SYSTEM CONTROL',
        desc: 'Comprehensive dashboard for review moderation (Pending → Resolved), system health checks, and user management.',
        frameColor: C.NAVY_CARD,
      },
    ];

    interfaceGrid.forEach((it, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.8 + col * 6.0;
      const y = 1.9 + row * 2.5;

      slide.addShape(pres.ShapeType.roundRect, {
        x: x,
        y: y,
        w: 5.7,
        h: 2.3,
        rectRadius: 0.15,
        fill: { color: C.CARD_BG },
        line: { color: C.CARD_BORDER, width: 1 },
      });

      // Top colored indicator tag
      slide.addShape(pres.ShapeType.roundRect, {
        x: x + 0.3,
        y: y + 0.2,
        w: 1.8,
        h: 0.25,
        rectRadius: 0.08,
        fill: { color: 'F1F5F9' },
      });
      slide.addText(it.badge, {
        x: x + 0.3,
        y: y + 0.2,
        w: 1.8,
        h: 0.25,
        fontSize: 9,
        fontFace: FONT_FAMILY,
        bold: true,
        color: it.frameColor,
        align: 'center',
        valign: 'middle',
      });

      slide.addText(it.title, {
        x: x + 0.3,
        y: y + 0.55,
        w: 5.1,
        h: 0.35,
        fontSize: 16,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEXT_MAIN,
      });

      slide.addText(it.desc, {
        x: x + 0.3,
        y: y + 0.95,
        w: 5.1,
        h: 0.65,
        fontSize: 12,
        fontFace: FONT_FAMILY,
        color: C.TEXT_MUTED,
        lineSpacing: 16,
      });

      // Frame Placeholder Box ready for screenshot drops
      slide.addShape(pres.ShapeType.roundRect, {
        x: x + 0.3,
        y: y + 1.65,
        w: 5.1,
        h: 0.45,
        rectRadius: 0.08,
        fill: { color: 'F8FAFC' },
        line: { color: C.CARD_BORDER, width: 1, dashType: 'dash' },
      });
      slide.addText(`[ Screenshot Frame: /screenshots/${it.title.toLowerCase().replace(/[^a-z]/g, '_')}.png ]`, {
        x: x + 0.3,
        y: y + 1.65,
        w: 5.1,
        h: 0.45,
        fontSize: 10,
        fontFace: FONT_FAMILY,
        color: C.TEXT_DIM,
        align: 'center',
        valign: 'middle',
      });
    });

    slide.addNotes(
      'Slide 12 demonstrates ExpenseMate’s core analytical and administrative views. Users can inspect comprehensive analytics charts, query the AI advisor for affordability guidance, and submit feedback ratings. Administrators monitor incoming reviews and system health through the Admin Monitoring portal.'
    );
  }

  // ==========================================
  // SLIDE 13: SECTION 3 – RESULTS & ANALYSIS
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'RESULTS & ANALYSIS', 'Output & Performance Evaluation', 'Quantitative performance benchmarks across critical system features', '13');

    // Benchmark Table
    const tableRows = [
      [
        { text: 'System Module / Feature', options: { bold: true, fill: { color: C.NAVY_CARD }, color: C.TEXT_WHITE, fontSize: 11 } },
        { text: 'Expected Target', options: { bold: true, fill: { color: C.NAVY_CARD }, color: C.TEXT_WHITE, fontSize: 11 } },
        { text: 'Achieved Performance', options: { bold: true, fill: { color: C.NAVY_CARD }, color: C.TEXT_WHITE, fontSize: 11 } },
        { text: 'Verification Status', options: { bold: true, fill: { color: C.NAVY_CARD }, color: C.TEXT_WHITE, fontSize: 11 } },
      ],
      [
        { text: 'User Sign In & Token Issuance (JWT)', options: { fontSize: 11 } },
        { text: 'Response < 200 ms', options: { fontSize: 11 } },
        { text: '~115 ms (Bcrypt salt rounds = 10)', options: { fontSize: 11, bold: true } },
        { text: 'Verified (100% Pass)', options: { fontSize: 11, color: '059669', bold: true } },
      ],
      [
        { text: 'Transaction CRUD & Balance Sync', options: { fontSize: 11 } },
        { text: 'Real-time (< 100 ms)', options: { fontSize: 11 } },
        { text: '< 35 ms (In-memory Wasm SQLite)', options: { fontSize: 11, bold: true } },
        { text: 'Verified (100% Pass)', options: { fontSize: 11, color: '059669', bold: true } },
      ],
      [
        { text: 'Budget Threshold & Analytics Queries', options: { fontSize: 11 } },
        { text: 'Response < 150 ms', options: { fontSize: 11 } },
        { text: '~45 ms (Indexed user_id lookups)', options: { fontSize: 11, bold: true } },
        { text: 'Verified (100% Pass)', options: { fontSize: 11, color: '059669', bold: true } },
      ],
      [
        { text: 'AI Financial Assistant Query', options: { fontSize: 11 } },
        { text: 'Response < 3.0 s', options: { fontSize: 11 } },
        { text: '~1.6 s (Gemini 2.5 Flash stream)', options: { fontSize: 11, bold: true } },
        { text: 'Verified (100% Pass)', options: { fontSize: 11, color: '059669', bold: true } },
      ],
      [
        { text: 'Automated Vitest Test Suite', options: { fontSize: 11 } },
        { text: '> 85% Code Coverage', options: { fontSize: 11 } },
        { text: '112 / 112 Tests Passed (0 Failures)', options: { fontSize: 11, bold: true } },
        { text: '14 / 14 Suites Passed', options: { fontSize: 11, color: '059669', bold: true } },
      ],
    ];

    slide.addTable(tableRows, {
      x: 0.8,
      y: 1.9,
      w: 11.733,
      h: 2.8,
      colW: [3.8, 2.5, 3.1, 2.333],
      border: { color: C.CARD_BORDER, width: 1 },
      align: 'left',
      valign: 'middle',
    });

    // 3 Performance Highlight Cards
    const highlights = [
      {
        stat: '< 40 ms',
        label: 'Average Query Latency',
        sub: 'Sub-millisecond Wasm SQLite reads deliver instantaneous UI feedback.',
        color: C.TEAL,
      },
      {
        stat: '112 / 112',
        label: 'Automated Test Pass',
        sub: 'All 14 test suites covering auth, AI boundary, and transactions passed cleanly.',
        color: C.BLUE,
      },
      {
        stat: '0 DB Server',
        label: 'Self-Contained Engine',
        sub: 'No external MySQL or Postgres daemon needed; dual-persisted SQLite file.',
        color: C.INDIGO,
      },
    ];

    highlights.forEach((h, idx) => {
      const x = 0.8 + idx * 4.0;
      slide.addShape(pres.ShapeType.roundRect, {
        x: x,
        y: 4.95,
        w: 3.733,
        h: 1.75,
        rectRadius: 0.15,
        fill: { color: C.CARD_BG },
        line: { color: C.CARD_BORDER, width: 1 },
      });

      slide.addText(h.stat, {
        x: x + 0.2,
        y: 5.05,
        w: 3.333,
        h: 0.5,
        fontSize: 26,
        fontFace: FONT_FAMILY,
        bold: true,
        color: h.color,
      });
      slide.addText(h.label, {
        x: x + 0.2,
        y: 5.55,
        w: 3.333,
        h: 0.3,
        fontSize: 12,
        fontFace: FONT_FAMILY,
        bold: true,
        color: C.TEXT_MAIN,
      });
      slide.addText(h.sub, {
        x: x + 0.2,
        y: 5.85,
        w: 3.333,
        h: 0.7,
        fontSize: 10,
        fontFace: FONT_FAMILY,
        color: C.TEXT_MUTED,
        lineSpacing: 14,
      });
    });

    slide.addNotes(
      'Our quantitative benchmark results confirm that ExpenseMate performs reliably and efficiently. Local database operations execute in under 40 milliseconds, AI responses arrive within 1.6 seconds, and our full Vitest test suite verified all 112 test cases with zero regressions.'
    );
  }

  // ==========================================
  // SLIDE 14: COMPARISON WITH EXPECTED OUTCOMES
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'RESULTS & ANALYSIS', 'Comparison with Expected Outcomes', 'Validating achievements against PRD requirements and architectural constraints', '14');

    // Left: Objectives Achieved
    slide.addShape(pres.ShapeType.roundRect, {
      x: 0.8,
      y: 1.9,
      w: 5.7,
      h: 4.8,
      rectRadius: 0.15,
      fill: { color: C.CARD_BG },
      line: { color: '86EFAC', width: 1.5 },
    });
    slide.addShape(pres.ShapeType.roundRect, {
      x: 1.1,
      y: 2.15,
      w: 2.5,
      h: 0.35,
      rectRadius: 0.15,
      fill: { color: C.TEAL_LIGHT },
    });
    slide.addText('OBJECTIVES ACHIEVED', {
      x: 1.1,
      y: 2.15,
      w: 2.5,
      h: 0.35,
      fontSize: 10,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEAL_DARK,
      align: 'center',
      valign: 'middle',
    });

    const achieved = [
      'Full-featured income, expense, category, and budget management delivered.',
      'Standalone AI chatbot enriched with verified backend affordability calculations.',
      'Cross-platform responsive client packaged for modern web and Android.',
      'Dedicated Admin portal with user management and feedback moderation lifecycle.',
      'Comprehensive 112-test suite establishing rock-solid stability and zero regressions.',
    ];
    slide.addText(achieved.map((a) => `✓  ${a}`).join('\n\n'), {
      x: 1.1,
      y: 2.7,
      w: 5.1,
      h: 3.8,
      fontSize: 13,
      fontFace: FONT_FAMILY,
      color: C.TEXT_MUTED,
      lineSpacing: 18,
    });

    // Right: Limitations & Design Choices
    slide.addShape(pres.ShapeType.roundRect, {
      x: 6.8,
      y: 1.9,
      w: 5.7,
      h: 4.8,
      rectRadius: 0.15,
      fill: { color: C.CARD_BG },
      line: { color: 'FDE68A', width: 1.5 },
    });
    slide.addShape(pres.ShapeType.roundRect, {
      x: 7.1,
      y: 2.15,
      w: 2.8,
      h: 0.35,
      rectRadius: 0.15,
      fill: { color: 'FEF3C7' },
    });
    slide.addText('SYSTEM CONSTRAINTS', {
      x: 7.1,
      y: 2.15,
      w: 2.8,
      h: 0.35,
      fontSize: 10,
      fontFace: FONT_FAMILY,
      bold: true,
      color: 'B45309',
      align: 'center',
      valign: 'middle',
    });

    const limitations = [
      'Deliberate exclusion of open-banking APIs to ensure total privacy [CONFIRM].',
      'In-memory SQLite persistence synchronized to dual disk files.',
      'Offline mutation replay currently relies on browser LocalStorage queues.',
      'AI assistant scope strictly constrained to educational financial guidance.',
      'Notification expense detection limited to on-device Android service.',
    ];
    slide.addText(limitations.map((l) => `•  ${l}`).join('\n\n'), {
      x: 7.1,
      y: 2.7,
      w: 5.1,
      h: 3.8,
      fontSize: 13,
      fontFace: FONT_FAMILY,
      color: C.TEXT_MUTED,
      lineSpacing: 18,
    });

    slide.addNotes(
      'Comparing our outcomes to the project requirements document, all core objectives have been fulfilled. The system intentionally avoids connecting to bank APIs to safeguard user privacy, ensuring that personal financial transactions never leave the secure boundary of the user application.'
    );
  }

  // ==========================================
  // SLIDE 15: CONCLUSION & FUTURE SCOPE
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.BG_LIGHT };
    addHeader(slide, 'RESULTS & ANALYSIS', 'Conclusion & Future Scope', 'Project takeaways and planned future technical expansions', '15');

    // Left: Conclusion
    slide.addShape(pres.ShapeType.roundRect, {
      x: 0.8,
      y: 1.9,
      w: 5.7,
      h: 4.8,
      rectRadius: 0.15,
      fill: { color: C.CARD_BG },
      line: { color: C.CARD_BORDER, width: 1 },
    });
    slide.addShape(pres.ShapeType.roundRect, {
      x: 1.1,
      y: 2.15,
      w: 2.5,
      h: 0.35,
      rectRadius: 0.15,
      fill: { color: C.TEAL_LIGHT },
    });
    slide.addText('PROJECT CONCLUSION', {
      x: 1.1,
      y: 2.15,
      w: 2.5,
      h: 0.35,
      fontSize: 10,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEAL_DARK,
      align: 'center',
      valign: 'middle',
    });

    const conclusions = [
      'Successfully developed ExpenseMate, an all-in-one personal finance suite.',
      'Empowers individuals with clear cash flow oversight, budget alerts, and savings goals.',
      'Pioneered strict AI isolation: advice grounded in factual math without DB access.',
      'Proved reliability with 112 automated unit, integration, and security tests.',
      'Built a production-ready mobile and web system for KMCT IETM academic review.',
    ];
    slide.addText(conclusions.map((c) => `✓  ${c}`).join('\n\n'), {
      x: 1.1,
      y: 2.7,
      w: 5.1,
      h: 3.8,
      fontSize: 13,
      fontFace: FONT_FAMILY,
      color: C.TEXT_MUTED,
      lineSpacing: 18,
    });

    // Right: Future Scope
    slide.addShape(pres.ShapeType.roundRect, {
      x: 6.8,
      y: 1.9,
      w: 5.7,
      h: 4.8,
      rectRadius: 0.15,
      fill: { color: C.CARD_BG },
      line: { color: C.CARD_BORDER, width: 1 },
    });
    slide.addShape(pres.ShapeType.roundRect, {
      x: 7.1,
      y: 2.15,
      w: 2.5,
      h: 0.35,
      rectRadius: 0.15,
      fill: { color: 'EFF6FF' },
    });
    slide.addText('FUTURE ENHANCEMENTS', {
      x: 7.1,
      y: 2.15,
      w: 2.5,
      h: 0.35,
      fontSize: 10,
      fontFace: FONT_FAMILY,
      bold: true,
      color: '1D4ED8',
      align: 'center',
      valign: 'middle',
    });

    const futureScope = [
      'Account Aggregator (AA) framework integration for consent-driven statement sync.',
      'On-device machine learning for predictive recurring subscription detection.',
      'Native iOS application distribution using Capacitor and Swift plugins.',
      'Multi-currency support with automated real-time exchange rate updates.',
      'Exportable financial audit reports in branded PDF and Excel formats.',
    ];
    slide.addText(futureScope.map((f) => `→  ${f}`).join('\n\n'), {
      x: 7.1,
      y: 2.7,
      w: 5.1,
      h: 3.8,
      fontSize: 13,
      fontFace: FONT_FAMILY,
      color: C.TEXT_MUTED,
      lineSpacing: 18,
    });

    slide.addNotes(
      'In conclusion, ExpenseMate demonstrates how modern web technologies and isolated AI can work together to provide intelligent, privacy-first personal finance tracking. Future enhancements will explore consent-based Account Aggregator integration, iOS support, and predictive recurring expense detection.'
    );
  }

  // ==========================================
  // SLIDE 16: THANK YOU & Q&A
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.NAVY_DARK };

    slide.addText('THANK YOU', {
      x: 0.8,
      y: 1.4,
      w: 11.733,
      h: 0.9,
      fontSize: 46,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEXT_WHITE,
      align: 'center',
    });

    slide.addText('Questions & Discussion', {
      x: 0.8,
      y: 2.3,
      w: 11.733,
      h: 0.5,
      fontSize: 22,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEAL,
      align: 'center',
    });

    // Central Card with Project & Team Summary
    slide.addShape(pres.ShapeType.roundRect, {
      x: 2.366,
      y: 3.0,
      w: 8.6,
      h: 3.65,
      rectRadius: 0.15,
      fill: { color: '132238' },
      line: { color: '203A5F', width: 1 },
    });

    slide.addText('ExpenseMate — Personal Finance Management System', {
      x: 2.566,
      y: 3.15,
      w: 8.2,
      h: 0.4,
      fontSize: 16,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEXT_WHITE,
      align: 'center',
    });

    slide.addText('Department of Computer Applications (BCA Honours)\nKMCT Institute of Emerging Technology and Management (KMCT IETM), Mukkam\nAffiliated to APJ Abdul Kalam Technological University (KTU)', {
      x: 2.566,
      y: 3.6,
      w: 8.2,
      h: 0.85,
      fontSize: 12.5,
      fontFace: FONT_FAMILY,
      color: '94A3B8',
      align: 'center',
      lineSpacing: 18,
    });

    slide.addShape(pres.ShapeType.line, {
      x: 3.666,
      y: 4.6,
      w: 6.0,
      h: 0,
      line: { color: '203A5F', width: 1 },
    });

    slide.addText('Under the Guidance of:\nMs. Aysha Hanna A T (Assistant Professor)', {
      x: 2.566,
      y: 4.75,
      w: 8.2,
      h: 0.55,
      fontSize: 13,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEXT_WHITE,
      align: 'center',
      lineSpacing: 18,
    });

    slide.addText('Presented by: Sayed Sinan  |  Muhammad Althaf  |  Muhammad Rizwan', {
      x: 2.566,
      y: 5.4,
      w: 8.2,
      h: 0.4,
      fontSize: 13.5,
      fontFace: FONT_FAMILY,
      bold: true,
      color: C.TEAL,
      align: 'center',
    });

    slide.addText('TRACK  •  PLAN  •  SAVE  |  October 2026', {
      x: 2.566,
      y: 5.95,
      w: 8.2,
      h: 0.35,
      fontSize: 11,
      fontFace: FONT_FAMILY,
      color: '64748B',
      align: 'center',
    });

    slide.addNotes(
      'Thank you to our respected project guide Ms. Aysha Hanna A T, faculty members, and the evaluation panel for your time and guidance throughout this mini project. We now welcome any questions, observations, and feedback regarding ExpenseMate.'
    );
  }

  // Write presentation to file
  const fileName = 'ExpenseMate_Presentation.pptx';
  await pres.writeFile({ fileName });
  console.log(`Presentation successfully created: ${fileName}`);
}

buildPresentation().catch((err) => {
  console.error('Failed to create presentation:', err);
  process.exit(1);
});

