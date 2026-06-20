#!/usr/bin/env python3
"""
Regenerates index.html by scanning this folder for quiz_*.json files (each
paired with a matching quiz_*.html of the same name) and listing them as
clickable cards.

Run manually any time a new quiz is added:
    python generate_index.py

start_quizzes.bat already calls this automatically before launching the
local server, so index.html always reflects whatever quiz_*.json/.html
pairs currently exist in this folder -- no manual edits to index.html
should be needed.
"""
import json
import os
import glob

HERE = os.path.dirname(os.path.abspath(__file__))


def discover_quizzes():
    quizzes = []
    for json_path in sorted(glob.glob(os.path.join(HERE, "quiz_*.json"))):
        base = os.path.splitext(os.path.basename(json_path))[0]
        html_path = os.path.join(HERE, base + ".html")
        if not os.path.exists(html_path):
            # Skip JSON files that have no matching HTML shell yet.
            continue
        try:
            with open(json_path, encoding="utf-8") as f:
                data = json.load(f)
        except (json.JSONDecodeError, OSError):
            continue

        questions = data.get("questions", [])
        categories = {}
        levels = {"Easy": 0, "Medium": 0, "Hard": 0}
        for q in questions:
            cat = q.get("category", "Uncategorized")
            categories[cat] = categories.get(cat, 0) + 1
            lvl = q.get("level")
            if lvl in levels:
                levels[lvl] += 1

        quizzes.append({
            "html_file": base + ".html",
            "title": data.get("title", base),
            "subtitle": data.get("subtitle", ""),
            "total": data.get("totalQuestions", len(questions)),
            "categories": categories,
            "levels": levels,
        })
    return quizzes


def escape(text):
    return (
        str(text)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def render_card(q):
    cat_html = "".join(
        f'<span class="cat-chip">{escape(cat)}: {count}</span>'
        for cat, count in q["categories"].items()
    )
    levels = q["levels"]
    level_html = (
        f'<span class="lvl-chip lvl-Easy">Easy {levels["Easy"]}</span>'
        f'<span class="lvl-chip lvl-Medium">Medium {levels["Medium"]}</span>'
        f'<span class="lvl-chip lvl-Hard">Hard {levels["Hard"]}</span>'
    )
    return f"""
    <a class="quiz-card" href="{escape(q['html_file'])}">
      <h2>{escape(q['title'])}</h2>
      <p class="quiz-subtitle">{escape(q['subtitle'])}</p>
      <div class="quiz-meta">
        <span class="total-chip">{q['total']} questions</span>
        {level_html}
      </div>
      <div class="cat-chips">{cat_html}</div>
    </a>"""


def build_html(quizzes):
    if quizzes:
        cards = "\n".join(render_card(q) for q in quizzes)
    else:
        cards = (
            '<p class="empty-state">No quizzes found yet. Generate one with the '
            '/mcq skill, then rerun start_quizzes.bat.</p>'
        )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Quiz Index</title>
  <link rel="stylesheet" href="layoutquiz.css" />
  <style>
    #themeToggle {{
      position: fixed; bottom: 20px; right: 20px; z-index: 2000;
      padding: 10px 18px; border: none; border-radius: 12px; cursor: pointer;
      font-weight: 700; font-size: 14px;
      background: rgba(255,255,255,0.12); color: var(--text);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(207,224,255,0.2);
      transition: .2s ease;
    }}
    #themeToggle:hover {{ background: rgba(255,255,255,0.2); }}
    body.light-mode {{
      --bg: #f0f4ff; --bg2: #e8eeff; --card: #ffffff; --text: #14213a;
      --muted: #4a5a80; --primary: #2563eb; --primary2: #1d4ed8;
      --border: #c5d5f5; --shadow: 0 14px 40px rgba(0,0,0,.10);
    }}
    body.light-mode {{
      background: linear-gradient(180deg, #eef2ff, #e0e8ff 70%, #d5e0ff);
    }}
    body.light-mode .topbar {{
      background: rgba(240,244,255,0.88);
      border-bottom-color: rgba(59,130,246,0.18);
    }}
    .quiz-list {{
      display: flex;
      flex-direction: column;
      gap: 18px;
    }}
    .quiz-card {{
      display: block;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 22px 26px;
      box-shadow: var(--shadow);
      text-decoration: none;
      color: var(--text);
      transition: border-color .15s ease, transform .15s ease;
    }}
    .quiz-card:hover {{
      border-color: var(--primary);
      transform: translateY(-2px);
    }}
    .quiz-card h2 {{
      margin: 0 0 6px;
      font-size: 18px;
      color: var(--text);
    }}
    .quiz-subtitle {{
      margin: 0 0 14px;
      color: var(--muted);
      font-size: 13px;
      line-height: 1.5;
    }}
    .quiz-meta {{
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 10px;
    }}
    .total-chip, .lvl-chip, .cat-chip {{
      font-size: 11px;
      font-weight: 700;
      letter-spacing: .03em;
      text-transform: uppercase;
      padding: 4px 10px;
      border-radius: 20px;
      background: rgba(91,140,255,0.15);
      color: var(--primary);
    }}
    .lvl-Easy {{ background: rgba(46,204,113,0.15); color: #2ecc71; }}
    .lvl-Medium {{ background: rgba(255,193,7,0.15); color: #ffc107; }}
    .lvl-Hard {{ background: rgba(255,93,93,0.15); color: #ff5d5d; }}
    .cat-chips {{
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }}
    .cat-chip {{
      background: rgba(255,255,255,0.05);
      color: var(--muted);
      text-transform: none;
      font-weight: 600;
      letter-spacing: 0;
    }}
    .empty-state {{
      color: var(--muted);
      text-align: center;
      padding: 40px 0;
    }}
  </style>
</head>
<body>

  <header class="topbar">
    <div class="topbar-inner">
      <div class="top-info">
        <div class="stats-row">
          <div class="stat">Quizzes available: <span>{len(quizzes)}</span></div>
        </div>
      </div>
    </div>
  </header>

  <main class="container">
    <section class="hero">
      <h1>Quiz Index</h1>
      <p class="subtitle">Select a quiz to start. This page regenerates automatically each time start_quizzes.bat runs.</p>
    </section>

    <section class="panel">
      <div class="quiz-list">
        {cards}
      </div>
    </section>

    <div class="footer-space"></div>
  </main>

  <button id="themeToggle" onclick="toggleTheme()">Light mode</button>

  <script>
    function toggleTheme() {{
      const body = document.body;
      const btn = document.getElementById('themeToggle');
      body.classList.toggle('light-mode');
      btn.textContent = body.classList.contains('light-mode') ? 'Dark mode' : 'Light mode';
    }}
  </script>
</body>
</html>
"""


def main():
    quizzes = discover_quizzes()
    html = build_html(quizzes)
    out_path = os.path.join(HERE, "index.html")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"index.html regenerated with {len(quizzes)} quiz(zes).")


if __name__ == "__main__":
    main()
