# Maths Commons

Static bilingual site for GitHub Pages. Serve this directory with a static server or open index.html. No build step. KaTeX is served from assets/katex under its included licence.

## Content

- Add handouts, videos, practice problems with bilingual hints and completed journal entries in data/resources.js. Verify asset paths including case. Shared handouts count once across subjects.
- data/articles.js contains a blank article schema. Add only reviewed bilingual entries with an ID and published status. Use plain text with KaTeX delimiters, local diagrams with descriptive alt text, and references. Do not put private drafts in a public repository.
- worksheet.html is the shareable study sheet for the existing coin problem. Keep other notes view-only unless reuse has been authorised. This UI does not secure public assets.
- data/views.js stores per-video public counts checked together on the stated Shanghai date. js/impact.js computes totals. Only videos with a snapshot contribute. Do not infer unique learners from views.

## Privacy and checks

js/community.js retrieves public discussion fields as weekly problems or the board approach the viewport. Client screening is limited. Review existing public posts and enforce moderation, column permissions and write policies in Supabase independently. Do not put privileged keys in this repository.

Before publication check English and Chinese navigation, both motion settings, the two hint sequences, worksheet printing and saving, handout navigation and counts. Use mock responses for board write tests.
