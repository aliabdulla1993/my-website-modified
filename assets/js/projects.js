/* Homepage project showcase, backed by SITE_DATA.projects. */
(() => {
   const featuredContainer = document.getElementById('featured-project');
   const projectList = document.getElementById('project-list');
   const filterBar = document.getElementById('project-filters');
   const count = document.getElementById('project-count');
   if (!featuredContainer || !projectList || !filterBar || !count) return;

   const projects = Array.isArray(window.SITE_DATA?.projects) ? window.SITE_DATA.projects : [];
   const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
   let activeCategory = 'All';
   const showcaseSection = document.getElementById('hub');
   if (showcaseSection) showcaseSection.hidden = projects.length === 0;
   filterBar.hidden = projects.length < 2;
   count.hidden = projects.length < 2;

   const escapeHtml = value => String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

   const safeUrl = (value, projectId) => {
      if (!value) return '';
      try {
         const url = new URL(value, document.baseURI);
         if (url.protocol === 'https:' || (url.protocol === 'http:' && url.origin === location.origin)) {
            return url.href;
         }
      } catch {
         console.warn(`Invalid URL for project "${projectId}".`);
         return '';
      }
      console.warn(`Unsupported URL for project "${projectId}".`);
      return '';
   };

   const projectHash = project => `#project-${encodeURIComponent(project.id)}`;
   const technologies = project => Array.isArray(project.technologies) ? project.technologies : [];
   const tags = project => `
      <ul class="project-tags" aria-label="Technologies">
         ${technologies(project).map(tech => `<li>${escapeHtml(tech)}</li>`).join('')}
      </ul>`;

   const workflowSteps = project => Array.isArray(project.workflow)
      ? project.workflow.filter(step => step && typeof step.label === 'string' && step.label.trim())
      : [];

   const workflow = (project, fallback = false) => {
      const steps = workflowSteps(project);
      const category = String(project.category || '').toLowerCase();
      const defaultInput = /bim|revit|model/.test(category) ? 'Model input'
         : /data|quantity|schedule/.test(category) ? 'Source data' : 'Engineering input';
      const items = steps.length ? steps : [
         { label: defaultInput, detail: 'Start with project data' },
         { label: 'Automation', detail: 'Apply the workflow' },
         { label: 'Review output', detail: 'Check before use' }
      ];
      return `<ol class="project-workflow${fallback ? ' project-workflow--visual' : ''}">
         ${items.map((step, index) => `<li>
            <span class="project-workflow__number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
            <span><strong>${escapeHtml(step.label)}</strong>${step.detail ? `<small>${escapeHtml(step.detail)}</small>` : ''}</span>
         </li>`).join('')}
      </ol>`;
   };

   const conceptualMedia = (project, notice = '') => `
      <div class="project-visual project-visual--concept">
         <div class="concept-header">
            <span>${notice ? `${escapeHtml(notice)} / ` : ''}Conceptual workflow</span>
            <span aria-hidden="true">C&amp;C / ${escapeHtml(project.category)}</span>
         </div>
         <svg class="concept-structure" viewBox="0 0 640 220" fill="none" aria-hidden="true">
            <g stroke="currentColor" stroke-linejoin="round">
               <path d="M75 132 278 204 560 93 358 23Z" stroke-width="2"/>
               <path d="M75 132V88L358 5 560 65V93M278 204V160L560 65M75 88 278 160 560 65" stroke-width="1.5"/>
               <path d="M126 106 329 178M177 91 380 160M228 76 431 143M279 61 482 126M330 46 533 109" opacity=".5"/>
               <path d="M126 106 177 124 177 91M177 124 228 76M177 124 228 142 228 76M228 142 279 61M228 142 278 160 330 46" opacity=".7"/>
            </g>
            <g fill="#22d3ee"><circle cx="75" cy="132" r="3"/><circle cx="278" cy="204" r="3"/><circle cx="560" cy="93" r="3"/><circle cx="358" cy="23" r="3"/></g>
         </svg>
         ${workflow(project, true)}
      </div>`;

   const bimElements = visual => {
      const elements = visual?.elements;
      if (!Array.isArray(elements) || elements.some(item => !item || typeof item.name !== 'string'
         || !Array.isArray(item.parameters) || item.parameters.some(param => !param || typeof param.name !== 'string'))) return [];
      return elements.slice(0, 4);
   };
   const missingParameters = element => element.parameters.filter(param => !String(param.value ?? '').trim());
   const parameterRows = element => element.parameters.map(param => {
      const value = String(param.value ?? '').trim();
      return `<div class="demo-parameter"><span>${escapeHtml(param.name)}</span><strong class="${value ? '' : 'is-missing'}">${value ? escapeHtml(value) : 'Missing'}</strong></div>`;
   }).join('');

   const bimDemo = (project, unavailable) => {
      const elements = bimElements(project.visual);
      if (!elements.length) return '';
      const flagged = elements.filter(element => missingParameters(element).length).length;
      return `<div class="project-visual demo demo--bim" data-demo="bim-audit" data-project-id="${escapeHtml(project.id)}">
         <div class="demo__header"><span>Model inspection / Concept</span><span>${unavailable ? 'Media unavailable · ' : ''}Simulated data</span></div>
         <div class="bim-demo__workspace">
            <div class="bim-demo__model">
               <div class="demo__label">STRUCTURAL MODEL <span> / SAMPLE</span></div>
               <svg viewBox="0 0 440 250" aria-hidden="true">
                  <g class="bim-demo__frame" fill="none">
                     <path d="M40 166 202 225 397 150 232 92Z M40 166V99L232 30 397 88V150 M232 30V92 M202 225V159L397 88 M40 99 202 159 397 88"/>
                     <path d="M83 183V116M125 198V131M164 213V145M250 207V142M299 189V124M348 170V106" opacity=".55"/>
                  </g>
                  ${elements.map((element, index) => `<g class="bim-demo__element${index === 0 ? ' is-selected' : ''}" data-element-index="${index}" transform="translate(${60 + index * 75} ${109 + index * 27})">
                     <path d="M0 24 83 -7 112 4 29 35Z"/><circle cx="55" cy="14" r="5"/>
                  </g>`).join('')}
               </svg>
               <p class="bim-demo__hint">Select an element to inspect its sample parameters</p>
            </div>
            <div class="bim-demo__inspector">
               <div class="demo__label">PARAMETER INSPECTOR</div>
               <div class="bim-demo__choices" role="group" aria-label="Sample structural elements">
                  ${elements.map((element, index) => `<button type="button" data-bim-select="${index}" aria-pressed="${index === 0}">
                     <span>${escapeHtml(element.name)}</span><span class="${missingParameters(element).length ? 'is-missing' : ''}">${missingParameters(element).length ? 'Missing' : 'Complete'}</span>
                  </button>`).join('')}
               </div>
               <div class="bim-demo__parameters" aria-live="polite">
                  <strong>${escapeHtml(elements[0].name)}</strong>${parameterRows(elements[0])}
               </div>
            </div>
         </div>
         <div class="demo__footer"><span>Sample review</span><strong>${flagged} of ${elements.length} elements with missing values</strong></div>
      </div>`;
   };

   const quantityDemo = (project, unavailable) => {
      const visual = project.visual;
      const validRows = rows => Array.isArray(rows) && rows.every(row => row && typeof row.grade === 'string' && Number.isFinite(row.volume) && row.volume >= 0) ? rows : [];
      const rows = validRows(visual.rows);
      const summary = validRows(visual.summary);
      if (!rows.length || !summary.length) return '';
      const max = Math.max(...summary.map(row => row.volume), 1);
      return `<div class="project-visual demo demo--quantity" data-demo="quantity-summary" data-project-id="${escapeHtml(project.id)}">
         <div class="demo__header"><span>Quantity workflow / Concept</span><span>${unavailable ? 'Media unavailable · ' : ''}Simulated data</span></div>
         <div class="quantity-demo__heading"><div><span class="demo__label">SCHEDULE TO SUMMARY</span><strong>From rows to review.</strong></div><span class="quantity-demo__file">CSV → PYTHON</span></div>
         <div class="quantity-demo__controls" role="group" aria-label="Sample quantity views">
            <button type="button" data-quantity-view="input" aria-pressed="true">01 / Input schedule</button>
            <button type="button" data-quantity-view="output" aria-pressed="false">02 / Sample summary</button>
         </div>
         <div class="quantity-demo__panel" data-quantity-panel="input">
            <div class="quantity-demo__table">
               <div class="quantity-demo__row quantity-demo__row--head"><span>ROW</span><span>CONCRETE_GRADE</span><span>VOLUME_M3</span></div>
               ${rows.map((row, index) => `<div class="quantity-demo__row"><span>${String(index + 1).padStart(2, '0')}</span><span>${escapeHtml(row.grade)}</span><strong>${escapeHtml(row.volume)}</strong></div>`).join('')}
            </div>
            <p class="quantity-demo__note">Illustrative CSV rows · not project quantities</p>
         </div>
         <div class="quantity-demo__panel" data-quantity-panel="output" hidden>
            <div class="quantity-demo__chart">
               ${summary.map(row => `<div class="quantity-demo__bar"><div><span>${escapeHtml(row.grade)}</span><strong>${escapeHtml(row.volume)} m³</strong></div><span class="quantity-demo__track"><span style="width:${Math.round(row.volume / max * 100)}%"></span></span></div>`).join('')}
            </div>
            <p class="quantity-demo__note">Illustrative summary · not a live calculation</p>
         </div>
         <div class="demo__footer"><span>Python groups rows by grade</span><strong>Review source data before use</strong></div>
      </div>`;
   };

   const fallbackMedia = (project, unavailable = false) => {
      const type = project.visual?.type;
      if (type === 'bim-audit') {
         const demo = bimDemo(project, unavailable);
         if (demo) return demo;
      } else if (type === 'quantity-summary') {
         const demo = quantityDemo(project, unavailable);
         if (demo) return demo;
      } else if (!type) {
         return conceptualMedia(project, unavailable ? 'Media unavailable' : '');
      }
      console.warn(`Invalid or unsupported conceptual visual for project "${project.id}".`);
      return conceptualMedia(project, 'Demonstration unavailable');
   };

   const media = project => {
      const thumbnail = safeUrl(project.thumbnail, project.id);
      const video = safeUrl(project.videoUrl, project.id);
      const animation = safeUrl(project.animatedPreviewUrl, project.id);
      const isVideoFile = url => url && /\.(mp4|webm|ogv)$/i.test(new URL(url).pathname);
      const demo = isVideoFile(video) ? video : '';
      const preview = isVideoFile(animation) ? animation : '';
      if (animation && !preview) console.warn(`Unsupported animated preview for project "${project.id}".`);

      if (demo || preview) {
         const autoplay = !demo && !motionPreference.matches;
         return `<div class="project-visual project-visual--media" data-project-id="${escapeHtml(project.id)}">
            <video controls playsinline preload="none"${preview && !demo ? ' muted loop data-animated-preview' : ''}${autoplay ? ' autoplay' : ''}
               aria-label="${escapeHtml(project.title)} ${demo ? 'video demonstration' : 'animated preview'}"
               src="${escapeHtml(demo || preview)}"${thumbnail ? ` poster="${escapeHtml(thumbnail)}"` : ''}>
               Your browser does not support video playback.
            </video>
         </div>`;
      }
      if (thumbnail) {
         return `<div class="project-visual project-visual--media" data-project-id="${escapeHtml(project.id)}"><img src="${escapeHtml(thumbnail)}" alt="${escapeHtml(project.title)} project preview" loading="lazy" decoding="async"></div>`;
      }
      return fallbackMedia(project);
   };

   const hydrateMedia = container => {
      container.querySelectorAll('.project-visual--media img, .project-visual--media video').forEach(element => {
         const showFallback = () => {
            const visual = element.closest('.project-visual');
            const project = projects.find(item => item.id === visual.dataset.projectId);
            if (!project) return;
            console.warn(`Could not load media for project "${project.id}".`);
            visual.outerHTML = fallbackMedia(project, true);
         };
         element.addEventListener('error', showFallback, { once: true });
         if (element instanceof HTMLImageElement && element.complete && element.naturalWidth === 0) showFallback();
      });
      container.querySelectorAll('.project-gallery img').forEach(image => {
         const showFallback = () => {
            const message = document.createElement('p');
            message.className = 'project-gallery__unavailable';
            message.textContent = 'Screenshot unavailable.';
            image.replaceWith(message);
         };
         image.addEventListener('error', showFallback, { once: true });
         if (image.complete && image.naturalWidth === 0) showFallback();
      });
   };

   const screenshots = project => {
      const items = (Array.isArray(project.screenshots) ? project.screenshots : [])
         .map(item => ({ ...item, url: safeUrl(item?.src, project.id) }))
         .filter(item => item.url);
      if (!items.length) return '';
      return `<section class="project-gallery"><h4>Project media</h4><div class="project-gallery__grid">
         ${items.map(item => `<figure>
            <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.alt || `${project.title} project screenshot`)}" loading="lazy" decoding="async">
            ${item.caption ? `<figcaption>${escapeHtml(item.caption)}</figcaption>` : ''}
         </figure>`).join('')}
      </div></section>`;
   };

   const projectActions = project => {
      const video = safeUrl(project.videoUrl, project.id);
      const github = safeUrl(project.githubUrl, project.id);
      const download = safeUrl(project.downloadUrl, project.id);
      const documentation = safeUrl(project.documentationUrl, project.id);
      const source = download && new URL(download).origin === location.origin && /\.py$/i.test(new URL(download).pathname);
      const downloads = Array.isArray(project.downloads) ? project.downloads.map(value => safeUrl(value, project.id)).filter(Boolean) : [];
      return `
         <div class="project-actions">
            ${source ? `<a href="${escapeHtml(download)}" target="_blank" rel="noopener noreferrer">View source <span aria-hidden="true">↗</span></a>` : ''}
            ${download ? `<a href="${escapeHtml(download)}" download>Download file <span aria-hidden="true">↓</span></a>` : ''}
            ${github ? `<a href="${escapeHtml(github)}" target="_blank" rel="noopener noreferrer">View on GitHub <span aria-hidden="true">↗</span></a>` : ''}
            ${video ? `<a href="${escapeHtml(video)}" target="_blank" rel="noopener noreferrer">Watch video <span aria-hidden="true">↗</span></a>` : ''}
            ${documentation ? `<a href="${escapeHtml(documentation)}" target="_blank" rel="noopener noreferrer">Documentation <span aria-hidden="true">↗</span></a>` : ''}
            ${downloads.map(url => `<a href="${escapeHtml(url)}" download>Download ${escapeHtml(decodeURIComponent(new URL(url).pathname.split('/').pop()).replace(/^[a-f0-9]{32}-/, ''))} <span aria-hidden="true">↓</span></a>`).join('')}
         </div>`;
   };

   const formatDate = value => {
      if (!value) return '';
      const date = new Date(`${value}T00:00:00`);
      return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('en-GB', {
         day: 'numeric', month: 'long', year: 'numeric'
      }).format(date);
   };

   const renderFeatured = () => {
      const project = projects.find(item => item.featured) || projects[0];
      if (!project) {
         featuredContainer.innerHTML = '<p class="project-empty">No projects published yet.</p>';
         return;
      }
      featuredContainer.innerHTML = `
         <article class="featured-project">
            ${media(project)}
            <div class="featured-project__copy">
               <p class="project-overline">${escapeHtml(project.category)}${project.status ? ` <span>/</span> ${escapeHtml(project.status)}` : ''}</p>
               <h3>${escapeHtml(project.title)}</h3>
               <p>${escapeHtml(project.summary)}</p>
               ${tags(project)}
               <a class="button" href="${escapeHtml(projectHash(project))}" data-featured-project="${escapeHtml(project.id)}">
                  View project <span aria-hidden="true">↘</span>
               </a>
            </div>
         </article>`;
      hydrateMedia(featuredContainer);
   };

   const renderFilters = () => {
      const categories = ['All', ...new Set(projects.map(project => project.category))];
      filterBar.innerHTML = categories.map(category => `
         <button type="button" class="project-filter${category === activeCategory ? ' is-active' : ''}"
            data-category="${escapeHtml(category)}" aria-pressed="${category === activeCategory}">
            ${escapeHtml(category)}
         </button>`).join('');
   };

   const renderProjects = () => {
      const filtered = projects.filter(project => activeCategory === 'All' || project.category === activeCategory);
      count.textContent = `${filtered.length} ${filtered.length === 1 ? 'project' : 'projects'}`;
      projectList.innerHTML = filtered.length ? filtered.map(project => `
         <article class="project-row${projects.length === 1 ? ' project-row--single' : ''}" id="project-${escapeHtml(project.id)}">
            ${media(project)}
            <div class="project-row__copy">
               <p class="project-overline">${escapeHtml(project.category)}${project.status ? ` <span>/</span> ${escapeHtml(project.status)}` : ''}</p>
               <h3>${escapeHtml(project.title)}</h3>
               <p>${escapeHtml(project.summary)}</p>
               ${tags(project)}
            </div>
            <details class="project-details">
               <summary aria-label="View ${escapeHtml(project.title)} project details">View project <span aria-hidden="true">+</span></summary>
               <div class="project-details__body">
                  <div class="project-details__overview">
                     <p class="project-overline">Project overview</p>
                     <h4>${escapeHtml(project.title)}</h4>
                     ${project.description ? `<p class="project-details__intro">${escapeHtml(project.description)}</p>` : ''}
                  </div>
                  ${project.problem ? `<section><h4>Engineering problem</h4><p>${escapeHtml(project.problem)}</p></section>` : ''}
                  ${project.approach ? `<section><h4>Automation approach</h4><p>${escapeHtml(project.approach)}</p></section>` : ''}
                  ${workflowSteps(project).length ? `<section class="project-details__wide"><h4>Illustrative workflow</h4>${workflow(project)}</section>` : ''}
                  ${screenshots(project)}
                  ${(Array.isArray(project.requirements) && project.requirements.length) ? `
                     <section><h4>Requirements</h4><ul>${project.requirements.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul></section>
                  ` : ''}
                  ${(Array.isArray(project.limitations) && project.limitations.length) ? `
                     <section><h4>Known limitations</h4><ul>${project.limitations.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul></section>
                  ` : ''}
                  ${project.documentation ? `<section><h4>Getting started</h4><p>${escapeHtml(project.documentation)}</p></section>` : ''}
                  ${project.installation ? `<section><h4>Installation</h4><p>${escapeHtml(project.installation)}</p></section>` : ''}
                  ${project.usage ? `<section><h4>Usage</h4><p>${escapeHtml(project.usage)}</p></section>` : ''}
                  ${project.date ? `<p class="project-date">Published <time datetime="${escapeHtml(project.date)}">${escapeHtml(formatDate(project.date))}</time></p>` : ''}
                  ${projectActions(project)}
               </div>
            </details>
         </article>`).join('') : projects.length ? '<p class="project-empty">No projects in this category yet.</p>' : '';
      hydrateMedia(projectList);
   };

   const openProject = id => {
      if (!projects.some(project => project.id === id)) return;
      if (activeCategory !== 'All') {
         activeCategory = 'All';
         renderFilters();
         renderProjects();
      }
      const project = document.getElementById(`project-${id}`);
      if (!project) return;
      const details = project.querySelector('details');
      if (details) details.open = true;
      (details || project).scrollIntoView({
         behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
         block: 'start'
      });
      if (details) details.querySelector('summary').focus({ preventScroll: true });
   };

   const openHash = () => {
      if (!location.hash.startsWith('#project-')) return;
      try {
         openProject(decodeURIComponent(location.hash.slice('#project-'.length)));
      } catch {
         console.warn('Invalid project link.');
      }
   };

   filterBar.addEventListener('click', event => {
      const button = event.target.closest('.project-filter');
      if (!button) return;
      activeCategory = button.dataset.category;
      renderFilters();
      renderProjects();
      const activeButton = [...filterBar.querySelectorAll('.project-filter')]
         .find(item => item.dataset.category === activeCategory);
      if (activeButton) activeButton.focus();
   });

   const handleDemo = event => {
      const button = event.target.closest('[data-bim-select], [data-quantity-view]');
      if (!button) return;
      const demo = button.closest('[data-demo]');
      const project = projects.find(item => item.id === demo.dataset.projectId);
      if (!project) return;

      if (button.hasAttribute('data-bim-select')) {
         const index = Number(button.dataset.bimSelect);
         const element = bimElements(project.visual)[index];
         if (!element) return;
         demo.querySelectorAll('[data-bim-select]').forEach(item => {
            item.setAttribute('aria-pressed', String(item === button));
         });
         demo.querySelectorAll('[data-element-index]').forEach(item => {
            item.classList.toggle('is-selected', Number(item.dataset.elementIndex) === index);
         });
         demo.querySelector('.bim-demo__parameters').innerHTML = `<strong>${escapeHtml(element.name)}</strong>${parameterRows(element)}`;
      } else {
         const view = button.dataset.quantityView;
         demo.querySelectorAll('[data-quantity-view]').forEach(item => {
            item.setAttribute('aria-pressed', String(item === button));
         });
         demo.querySelectorAll('[data-quantity-panel]').forEach(panel => {
            panel.hidden = panel.dataset.quantityPanel !== view;
         });
      }
   };

   featuredContainer.addEventListener('click', handleDemo);
   projectList.addEventListener('click', handleDemo);
   featuredContainer.addEventListener('click', event => {
      const link = event.target.closest('[data-featured-project]');
      if (!link) return;
      event.preventDefault();
      history.pushState(null, '', projectHash(projects.find(project => project.id === link.dataset.featuredProject)));
      openProject(link.dataset.featuredProject);
   });

   renderFeatured();
   renderFilters();
   renderProjects();
   motionPreference.addEventListener('change', event => {
      if (event.matches) document.querySelectorAll('[data-animated-preview]').forEach(video => video.pause());
   });
   window.addEventListener('hashchange', openHash);
   if (location.hash.startsWith('#project-')) requestAnimationFrame(openHash);
})();
