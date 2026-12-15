import { readFileSync, writeFileSync } from 'node:fs';

const data = JSON.parse(readFileSync('portfolio_data.json', 'utf8'));
const ids = ['graphrag', 'kannada', 'guardrails', 'n8n-rag'];
const projects = ids.map((id) => data.projects.find((p) => p.id === id));
const num = (n) => String(n).padStart(2, '0');
const esc = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const title = (p) => esc(p.name) + (p.id === 'kannada' ? ' with QLoRA' : '');
const link = (p) => `fieldnotes/cases/${p.id}.html`;
const icons = {
  arrow: '<path d="M5 12h14m-7-7 7 7-7 7"/>',
  upRight: '<path d="M5 19 19 5M6 5h13v13"/>',
  pause: '<path d="M9 6v12m6-12v12" stroke-width="3"/>',
  play: '<path d="M7 4v16l13-8z" fill="currentColor" stroke="none"/>',
  replay: '<path d="M3 4v6h6M3.7 10a8.4 8.4 0 1 1 .9 6"/>',
  menu: '<path d="M3 8h18M3 16h18"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  github:
    '<path fill="currentColor" stroke="none" d="M12 .7C5.65.7.5 5.85.5 12.2c0 5.08 3.3 9.39 7.86 10.91.58.11.78-.25.78-.55v-2.14c-3.2.69-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.02 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.16 1.18.92-.26 1.9-.38 2.88-.38s1.96.12 2.88.38c2.19-1.49 3.16-1.18 3.16-1.18.62 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.13c0 .3.21.66.79.55a11.51 11.51 0 0 0-3.63-22.4Z"/>',
};
function icon(name, cls = '') {
  return `<svg class="icon ${cls}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true">${icons[name]}</svg>`;
}

const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-22 -22 44 44" fill="none" stroke="#1945f4" stroke-width="1.5">${Array.from({ length: 12 }, (_, i) => `<ellipse rx="8.3" ry="20" transform="rotate(${i * 15})"/>`).join('')}</svg>`;

function start(pageTitle, desc, study = false) {
  const home = study ? '../../' : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,follow">
<meta name="theme-color" content="#fafaf8">
<title>${pageTitle}</title>
<meta name="description" content="${esc(desc)}">
<link rel="icon" href="${home}fieldnotes/art/mark.svg" type="image/svg+xml">
<link rel="preload" href="${home}fieldnotes/lib/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${home}fieldnotes/lib/serif.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${home}fieldnotes/design.css">
<script type="module" src="${home}fieldnotes/site.js"></script>
</head>
<body id="overview">
<a class="skip" href="#main">Skip to content</a>
<header class="mast">
  <div class="wrap bar">
    <a href="${home}#overview" class="brand" aria-label="SMB · ${esc(data.name)} home"><img src="${home}fieldnotes/art/mark.svg" alt="" width="39" height="39">SMB</a>
    <nav id="navigation" aria-label="Main navigation">
      ${['Overview', 'Projects', 'Graph Lab', 'About'].map((text, i) => `<a href="${home}#${['overview', 'projects', 'lab', 'about'][i]}"${i === (study ? 1 : 0) ? ' aria-current="location"' : ''}>${text}</a>`).join('\n      ')}
    </nav>
    <a href="${home}#contact" class="pill dark">Get in touch ${icon('upRight')}</a>
    <button class="circle menu" aria-label="Navigation menu" aria-expanded="false" aria-controls="navigation" hidden>${icon('menu')}${icon('close')}</button>
  </div>
</header>
<main id="main">`;
}
const social = `<div class="social">
  <a href="${data.github}">GitHub ${icon('upRight')}</a>
  <a href="${data.linkedin}">LinkedIn ${icon('upRight')}</a>
</div>`;
function motion() {
  return `<button type="button" class="circle motion" hidden title="Pause motion" aria-label="Pause motion">${icon('pause')}${icon('play')}</button>`;
}

const hero = `<section class="wrap hero" aria-labelledby="name">
  <div class="intro">
    <div class="byline micro"><img src="assets/sharath-lockscreen.webp" width="44" height="44" alt="Portrait of ${esc(data.name)}"><span>B.E. Student</span><b></b>${esc(data.location)}</div>
    <h1 id="name">${esc(data.name)} <em>AI &amp; Data Science</em></h1>
    <p>I build AI systems that connect facts across documents, answer questions in Kannada, and check the reliability of language models.</p>
    <div class="actions">
      <a class="pill primary" href="#projects">Explore projects ${icon('arrow', 'down')}</a>
      <a class="external" href="${data.github}">${icon('github')} GitHub ${icon('upRight')}</a>
    </div>
  </div>
  <figure class="graph">
    <div class="field">
      <img width="1440" height="1140" src="fieldnotes/art/network.webp" fetchpriority="high" alt="A blue particle knot with a network of linked nodes.">
    </div>
    <figcaption>
      <span class="micro"><span>Fig. 01</span> Knowledge graph</span>
      <div class="controls">
        <span class="drag" aria-hidden="true">Drag to rotate</span>
        <button class="circle replay" hidden aria-label="Replay graph assembly" title="Replay graph assembly">${icon('replay')}</button>
        ${motion()}
      </div>
    </figcaption>
  </figure>
</section>`;

const topics = ['Graph retrieval', 'Fine-tuning', 'Model evaluation', 'Automation'];
const cards = `<section class="wrap block projects" id="projects" aria-labelledby="project-title">
  <div class="heading">
    <h2 id="project-title">Selected projects<sup class="micro">(${num(projects.length)})</sup></h2>
    <div class="controls steps" hidden>
      <button class="circle prev" aria-label="Previous project" aria-controls="rail">${icon('arrow', 'left')}</button>
      <button class="circle next" aria-label="Next project" aria-controls="rail">${icon('arrow')}</button>
    </div>
  </div>
  <div class="rail" id="rail" role="region" aria-label="Case studies">
    <div class="track">
      ${projects
        .map(
          (p, i) => `<article class="slide">
        <a href="${link(p)}" draggable="false">
          <div class="cover">
            <img src="fieldnotes/art/${p.id}.svg" alt="" width="720" height="460" draggable="false">
            <span class="number micro">${num(i + 1)}</span>
            <span class="jump">${icon('upRight')}</span>
          </div>
          <div class="category micro">${topics[i]}</div>
          <h3>${title(p)}</h3>
          <p>${esc(p.summary)}</p>
        </a>
      </article>`
        )
        .join('\n      ')}
    </div>
  </div>
  <span id="status" class="sr-only" role="status" aria-atomic="true"></span>
</section>`;

const lab = `<section class="wrap block lab" id="lab" aria-labelledby="lab-title">
  <div class="heading">
    <h2 id="lab-title">Graph Lab</h2>
    <span class="micro">Illustrative GraphRAG trace</span>
  </div>
  <div class="experiment">
    <div class="experiment-copy">
      <h3>From a question<br>to its <em>evidence.</em></h3>
      <p>Follow two connections through my project notes. This example uses fixed text and runs entirely in your browser.</p>
      <a class="text-link" href="${link(projects[0])}">Read the GraphRAG case study ${icon('upRight')}</a>
    </div>
    <div class="walk">
      <div class="tabs" hidden>
        ${['Query', 'Graph', 'Evidence'].map((label, i) => `<button id="step-${i}" aria-controls="panel-${i}"><span>${num(i + 1)}</span> ${label}</button>`).join('')}
      </div>
      <div class="panels">
        <section id="panel-0">
          <h4 class="micro">Query</h4>
          <p class="question">Which database retrieves passages for the document workflow that uses Gemini?</p>
          <p>Start with the fact we know. Gemini generates the answer. We need to identify the workflow first, then find its retrieval step.</p>
        </section>
        <section id="panel-1">
          <h4 class="micro">Graph</h4>
          <ol class="hops">
            <li><span>Gemini</span> generates answers for</li>
            <li><span>Document Q&amp;A with n8n</span> retrieves passages from</li>
            <li><span>ChromaDB</span></li>
          </ol>
          <p>The workflow links the language model to the database.</p>
        </section>
        <section id="panel-2">
          <h4 class="micro">Evidence</h4>
          <p class="answer">The database is <strong>ChromaDB.</strong></p>
          <ol class="sources">
            <li>In the n8n workflow, Gemini generates the response.</li>
            <li>That same workflow retrieves relevant passages from ChromaDB.</li>
          </ol>
          <a href="${link(projects[3])}#method" class="text-link">Source · Document Q&amp;A method ${icon('upRight')}</a>
        </section>
      </div>
      <button hidden class="advance"></button>
    </div>
  </div>
</section>`;

const edu = data.education;
const about = `<section class="wrap block about" id="about" aria-labelledby="about-title">
  <div class="portrait">
    <img src="assets/sharath-lockscreen.webp" width="940" height="940" loading="lazy" alt="${esc(data.name)}">
    <p class="micro">${icon('pin')}${esc(data.location)}</p>
  </div>
  <div class="bio">
    <h2 id="about-title">About <em>me</em></h2>
    <p>I’m Sharath, an engineering student in Karnataka. My projects explore how language models use evidence and when they should say “I don’t know.”</p>
    <div class="education">
      <h3 class="micro">Education · Expected ${edu.expected_graduation}</h3>
      <p>${esc(edu.degree)}</p>
      <span>${esc(edu.college)}<br>${esc(edu.university)}</span>
    </div>
    <details><summary>Certifications</summary>
      <ul>${data.certifications.map((c) => `<li>${esc(c.title)} <span>· ${esc(c.issuer)}</span></li>`).join('')}</ul>
    </details>
    <details><summary>Tools &amp; technologies</summary>
      <ul>${Object.values(data.skills)
        .map((group) => `<li>${esc(group.join(' · '))}</li>`)
        .join('')}</ul>
    </details>
  </div>
</section>`;
function end(study = false) {
  return `</main>
<footer id="contact">
  ${study ? '' : '<div id="fluted" aria-hidden="true"></div>'}
  <div class="wrap">
    <h2>Get in <em>touch.</em></h2>
    <a class="email" href="mailto:${data.email}">${esc(data.email)} ${icon('upRight')}</a>
    <div class="footline">
      ${social}
      <div class="controls">${study ? '' : motion()}<a href="#overview" class="back">Back to top ${icon('arrow', 'up')}</a></div>
    </div>
  </div>
</footer>
</body>
</html>`;
}

const notes = {
  graphrag: [
    'I extracted entities and relationships from the documents and stored them in a knowledge graph. A node represents an entity, such as a person or a place. A link describes how two entities relate.',
    'Specialized agents follow those links to gather connected facts. A language model running locally then uses that context to write an answer.',
    'The path depends on what the graph contains. If a relationship is missing, following the graph alone cannot recover that link. This approach focuses on questions that need several facts.',
  ],
  kannada: [
    'I curated 300+ instructions in native Kannada about Karnataka public services. Some questions deliberately lacked enough information to answer, so the examples also taught the model when to decline.',
    'I used 4-bit QLoRA to fine-tune a 2B–4B parameter open-source model within a 16 GB GPU budget. I compared the original and tuned models on factual accuracy, use of Kannada script, appropriate refusals and chrF++, a measure of text overlap.',
    'The comparison tests a prototype on a specific subject. A fluent answer or a close match to a reference can still miss a policy detail. Check official sources before relying on an answer.',
  ],
  guardrails: [
    'I used Ragas and DeepEval to automate checks for unsupported answers, prompt injection and changes in model behavior. I added checks to the continuous integration workflow so a regression can surface before deployment.',
    'I also built a FastAPI proxy. It uses Pydantic and Guardrails AI to validate outputs as they pass through the proxy.',
    'The tests can flag failures they cover. A new prompt may still trigger unexpected behavior, and passing the checks cannot guarantee a safe or accurate response.',
  ],
  'n8n-rag': [
    'I used n8n to connect the stages of document Q&A. The workflow ingests and indexes files, retrieves relevant passages from ChromaDB, then passes that context to Gemini to generate a response.',
    'I added structured JSON validation so the next step in the workflow can read the output in a predictable format.',
    'JSON validation checks the structure of the answer. It cannot establish whether a claim is true. If retrieval misses the relevant passage, the generated answer may lack the evidence it needs.',
  ],
};
function study(p, i) {
  const [first, second, scope] = notes[p.id],
    next = projects[(i + 1) % projects.length];
  return `${start(title(p) + ' — ' + esc(data.name), p.summary, true)}
<article class="wrap study">
  <a href="../../#projects" class="text-link">${icon('arrow', 'left')} All projects</a>
  <div class="study-top">
    <div>
      <p class="micro">Case study ${num(i + 1)} / ${topics[i]}</p>
      <h1>${title(p)}</h1>
      <p>${esc(p.summary)}</p>
    </div>
    <img src="../art/${p.id}.svg" alt="" width="720" height="460">
  </div>
  <div class="study-body">
    <aside><h2 class="micro">Built with</h2>
      <ul>${p.tech_stack.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      ${p.github ? `<a class="text-link" href="${p.github}">Source on GitHub ${icon('upRight')}</a>` : ''}
      ${i === 0 ? `<a class="text-link" href="../../#lab">Explore Graph Lab ${icon('upRight')}</a>` : ''}
    </aside>
    <div>
      <section><h2>Problem</h2><p>${esc(p.problem)}</p></section>
      <section id="method"><h2>Method</h2><p>${esc(first)}</p><p>${esc(second)}</p></section>
      <section><h2>Limitations</h2><p>${esc(scope)}</p></section>
    </div>
  </div>
  <a class="next-study" href="${next.id}.html"><span class="micro">Next project</span><span>${title(next)} ${icon('arrow')}</span></a>
</article>
${end(true)}`;
}

export function pages() {
  writeFileSync('public/fieldnotes/art/mark.svg', mark);
  writeFileSync(
    'public/index.html',
    [
      start(
        esc(data.name) + ' — Applied AI &amp; Data Science',
        'AI and data science projects by Sharath M B, covering graph retrieval, Kannada fine-tuning, language model evaluation and document Q&A.'
      ),
      hero,
      cards,
      lab,
      about,
      end(),
    ].join('\n') + '\n'
  );
  projects.forEach((p, i) =>
    writeFileSync(
      'public/' + link(p),
      study(p, i)
        .trimEnd()
        .replace(/[ \t]+$/gm, '') + '\n'
    )
  );
}
