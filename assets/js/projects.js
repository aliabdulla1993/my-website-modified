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
      const items = steps.length ? steps : [
         { label: 'Engineering input', detail: 'Start with project data' },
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

   const conceptualMedia = (project, unavailable = false) => `
      <div class="project-visual project-visual--concept">
         <div class="concept-header">
            <span>${unavailable ? 'Media unavailable / ' : ''}Conceptual workflow</span>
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
      return conceptualMedia(project);
   };

   const hydrateMedia = container => {
      container.querySelectorAll('.project-visual--media img, .project-visual--media video').forEach(element => {
         const showFallback = () => {
            const visual = element.closest('.project-visual');
            const project = projects.find(item => item.id === visual.dataset.projectId);
            if (!project) return;
            console.warn(`Could not load media for project "${project.id}".`);
            visual.outerHTML = conceptualMedia(project, true);
         };
         element.addEventListener('error', showFallback, { once: true });
         if (element instanceof HTMLImageElement && element.complete && element.naturalWidth === 0) showFallback();
      });
   };

   const projectActions = project => {
      const video = safeUrl(project.videoUrl, project.id);
      const github = safeUrl(project.githubUrl, project.id);
      const download = safeUrl(project.downloadUrl, project.id);
      const documentation = safeUrl(project.documentationUrl, project.id);
      const source = download && new URL(download).origin === location.origin && /\.py$/i.test(new URL(download).pathname);
      return `
         <div class="project-actions">
            ${source ? `<a href="${escapeHtml(download)}" target="_blank" rel="noopener noreferrer">View source <span aria-hidden="true">↗</span></a>` : ''}
            ${download ? `<a href="${escapeHtml(download)}" download>Download file <span aria-hidden="true">↓</span></a>` : ''}
            ${github ? `<a href="${escapeHtml(github)}" target="_blank" rel="noopener noreferrer">View on GitHub <span aria-hidden="true">↗</span></a>` : ''}
            ${video ? `<a href="${escapeHtml(video)}" target="_blank" rel="noopener noreferrer">Watch video <span aria-hidden="true">↗</span></a>` : ''}
            ${documentation ? `<a href="${escapeHtml(documentation)}" target="_blank" rel="noopener noreferrer">Documentation <span aria-hidden="true">↗</span></a>` : ''}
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
               <p class="project-overline">${escapeHtml(project.category)} <span>/</span> ${escapeHtml(project.status)}</p>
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
         <article class="project-row" id="project-${escapeHtml(project.id)}">
            ${media(project)}
            <div class="project-row__copy">
               <p class="project-overline">${escapeHtml(project.category)} <span>/</span> ${escapeHtml(project.status)}</p>
               <h3>${escapeHtml(project.title)}</h3>
               <p>${escapeHtml(project.summary)}</p>
               ${tags(project)}
               <details class="project-details">
                  <summary>View project <span aria-hidden="true">+</span></summary>
                  <div class="project-details__body">
                     ${project.description ? `<p>${escapeHtml(project.description)}</p>` : ''}
                     ${(Array.isArray(project.requirements) && project.requirements.length) ? `
                        <div><h4>Requirements</h4><ul>${project.requirements.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul></div>
                     ` : ''}
                     ${project.documentation ? `<div><h4>Getting started</h4><p>${escapeHtml(project.documentation)}</p></div>` : ''}
                     ${workflowSteps(project).length ? `<div><h4>Illustrative workflow</h4>${workflow(project)}</div>` : ''}
                     ${project.date ? `<p class="project-date">Published <time datetime="${escapeHtml(project.date)}">${escapeHtml(formatDate(project.date))}</time></p>` : ''}
                     ${projectActions(project)}
                  </div>
               </details>
            </div>
         </article>`).join('') : '<p class="project-empty">No projects in this category yet.</p>';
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
      project.scrollIntoView({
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
