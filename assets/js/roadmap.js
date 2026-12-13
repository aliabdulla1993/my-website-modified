/*=============== TWO HORIZONTAL ROADMAPS & CREDENTIALS ===============*/
(() => {
   const eduTrackEl = document.getElementById('roadmap-edu-horizontal');
   const careerTrackEl = document.getElementById('roadmap-career-horizontal');
   const inspectorEl = document.getElementById('roadmap-inspector');
   if (!eduTrackEl || !careerTrackEl || !inspectorEl) return;

   const MILESTONES = [
      {
         id: 'bsc-civil',
         track: 'education',
         period: '2011 – 2015',
         title: 'BSc Civil Engineering',
         org: 'Cyprus International University',
         badges: ['High Honours', 'ULYP Full Scholarship'],
         projects: [],
         summary: 'Completed undergraduate civil engineering studies with High Honours on a ULYP full scholarship, building core structural mechanics, surveying, and geotechnics foundations while volunteering in scholarship outreach (2011–2015) and receiving a UNRWA Certificate of Appreciation (2013).',
         highlights: [
            'BSc Civil Engineering · High Honours (2011–2015)',
            'ULYP full undergraduate scholarship (September 2011)',
            'Certificate of Appreciation — UNRWA English education programme (September 2013)',
            'Scholarship Outreach Volunteer — Unite Lebanon Youth Project'
         ],
         relatedHref: 'visualisations.html',
         relatedLabel: 'Explore Structural Mechanics Visualisations'
      },
      {
         id: 'msc-structural',
         track: 'education',
         period: '2017 – 2019',
         title: 'MSc Structural Engineering',
         org: 'Budapest University of Technology & Economics (BME), Hungary',
         badges: ['Distinction', 'Stipendium Hungaricum', 'BME Model UN Delegate'],
         projects: [],
         summary: 'Awarded the Stipendium Hungaricum scholarship for postgraduate structural engineering at BME, graduating with Distinction while representing BME as a Model United Nations delegate.',
         highlights: [
            'MSc Structural Engineering · Distinction (2017–2019)',
            'Stipendium Hungaricum Scholarship (August 2017)',
            'BME Model United Nations delegate',
            'Advanced finite element analysis, RC & steel structural mechanics'
         ],
         relatedHref: 'tools.html#demo-beam-calc',
         relatedLabel: 'Try Beam Quick Check Tool'
      },
      {
         id: 'msc-ai',
         track: 'education',
         period: '2024 – 2026',
         title: 'MSc Computer Science with AI',
         org: 'University of Wolverhampton, UK',
         badges: ['Merit', 'Mott MacDonald Scholarship'],
         projects: [],
         summary: 'Supported by a Mott MacDonald scholarship (April 2024), completed MSc Computer Science with AI with Merit, connecting software engineering, Python pipelines, and applied AI with civil and structural delivery.',
         highlights: [
            'MSc Computer Science with AI · Merit (2024–2026)',
            'Mott MacDonald postgraduate scholarship (April 2024)',
            'Focus on Python engineering automation, data workflows, and applied AI'
         ],
         relatedHref: 'courses.html',
         relatedLabel: 'Browse Python & AI Course Track'
      },
      {
         id: 'danash-site',
         track: 'career',
         period: '2015 – 2017',
         title: 'Site Engineer',
         org: 'Danash Contracting & Trading, Lebanon',
         badges: ['Roads & Infrastructure', 'Site Levels & Budget'],
         projects: ['Saida Infrastructure (£37M)'],
         summary: 'Supervised roads and civil infrastructure works on site, managed survey levels and setting out, and supported project budgeting and construction delivery on major coastal infrastructure.',
         highlights: [
            'Project: Saida Infrastructure (£37M)',
            'Supervised roads and civil infrastructure construction works',
            'Managed site levels, setting out, and quality checks',
            'Supported project budgeting and contractor delivery coordination'
         ],
         relatedHref: 'visualisations.html#vis-retaining-lab',
         relatedLabel: 'Open Civil & Retaining Concept Visualiser'
      },
      {
         id: 'mm-bim',
         track: 'career',
         period: '2019 – 2022',
         title: 'Structural Engineer / BIM Coordinator',
         org: 'Mott MacDonald, Hungary & UK',
         badges: ['2nd Place Dynamo Hackathon 2020'],
         projects: ['HS2 UK Heavy RC', 'Carlisle Flood Alleviation (£75M)'],
         summary: 'Delivered reinforced-concrete design and coordinated multidisciplinary BIM models across major UK infrastructure programmes, earning 2nd place in the Mott MacDonald Dynamo Hackathon (Nov 2020).',
         highlights: [
            'Projects: HS2 UK Heavy RC & Carlisle Flood Alleviation (£75M)',
            'Delivered RC design in Eurocodes / British Standards',
            'Multidisciplinary BIM model coordination (Revit, Civil 3D, MicroStation)',
            '2nd Place — Mott MacDonald Dynamo Hackathon (November 2020)'
         ],
         relatedHref: 'tools.html',
         relatedLabel: 'View Dynamo & BIM Scripts'
      },
      {
         id: 'mmb-structural',
         track: 'career',
         period: '2022 – Present',
         title: 'Structural Engineer',
         org: 'Mott MacDonald Bentley (MMB), UK',
         badges: ['UK Water Infrastructure', 'Temporary Works'],
         projects: ['Bidford-on-Avon STW (£18M)', 'Roundhill STW (£25M)'],
         summary: 'Leading structural design, programme planning, multidisciplinary BIM coordination, temporary works interfaces, cost control, and technical stakeholder management across UK water treatment infrastructure.',
         highlights: [
            'Projects: Bidford-on-Avon STW (£18M) & Roundhill STW (£25M)',
            'Structural design for RC liquid-retaining tanks, foundations, and retaining structures',
            'Temporary works, CDM 2015, low-carbon design, and technical review',
            'Programme planning, cost control, and client/stakeholder leadership'
         ],
         relatedHref: 'tools.html#demo-rebar-calc',
         relatedLabel: 'Open RC Bar Spacing Helper'
      },
      {
         id: 'ceng-leadership',
         track: 'career',
         period: '2026+',
         title: 'Chartered Engineer & Computational Leadership',
         org: 'CEng MICE — Institution of Civil Engineers',
         badges: ['CEng MICE', 'AI-Driven Structural Engineering', 'BIM Automation', 'Low-Carbon Design'],
         projects: [],
         summary: 'Chartered Engineer and Chartered Member of the Institution of Civil Engineers (Issued November 2026), combining chartered structural judgment with BIM automation, Python/Dynamo workflows, and low-carbon infrastructure design.',
         highlights: [
            'Chartered Engineer (CEng MICE) — Institution of Civil Engineers (Nov 2026)',
            'National Water Hygiene (EUSR, 2026–2029) & CSCS (CITB, 2022–2027)',
            'Bridging structural engineering, BIM automation, and low-carbon design'
         ],
         relatedHref: 'tools.html',
         relatedLabel: 'Explore Engineering Tools & Hub'
      }
   ];

   let selectedId = 'mmb-structural';

   const escapeHtml = (v) => String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

   const buildStepHtml = (item) => {
      const isEdu = item.track === 'education';
      const stepCls = isEdu ? 'roadmap-step--edu' : 'roadmap-step--career';
      const cardCls = isEdu ? 'roadmap-card--edu' : 'roadmap-card--career';
      const selectedCls = item.id === selectedId ? 'is-selected' : '';
      return `
         <div class="roadmap-step ${stepCls} ${selectedCls}" data-id="${escapeHtml(item.id)}">
            <button type="button" class="roadmap-step__node" data-id="${escapeHtml(item.id)}" aria-label="Select ${escapeHtml(item.period)} ${escapeHtml(item.title)}">
               <span class="roadmap-step__dot" aria-hidden="true"></span>
               <span>${escapeHtml(item.period)}</span>
            </button>
            <button type="button" class="roadmap-card ${cardCls}" data-id="${escapeHtml(item.id)}" aria-pressed="${item.id === selectedId ? 'true' : 'false'}">
               <h4 class="roadmap-card__title">${escapeHtml(item.title)}</h4>
               <p class="roadmap-card__org">${escapeHtml(item.org)}</p>
               ${item.projects.length ? `
                  <ul class="roadmap-card__projects">
                     ${item.projects.map(p => `<li>${escapeHtml(p)}</li>`).join('')}
                  </ul>
               ` : ''}
               <div class="roadmap-card__badges">
                  ${item.badges.map(b => `<span class="roadmap-badge">${escapeHtml(b)}</span>`).join('')}
               </div>
            </button>
         </div>
      `;
   };

   const renderTracks = () => {
      const eduItems = MILESTONES.filter(m => m.track === 'education');
      const careerItems = MILESTONES.filter(m => m.track === 'career');
      eduTrackEl.innerHTML = eduItems.map(buildStepHtml).join('');
      careerTrackEl.innerHTML = careerItems.map(buildStepHtml).join('');
   };

   const renderInspector = () => {
      const idx = MILESTONES.findIndex(m => m.id === selectedId);
      const item = MILESTONES[idx >= 0 ? idx : 0];
      const trackLabel = item.track === 'education' ? 'Education Pathway' : 'Career & Selected Projects';
      const badgeCls = item.track === 'education' ? 'status-badge--starter' : 'status-badge--live';

      inspectorEl.innerHTML = `
         <div class="roadmap-inspector__top">
            <span class="status-badge ${badgeCls}">${escapeHtml(trackLabel)} · ${escapeHtml(item.period)}</span>
            <div class="roadmap-inspector__nav">
               <button type="button" class="roadmap-step-btn" id="roadmap-prev" aria-label="Previous milestone">
                  <i class="ri-arrow-left-s-line" aria-hidden="true"></i> Prev
               </button>
               <button type="button" class="roadmap-step-btn" id="roadmap-next" aria-label="Next milestone">
                  Next <i class="ri-arrow-right-s-line" aria-hidden="true"></i>
               </button>
            </div>
         </div>
         <div class="roadmap-inspector__body">
            <div>
               <h3 class="roadmap-inspector__title">${escapeHtml(item.title)}</h3>
               <p class="roadmap-inspector__meta">${escapeHtml(item.org)}</p>
               <p class="roadmap-inspector__summary">${escapeHtml(item.summary)}</p>
               <div class="hub-card__actions" style="margin-top: 1rem;">
                  <a href="${escapeHtml(item.relatedHref)}" class="hub-action-btn hub-action-btn--primary">
                     ${escapeHtml(item.relatedLabel)} <i class="ri-arrow-right-line" aria-hidden="true"></i>
                  </a>
               </div>
            </div>
            <div class="roadmap-inspector__list">
               <h4>Key Milestones &amp; Projects</h4>
               <ul>
                  ${item.highlights.map(h => `<li>• ${escapeHtml(h)}</li>`).join('')}
               </ul>
            </div>
         </div>
      `;

      const prevBtn = document.getElementById('roadmap-prev');
      const nextBtn = document.getElementById('roadmap-next');

      if (prevBtn) {
         prevBtn.addEventListener('click', () => {
            const nextIdx = (idx - 1 + MILESTONES.length) % MILESTONES.length;
            selectMilestone(MILESTONES[nextIdx].id);
         });
      }
      if (nextBtn) {
         nextBtn.addEventListener('click', () => {
            const nextIdx = (idx + 1) % MILESTONES.length;
            selectMilestone(MILESTONES[nextIdx].id);
         });
      }
   };

   const selectMilestone = (id) => {
      selectedId = id;
      document.querySelectorAll('.roadmap-step').forEach(step => {
         const active = step.dataset.id === id;
         step.classList.toggle('is-selected', active);
         const card = step.querySelector('.roadmap-card');
         if (card) card.setAttribute('aria-pressed', String(active));
      });
      renderInspector();
   };

   const handleSelectClick = (event) => {
      const target = event.target.closest('.roadmap-step__node, .roadmap-card');
      if (!target || !target.dataset.id) return;
      selectMilestone(target.dataset.id);
   };

   eduTrackEl.addEventListener('click', handleSelectClick);
   careerTrackEl.addEventListener('click', handleSelectClick);

   renderTracks();
   renderInspector();

   /*=============== CREDENTIALS TABS (HOME) ===============*/
   const credBtns = document.querySelectorAll('.js-cred-tab');
   const credPanels = document.querySelectorAll('.cred-panel');
   if (credBtns.length && credPanels.length) {
      credBtns.forEach(btn => {
         btn.addEventListener('click', () => {
            const targetId = btn.dataset.credTarget;
            credBtns.forEach(b => {
               const active = b === btn;
               b.classList.toggle('is-active', active);
               b.setAttribute('aria-pressed', String(active));
            });
            credPanels.forEach(panel => {
               if (panel.id === targetId) panel.removeAttribute('hidden');
               else panel.setAttribute('hidden', '');
            });
         });
      });
   }
})();
