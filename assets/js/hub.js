/*=============== HUB RENDERING & INTERACTIVE DEMOS ===============*/
(() => {
   const data = window.SITE_DATA || { tools: [], customTests: [], visualisations: [], courses: [], blogs: [] };

   const escapeHtml = (value) => String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

   const badgeClass = (status) => {
      const normalized = String(status || '').toLowerCase();
      if (normalized.includes('interactive')) return 'status-badge--live';
      if (normalized.includes('starter') || normalized.includes('preparation') || normalized.includes('python')) return 'status-badge--starter';
      return 'status-badge--planned';
   };

   /*--------------------------------------------------------------------------
     1. TOOLS & SCRIPTS HUB (tools.html)
   --------------------------------------------------------------------------*/
   const toolsGrid = document.getElementById('tools-grid');
   const toolsFilterBar = document.getElementById('tools-filters');
   const toolsSearch = document.getElementById('tools-search');
   const toolsCount = document.getElementById('tools-count');

   if (toolsGrid && toolsFilterBar) {
      let activeCategory = 'All';
      let searchQuery = '';

      const projectTools = (Array.isArray(data.projects) ? data.projects : []).map(project => {
         let downloadUrl = '';
         let scriptFile = '';
         if (project.downloadUrl) {
            try {
               const url = new URL(project.downloadUrl, document.baseURI);
               if (url.protocol === 'https:' || (url.protocol === 'http:' && url.origin === location.origin)) {
                  downloadUrl = url.href;
                  if (url.origin === location.origin && /\.py$/i.test(url.pathname)) scriptFile = url.href;
               }
            } catch {
               console.warn(`Invalid download URL for project "${project.id}".`);
            }
         }
         return {
            id: project.id,
            title: project.title,
            category: project.category,
            status: project.status,
            summary: project.summary,
            stack: project.technologies,
            projectUrl: `index.html#project-${encodeURIComponent(project.id)}`,
            downloadUrl,
            scriptFile,
            snippetTitle: project.downloadUrl
         };
      });
      const toolItems = (Array.isArray(data.tools) ? data.tools : [])
         .filter(item => item.public !== false)
         .concat(projectTools);
      const categories = toolItems.length ? ['All', ...new Set(toolItems.map(item => item.category))] : [];
      const toolbar = toolsFilterBar.closest('.hub-toolbar');
      if (toolbar) toolbar.hidden = !toolItems.length;

      toolsFilterBar.innerHTML = categories.map(cat => `
         <button
            type="button"
            class="filter-pill ${cat === 'All' ? 'is-active' : ''}"
            data-category="${escapeHtml(cat)}"
            aria-pressed="${cat === 'All' ? 'true' : 'false'}"
         >${escapeHtml(cat)}</button>
      `).join('');

      const renderTools = () => {
         const q = searchQuery.trim().toLowerCase();
         const filtered = toolItems.filter(item => {
            const matchCat = activeCategory === 'All' || item.category === activeCategory;
            const haystack = `${item.title} ${item.category} ${item.summary} ${(item.stack || []).join(' ')}`.toLowerCase();
            const matchSearch = !q || haystack.includes(q);
            return matchCat && matchSearch;
         });

         if (toolsCount) {
            toolsCount.textContent = `Showing ${filtered.length} of ${toolItems.length} tools & templates`;
         }

         if (!filtered.length) {
            toolsGrid.innerHTML = `
               <div class="hub-empty">
                  <i class="ri-search-line" aria-hidden="true"></i>
                  <p>${toolItems.length ? `No tools match "${escapeHtml(searchQuery)}". Try clearing the search filter.` : 'Engineering automation resources will appear here when published.'}</p>
               </div>`;
            return;
         }

         toolsGrid.innerHTML = filtered.map(item => `
            <article class="hub-card" id="tool-${escapeHtml(item.id)}">
               <div class="hub-card__top">
                  <span class="hub-card__category">${escapeHtml(item.category)}</span>
                  <span class="status-badge ${badgeClass(item.status)}">${escapeHtml(item.status)}</span>
               </div>
               <h3 class="hub-card__title">${escapeHtml(item.title)}</h3>
               <p class="hub-card__summary">${escapeHtml(item.summary)}</p>
               <ul class="hub-card__tags" aria-label="Technologies and scope">
                  ${(item.stack || []).map(tag => `<li class="hub-tag">${escapeHtml(tag)}</li>`).join('')}
               </ul>
               <div class="hub-card__actions">
                  ${item.projectUrl ? `
                     <a href="${escapeHtml(item.projectUrl)}" class="hub-action-btn hub-action-btn--primary">
                        View project <i class="ri-arrow-right-line" aria-hidden="true"></i>
                     </a>
                  ` : ''}
                  ${item.demoTarget ? `
                     <a href="#${escapeHtml(item.demoTarget)}" class="hub-action-btn hub-action-btn--primary">
                        Open interactive demo <i class="ri-arrow-down-line" aria-hidden="true"></i>
                     </a>
                  ` : ''}
                  ${(item.snippet || item.scriptFile) ? `
                     <button
                        type="button"
                        class="hub-action-btn js-toggle-snippet"
                        aria-expanded="false"
                        data-snippet-id="snippet-${escapeHtml(item.id)}"
                        data-script-file="${escapeHtml(item.scriptFile || '')}"
                     >
                        <span>${item.scriptFile ? 'Preview Python script' : 'Preview template'}</span>
                        <i class="ri-code-s-slash-line" aria-hidden="true"></i>
                     </button>
                  ` : ''}
                  ${item.downloadUrl ? `
                     <a href="${escapeHtml(item.downloadUrl)}" download class="hub-action-btn">
                        Download <i class="ri-download-2-line" aria-hidden="true"></i>
                     </a>
                  ` : ''}
               </div>
               ${(item.snippet || item.scriptFile) ? `
                  <div class="code-drawer" id="snippet-${escapeHtml(item.id)}" hidden>
                     <div class="code-drawer__header">
                        <span>${escapeHtml(item.snippetTitle || item.scriptFile || 'Template')}</span>
                     </div>
                     <pre class="code-drawer__pre"><code>${escapeHtml(item.snippet || 'Loading script...')}</code></pre>
                  </div>
               ` : ''}
            </article>
         `).join('');
      };

      toolsFilterBar.addEventListener('click', (event) => {
         const btn = event.target.closest('.filter-pill');
         if (!btn) return;
         activeCategory = btn.dataset.category || 'All';
         toolsFilterBar.querySelectorAll('.filter-pill').forEach(pill => {
            const active = pill === btn;
            pill.classList.toggle('is-active', active);
            pill.setAttribute('aria-pressed', String(active));
         });
         renderTools();
      });

      if (toolsSearch) {
         toolsSearch.addEventListener('input', (event) => {
            searchQuery = event.target.value;
            renderTools();
         });
      }

      toolsGrid.addEventListener('click', (event) => {
         const toggleBtn = event.target.closest('.js-toggle-snippet');
         if (!toggleBtn) return;
         const targetId = toggleBtn.dataset.snippetId;
         const scriptFile = toggleBtn.dataset.scriptFile;
         const drawer = targetId ? document.getElementById(targetId) : null;
         if (!drawer) return;

         const isHidden = drawer.hasAttribute('hidden');
         if (isHidden) {
            drawer.removeAttribute('hidden');
            if (scriptFile && !drawer.dataset.loaded && window.location.protocol.startsWith('http')) {
               fetch(scriptFile)
                  .then(res => res.ok ? res.text() : Promise.reject(res.status))
                  .then(codeText => {
                     const codeEl = drawer.querySelector('code');
                     if (codeEl) codeEl.textContent = codeText;
                     drawer.dataset.loaded = 'true';
                  })
                  .catch(() => {
                     const codeEl = drawer.querySelector('code');
                     if (codeEl) codeEl.textContent = 'Script preview unavailable. Download the file to inspect it.';
                  });
            } else if (scriptFile && !window.location.protocol.startsWith('http')) {
               const codeEl = drawer.querySelector('code');
               if (codeEl) codeEl.textContent = 'Serve the site over HTTP to preview this script.';
            }
         } else {
            drawer.setAttribute('hidden', '');
         }
         toggleBtn.setAttribute('aria-expanded', String(isHidden));
         const label = toggleBtn.querySelector('span');
         if (label) {
            label.textContent = isHidden
               ? (scriptFile ? 'Hide Python script' : 'Hide template')
               : (scriptFile ? 'Preview Python script' : 'Preview template');
         }
      });

      renderTools();
   }

   /*--------------------------------------------------------------------------
     1C. DECLARATIVE CUSTOM TESTS ENGINE (tools.html)
   --------------------------------------------------------------------------*/
   const customTestsContainer = document.getElementById('custom-tests-container');
   if (customTestsContainer && Array.isArray(data.customTests) && data.customTests.length) {
      customTestsContainer.innerHTML = data.customTests.map(test => `
         <article class="interactive-lab" id="test-${escapeHtml(test.id)}">
            <div class="interactive-lab__header">
               <div>
                  <p class="profile-section__eyebrow" style="text-align:left; margin-bottom:.35rem;">Interactive Check</p>
                  <h3>${escapeHtml(test.title)}</h3>
               </div>
               <span class="status-badge status-badge--live">${escapeHtml(test.badge || 'Interactive Test')}</span>
            </div>
            <p class="hub-card__summary">${escapeHtml(test.description)}</p>
            <div class="interactive-lab__grid">
               <form class="lab-controls js-custom-test-form" data-test-id="${escapeHtml(test.id)}">
                  ${(test.inputs || []).map(inp => `
                     <div class="lab-field">
                        <label for="test-${escapeHtml(test.id)}-${escapeHtml(inp.id)}">${escapeHtml(inp.label)}</label>
                        <input
                           type="number"
                           id="test-${escapeHtml(test.id)}-${escapeHtml(inp.id)}"
                           data-field-id="${escapeHtml(inp.id)}"
                           value="${escapeHtml(inp.default)}"
                           min="${escapeHtml(inp.min ?? '')}"
                           max="${escapeHtml(inp.max ?? '')}"
                           step="${escapeHtml(inp.step ?? 'any')}"
                        >
                     </div>
                  `).join('')}
               </form>
               <div class="lab-stage">
                  <div class="lab-metrics" id="metrics-${escapeHtml(test.id)}"></div>
               </div>
            </div>
         </article>
      `).join('');

      const evaluateTest = (test) => {
         const form = customTestsContainer.querySelector(`.js-custom-test-form[data-test-id="${test.id}"]`);
         const metricsEl = document.getElementById(`metrics-${test.id}`);
         if (!form || !metricsEl || typeof test.run !== 'function') return;

         const values = {};
         (test.inputs || []).forEach(inp => {
            const el = form.querySelector(`[data-field-id="${inp.id}"]`);
            values[inp.id] = el ? (Number(el.value) || 0) : Number(inp.default || 0);
         });

         const outputs = test.run(values) || [];
         metricsEl.innerHTML = outputs.map(out => `
            <div class="lab-metric">
               <span>${escapeHtml(out.label)}</span>
               <strong>${escapeHtml(out.value)}</strong>
            </div>
         `).join('');
      };

      data.customTests.forEach(evaluateTest);
      customTestsContainer.addEventListener('input', (event) => {
         const form = event.target.closest('.js-custom-test-form');
         if (!form) return;
         const test = data.customTests.find(t => t.id === form.dataset.testId);
         if (test) evaluateTest(test);
      });
   }

   /*--------------------------------------------------------------------------
     1A. DEMO: SIMPLY SUPPORTED BEAM QUICK CHECK (tools.html)
   --------------------------------------------------------------------------*/
   const beamForm = document.getElementById('beam-calc-form');
   if (beamForm) {
      const spanInput = document.getElementById('beam-span');
      const udlInput = document.getElementById('beam-udl');
      const pointInput = document.getElementById('beam-point');
      const eiInput = document.getElementById('beam-ei');

      const outR = document.getElementById('out-reaction');
      const outV = document.getElementById('out-shear');
      const outM = document.getElementById('out-moment');
      const outDefl = document.getElementById('out-deflection');
      const outRatio = document.getElementById('out-ratio');
      const beamSvg = document.getElementById('beam-preview-svg');

      const updateBeamDemo = () => {
         const L = Math.max(0.5, Number(spanInput.value) || 6.0);
         const w = Math.max(0, Number(udlInput.value) || 0);
         const P = Math.max(0, Number(pointInput.value) || 0);
         const EI = Math.max(500, Number(eiInput.value) || 12000); // kNm^2

         const reaction = (w * L) / 2 + P / 2;
         const vmax = reaction;
         const mmax = (w * L * L) / 8 + (P * L) / 4;
         const deflM = (5 * w * Math.pow(L, 4)) / (384 * EI) + (P * Math.pow(L, 3)) / (48 * EI);
         const deflMm = deflM * 1000;
         const spanRatio = deflMm > 0.01 ? Math.round((L * 1000) / deflMm) : 9999;

         outR.textContent = `${reaction.toFixed(1)} kN`;
         outV.textContent = `${vmax.toFixed(1)} kN`;
         outM.textContent = `${mmax.toFixed(1)} kNm`;
         outDefl.textContent = `${deflMm.toFixed(2)} mm`;
         outRatio.textContent = spanRatio >= 9999 ? 'L / >9999' : `L / ${spanRatio}`;

         if (beamSvg) {
            const padX = 42;
            const beamW = 360;
            const yBeam = 84;
            const sag = Math.min(28, Math.max(5, deflMm * 1.1));
            const arrowSpacing = 36;
            let udlArrows = '';
            if (w > 0) {
               for (let x = padX; x <= padX + beamW; x += arrowSpacing) {
                  udlArrows += `<line x1="${x}" y1="36" x2="${x}" y2="${yBeam - 8}" stroke="#a794f5" stroke-width="1.4" />`;
                  udlArrows += `<polygon points="${x},${yBeam - 5} ${x - 3.5},${yBeam - 12} ${x + 3.5},${yBeam - 12}" fill="#a794f5" />`;
               }
               udlArrows += `<line x1="${padX}" y1="36" x2="${padX + beamW}" y2="36" stroke="#a794f5" stroke-width="1.6" />`;
               udlArrows += `<text x="${padX + beamW / 2}" y="26" text-anchor="middle" fill="#c7baff" font-size="11">w = ${w.toFixed(1)} kN/m</text>`;
            }
            const pointArrow = P > 0
               ? `<line x1="${padX + beamW / 2}" y1="42" x2="${padX + beamW / 2}" y2="${yBeam - 7}" stroke="#f5c06b" stroke-width="2.2" />
                  <polygon points="${padX + beamW / 2},${yBeam - 3} ${padX + beamW / 2 - 5},${yBeam - 13} ${padX + beamW / 2 + 5},${yBeam - 13}" fill="#f5c06b" />
                  <text x="${padX + beamW / 2}" y="16" text-anchor="middle" fill="#f5c06b" font-size="11">P = ${P.toFixed(1)} kN</text>`
               : '';

            beamSvg.innerHTML = `
               ${udlArrows}
               ${pointArrow}
               <line x1="${padX}" y1="${yBeam}" x2="${padX + beamW}" y2="${yBeam}" stroke="#f0f0f5" stroke-width="4" stroke-linecap="round" />
               <path d="M ${padX} ${yBeam} Q ${padX + beamW / 2} ${yBeam + sag * 2} ${padX + beamW} ${yBeam}" fill="none" stroke="#8f78f0" stroke-width="2" stroke-dasharray="5 4" />
               <polygon points="${padX},${yBeam + 2} ${padX - 10},${yBeam + 20} ${padX + 10},${yBeam + 20}" fill="none" stroke="#c7baff" stroke-width="1.8" />
               <circle cx="${padX + beamW}" cy="${yBeam + 12}" r="9" fill="none" stroke="#c7baff" stroke-width="1.8" />
               <text x="${padX}" y="${yBeam + 36}" text-anchor="middle" fill="#b4b4c4" font-size="11">RA ${reaction.toFixed(1)} kN</text>
               <text x="${padX + beamW}" y="${yBeam + 36}" text-anchor="middle" fill="#b4b4c4" font-size="11">RB ${reaction.toFixed(1)} kN</text>
               <text x="${padX + beamW / 2}" y="${yBeam + 42}" text-anchor="middle" fill="#9a9ab0" font-size="11">Span L = ${L.toFixed(2)} m</text>
            `;
         }
      };

      beamForm.addEventListener('input', updateBeamDemo);
      updateBeamDemo();
   }

   /*--------------------------------------------------------------------------
     1B. DEMO: RC REINFORCEMENT AREA & SPACING HELPER (tools.html)
   --------------------------------------------------------------------------*/
   const rebarForm = document.getElementById('rebar-calc-form');
   if (rebarForm) {
      const diaSelect = document.getElementById('rebar-dia');
      const spacingInput = document.getElementById('rebar-spacing');
      const outSingle = document.getElementById('out-single-area');
      const outPerM = document.getElementById('out-as-perm');
      const outBarsM = document.getElementById('out-bars-perm');
      const outCompare = document.getElementById('rebar-compare-body');

      const updateRebarDemo = () => {
         const dia = Number(diaSelect.value) || 16;
         const spacing = Math.min(400, Math.max(75, Number(spacingInput.value) || 150));
         const areaOne = Math.PI * Math.pow(dia / 2, 2);
         const barsPerM = 1000 / spacing;
         const areaPerM = areaOne * barsPerM;

         outSingle.textContent = `${areaOne.toFixed(0)} mm²`;
         outPerM.textContent = `${areaPerM.toFixed(0)} mm²/m`;
         outBarsM.textContent = `${barsPerM.toFixed(2)} bars/m`;

         if (outCompare) {
            const diameters = [10, 12, 16, 20, 25];
            outCompare.innerHTML = diameters.map(d => {
               const a1 = Math.PI * Math.pow(d / 2, 2);
               const equivSpacing = Math.round((a1 * 1000) / areaPerM / 5) * 5;
               const actualAs = (a1 * 1000) / Math.max(75, equivSpacing);
               return `
                  <tr>
                     <td>H${d}</td>
                     <td>${equivSpacing} mm c/c</td>
                     <td>${actualAs.toFixed(0)} mm²/m</td>
                  </tr>
               `;
            }).join('');
         }
      };

      rebarForm.addEventListener('input', updateRebarDemo);
      rebarForm.addEventListener('change', updateRebarDemo);
      updateRebarDemo();
   }

   /*-----------------------------------------------------------------------
     1D. PYTHON-BACKED BEAM UDL EXAMPLE (tools.html)
   -----------------------------------------------------------------------*/
   const pythonBeamForm = document.getElementById('python-beam-form');
   if (pythonBeamForm) {
      const pythonBeamStatus = document.getElementById('python-beam-status');
      const pythonBeamOutputs = {
         reaction: document.getElementById('python-beam-reaction'),
         shear: document.getElementById('python-beam-shear'),
         moment: document.getElementById('python-beam-moment'),
         deflection: document.getElementById('python-beam-deflection'),
         ratio: document.getElementById('python-beam-ratio')
      };
      const pythonBeamSubmit = pythonBeamForm.querySelector('button[type="submit"]');
      const apiBase = String(window.ENGINEERING_API_BASE || 'http://127.0.0.1:8000').replace(/\/+$/, '');

      const getApiErrorMessage = (payload, statusCode) => {
         const detail = payload && payload.detail;
         if (typeof detail === 'string') return `Calculation rejected: ${detail}`;
         if (Array.isArray(detail)) {
            const messages = detail
               .map(item => item && typeof item.msg === 'string' ? item.msg : '')
               .filter(Boolean);
            if (messages.length) return `Please check the inputs: ${messages.join('; ')}`;
         }
         return `The Python backend returned an unexpected response (HTTP ${statusCode}).`;
      };

      pythonBeamForm.addEventListener('submit', async (event) => {
         event.preventDefault();

         const requestBody = {
            span_m: Number(document.getElementById('python-beam-span').value),
            udl_kn_per_m: Number(document.getElementById('python-beam-udl').value),
            elastic_modulus_gpa: Number(document.getElementById('python-beam-modulus').value),
            second_moment_mm4: Number(document.getElementById('python-beam-inertia').value)
         };
         if (!Object.values(requestBody).every(Number.isFinite)) {
            pythonBeamStatus.textContent = 'Enter a valid number in each field before calculating.';
            return;
         }

         Object.values(pythonBeamOutputs).forEach(output => {
            output.textContent = '—';
         });
         pythonBeamStatus.textContent = 'Calculating with the Python service…';
         pythonBeamSubmit.disabled = true;

         const controller = new AbortController();
         const timeoutId = window.setTimeout(() => controller.abort(), 15000);
         try {
            let response;
            try {
               response = await fetch(`${apiBase}/api/calculate/beam-udl`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(requestBody),
                  signal: controller.signal
               });
            } catch (error) {
               if (error && error.name === 'AbortError') {
                  throw new Error('The calculation request timed out. Please try again shortly.');
               }
               throw new Error('The Python calculation service is unavailable. Please try again later.');
            }

            let result;
            try {
               result = await response.json();
            } catch {
               throw new Error('The Python backend returned an unreadable response. Please retry or check the service.');
            }
            if (!response.ok) {
               throw new Error(getApiErrorMessage(result, response.status));
            }

            const numericResults = [
               result.reaction_each_support_kn,
               result.maximum_shear_kn,
               result.maximum_moment_knm,
               result.midspan_deflection_mm
            ];
            if (
               !numericResults.every(Number.isFinite)
               || !(result.span_deflection_ratio === null || Number.isFinite(result.span_deflection_ratio))
            ) {
               throw new Error('The Python backend response did not contain valid calculation results.');
            }

            pythonBeamOutputs.reaction.textContent = `${result.reaction_each_support_kn.toFixed(2)} kN`;
            pythonBeamOutputs.shear.textContent = `${result.maximum_shear_kn.toFixed(2)} kN`;
            pythonBeamOutputs.moment.textContent = `${result.maximum_moment_knm.toFixed(2)} kNm`;
            pythonBeamOutputs.deflection.textContent = `${result.midspan_deflection_mm.toFixed(3)} mm`;
            pythonBeamOutputs.ratio.textContent = result.span_deflection_ratio === null
               ? 'No deflection'
               : `L / ${Math.round(result.span_deflection_ratio)}`;
            pythonBeamStatus.textContent = 'Calculation complete. Review the assumptions before using these preliminary results.';
         } catch (error) {
            pythonBeamStatus.textContent = error instanceof Error
               ? error.message
               : 'The calculation failed unexpectedly. Please retry.';
         } finally {
            window.clearTimeout(timeoutId);
            pythonBeamSubmit.disabled = false;
         }
      });
   }

   /*--------------------------------------------------------------------------
     2. VISUALISATIONS GALLERY & LABS (visualisations.html)
   --------------------------------------------------------------------------*/
   const visGrid = document.getElementById('vis-grid');
   const visFilterBar = document.getElementById('vis-filters');

   if (visGrid && visFilterBar) {
      let activeVisCategory = 'All';
      const visCategories = ['All', ...new Set(data.visualisations.map(item => item.category))];

      visFilterBar.innerHTML = visCategories.map(cat => `
         <button
            type="button"
            class="filter-pill ${cat === 'All' ? 'is-active' : ''}"
            data-category="${escapeHtml(cat)}"
            aria-pressed="${cat === 'All' ? 'true' : 'false'}"
         >${escapeHtml(cat)}</button>
      `).join('');

      const renderVisualisations = () => {
         const filtered = data.visualisations.filter(
            item => activeVisCategory === 'All' || item.category === activeVisCategory
         );

         visGrid.innerHTML = filtered.map(item => `
            <article class="hub-card">
               <div class="hub-card__top">
                  <span class="hub-card__category">${escapeHtml(item.category)}</span>
                  <span class="status-badge ${badgeClass(item.status)}">${escapeHtml(item.status)}</span>
               </div>
               <h3 class="hub-card__title">${escapeHtml(item.title)}</h3>
               <p class="hub-card__summary">${escapeHtml(item.summary)}</p>
               <p class="hub-card__meta-line"><strong>Method:</strong> ${escapeHtml(item.method)}</p>
               ${item.note ? `<p class="hub-card__note">${escapeHtml(item.note)}</p>` : ''}
               ${item.labTarget ? `
                  <div class="hub-card__actions">
                     <a href="#${escapeHtml(item.labTarget)}" class="hub-action-btn hub-action-btn--primary">
                        Launch visualiser <i class="ri-arrow-down-line" aria-hidden="true"></i>
                     </a>
                  </div>
               ` : ''}
            </article>
         `).join('');
      };

      visFilterBar.addEventListener('click', (event) => {
         const btn = event.target.closest('.filter-pill');
         if (!btn) return;
         activeVisCategory = btn.dataset.category || 'All';
         visFilterBar.querySelectorAll('.filter-pill').forEach(pill => {
            const active = pill === btn;
            pill.classList.toggle('is-active', active);
            pill.setAttribute('aria-pressed', String(active));
         });
         renderVisualisations();
      });

      renderVisualisations();
   }

   /*--------------------------------------------------------------------------
     2A. LAB 1: BEAM SHEAR, MOMENT & DEFLECTION CANVAS (visualisations.html)
   --------------------------------------------------------------------------*/
   const beamCanvas = document.getElementById('vis-beam-canvas');
   const visBeamControls = document.getElementById('vis-beam-controls');

   if (beamCanvas && visBeamControls) {
      const supportSelect = document.getElementById('vis-support-type');
      const spanRange = document.getElementById('vis-span');
      const udlRange = document.getElementById('vis-udl');
      const pointRange = document.getElementById('vis-point');
      const posRange = document.getElementById('vis-point-pos');

      const spanReadout = document.getElementById('vis-span-val');
      const udlReadout = document.getElementById('vis-udl-val');
      const pointReadout = document.getElementById('vis-point-val');
      const posReadout = document.getElementById('vis-pos-val');
      const metricV = document.getElementById('vis-metric-v');
      const metricM = document.getElementById('vis-metric-m');
      const metricD = document.getElementById('vis-metric-d');

      const drawBeamLab = () => {
         const supportType = supportSelect.value;
         const L = Number(spanRange.value);
         const w = Number(udlRange.value);
         const P = Number(pointRange.value);
         const aRatio = Number(posRange.value);
         const a = aRatio * L;
         const EI = 14000; // Illustrative reference flexural rigidity (kNm^2)

         spanReadout.textContent = `${L.toFixed(1)} m`;
         udlReadout.textContent = `${w.toFixed(0)} kN/m`;
         pointReadout.textContent = `${P.toFixed(0)} kN`;
         posReadout.textContent = `${(aRatio * 100).toFixed(0)}% L (${a.toFixed(2)} m)`;

         const steps = 120;
         const xs = [];
         const vs = [];
         const ms = [];
         const ds = [];

         for (let i = 0; i <= steps; i++) {
            const x = (i / steps) * L;
            xs.push(x);

            if (supportType === 'simply-supported') {
               const b = L - a;
               const RA = (w * L) / 2 + (P * b) / L;
               const V = RA - w * x - (x >= a ? P : 0);
               const M = RA * x - (w * x * x) / 2 - (x > a ? P * (x - a) : 0);
               // Deflection (positive downward in mm)
               const dUdl = (w * x * (Math.pow(L, 3) - 2 * L * x * x + Math.pow(x, 3))) / (24 * EI);
               let dPt = 0;
               if (a > 0 && b > 0) {
                  if (x <= a) {
                     dPt = (P * b * x * (L * L - b * b - x * x)) / (6 * L * EI);
                  } else {
                     const xr = L - x;
                     dPt = (P * a * xr * (L * L - a * a - xr * xr)) / (6 * L * EI);
                  }
               }
               vs.push(V);
               ms.push(M);
               ds.push((dUdl + dPt) * 1000);
            } else {
               // Cantilever fixed at x = 0, free at x = L
               const V = w * (L - x) + (x <= a ? P : 0);
               const M = -((w * Math.pow(L - x, 2)) / 2 + (x <= a ? P * (a - x) : 0));
               const dUdl = (w * x * x * (6 * L * L - 4 * L * x + x * x)) / (24 * EI);
               let dPt = 0;
               if (a > 0) {
                  if (x <= a) {
                     dPt = (P * x * x * (3 * a - x)) / (6 * EI);
                  } else {
                     dPt = (P * a * a * (3 * x - a)) / (6 * EI);
                  }
               }
               vs.push(V);
               ms.push(M);
               ds.push((dUdl + dPt) * 1000);
            }
         }

         const maxAbsV = Math.max(1, ...vs.map(Math.abs));
         const maxAbsM = Math.max(1, ...ms.map(Math.abs));
         const maxD = Math.max(0.1, ...ds);

         metricV.textContent = `${Math.max(...vs.map(Math.abs)).toFixed(1)} kN`;
         metricM.textContent = `${Math.max(...ms.map(Math.abs)).toFixed(1)} kNm`;
         metricD.textContent = `${maxD.toFixed(2)} mm`;

         // Resize canvas crisply for container width & DPR
         const dpr = window.devicePixelRatio || 1;
         const width = beamCanvas.clientWidth || 720;
         const height = 400;
         beamCanvas.width = width * dpr;
         beamCanvas.height = height * dpr;

         const ctx = beamCanvas.getContext('2d');
         if (!ctx) return;
         ctx.scale(dpr, dpr);
         ctx.clearRect(0, 0, width, height);

         const padL = 56;
         const padR = 26;
         const plotW = Math.max(160, width - padL - padR);
         const toX = (x) => padL + (x / L) * plotW;

         const yBeam = 64;
         const ySfd = 165;
         const yBmd = 265;
         const yDefl = 350;

         // Grid & labels
         ctx.font = '11px Montserrat, sans-serif';
         ctx.fillStyle = '#a0a0b5';
         ctx.fillText('Load & Support', 10, yBeam - 14);
         ctx.fillText('Shear V (kN)', 10, ySfd - 20);
         ctx.fillText('Moment M (kNm)', 10, yBmd - 20);
         ctx.fillText('Deflection (mm)', 10, yDefl - 12);

         // Draw UDL & Point load
         if (w > 0) {
            ctx.strokeStyle = 'rgba(167, 148, 245, 0.75)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(padL, yBeam - 28);
            ctx.lineTo(padL + plotW, yBeam - 28);
            ctx.stroke();
            const nArrows = 10;
            for (let k = 0; k <= nArrows; k++) {
               const ax = padL + (k / nArrows) * plotW;
               ctx.beginPath();
               ctx.moveTo(ax, yBeam - 28);
               ctx.lineTo(ax, yBeam - 6);
               ctx.stroke();
            }
         }
         if (P > 0) {
            const px = toX(a);
            ctx.strokeStyle = '#f5c06b';
            ctx.fillStyle = '#f5c06b';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(px, yBeam - 40);
            ctx.lineTo(px, yBeam - 6);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(px, yBeam - 3);
            ctx.lineTo(px - 5, yBeam - 11);
            ctx.lineTo(px + 5, yBeam - 11);
            ctx.closePath();
            ctx.fill();
         }

         // Beam bar & supports
         ctx.strokeStyle = '#f0f0f5';
         ctx.lineWidth = 4;
         ctx.beginPath();
         ctx.moveTo(padL, yBeam);
         ctx.lineTo(padL + plotW, yBeam);
         ctx.stroke();

         ctx.strokeStyle = '#c7baff';
         ctx.lineWidth = 2;
         if (supportType === 'simply-supported') {
            ctx.beginPath();
            ctx.moveTo(padL, yBeam + 2);
            ctx.lineTo(padL - 8, yBeam + 16);
            ctx.lineTo(padL + 8, yBeam + 16);
            ctx.closePath();
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(padL + plotW, yBeam + 9, 7, 0, Math.PI * 2);
            ctx.stroke();
         } else {
            ctx.beginPath();
            ctx.moveTo(padL, yBeam - 18);
            ctx.lineTo(padL, yBeam + 18);
            ctx.stroke();
            for (let hy = -14; hy <= 14; hy += 7) {
               ctx.beginPath();
               ctx.moveTo(padL, yBeam + hy);
               ctx.lineTo(padL - 8, yBeam + hy + 5);
               ctx.stroke();
            }
         }

         const drawBaseline = (y) => {
            ctx.strokeStyle = 'rgba(255,255,255,0.16)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padL, y);
            ctx.lineTo(padL + plotW, y);
            ctx.stroke();
         };

         const drawFilledCurve = (values, maxAbs, baseY, amp, strokeCol, fillCol, invertDown = false) => {
            drawBaseline(baseY);
            ctx.beginPath();
            ctx.moveTo(toX(0), baseY);
            values.forEach((val, idx) => {
               const dir = invertDown ? 1 : -1;
               const py = baseY + dir * (val / maxAbs) * amp;
               ctx.lineTo(toX(xs[idx]), py);
            });
            ctx.lineTo(toX(L), baseY);
            ctx.closePath();
            ctx.fillStyle = fillCol;
            ctx.fill();

            ctx.beginPath();
            values.forEach((val, idx) => {
               const dir = invertDown ? 1 : -1;
               const py = baseY + dir * (val / maxAbs) * amp;
               if (idx === 0) ctx.moveTo(toX(xs[idx]), py);
               else ctx.lineTo(toX(xs[idx]), py);
            });
            ctx.strokeStyle = strokeCol;
            ctx.lineWidth = 2.2;
            ctx.stroke();
         };

         // SFD
         drawFilledCurve(vs, maxAbsV, ySfd, 34, '#6ad1e3', 'rgba(106, 209, 227, 0.16)', false);
         // BMD (positive sagging plotted downward by engineering convention)
         drawFilledCurve(ms, maxAbsM, yBmd, 36, '#9f87ff', 'rgba(159, 135, 255, 0.22)', true);

         // Deflected shape
         drawBaseline(yDefl);
         ctx.beginPath();
         ds.forEach((dVal, idx) => {
            const py = yDefl + (dVal / Math.max(maxD, 0.001)) * 28;
            if (idx === 0) ctx.moveTo(toX(xs[idx]), py);
            else ctx.lineTo(toX(xs[idx]), py);
         });
         ctx.strokeStyle = '#f5c06b';
         ctx.lineWidth = 2.4;
         ctx.setLineDash([6, 4]);
         ctx.stroke();
         ctx.setLineDash([]);
      };

      visBeamControls.addEventListener('input', drawBeamLab);
      visBeamControls.addEventListener('change', drawBeamLab);
      window.addEventListener('resize', drawBeamLab);
      drawBeamLab();
   }

   /*--------------------------------------------------------------------------
     2B. LAB 2: RETAINING WALL CONCEPTUAL EARTH PRESSURE (visualisations.html)
   --------------------------------------------------------------------------*/
   const retControls = document.getElementById('vis-retaining-controls');
   const retSvg = document.getElementById('vis-retaining-svg');

   if (retControls && retSvg) {
      const hInput = document.getElementById('ret-height');
      const qInput = document.getElementById('ret-surcharge');
      const wtInput = document.getElementById('ret-water');
      const phiInput = document.getElementById('ret-phi');

      const hVal = document.getElementById('ret-height-val');
      const qVal = document.getElementById('ret-surcharge-val');
      const wtVal = document.getElementById('ret-water-val');
      const phiVal = document.getElementById('ret-phi-val');
      const outKa = document.getElementById('ret-ka-out');
      const outThrust = document.getElementById('ret-thrust-out');

      const updateRetaining = () => {
         const H = Number(hInput.value);
         const q = Number(qInput.value);
         const wtRatio = Number(wtInput.value); // 0 = dry at base, 1 = water at top
         const phi = Number(phiInput.value);
         const phiRad = (phi * Math.PI) / 180;
         const ka = Math.pow(Math.tan(Math.PI / 4 - phiRad / 2), 2);

         const gamma = 18; // kN/m3 conceptual soil unit weight
         const gammaW = 9.81;
         const hw = H * wtRatio;
         const pSurcharge = ka * q;
         const pSoilBase = ka * gamma * H;
         const pWaterBase = gammaW * hw;
         const totalThrust = pSurcharge * H + 0.5 * pSoilBase * H + 0.5 * pWaterBase * hw;

         hVal.textContent = `${H.toFixed(1)} m`;
         qVal.textContent = `${q.toFixed(0)} kPa`;
         wtVal.textContent = `${hw.toFixed(1)} m above base`;
         phiVal.textContent = `${phi.toFixed(0)}°`;
         outKa.textContent = ka.toFixed(3);
         outThrust.textContent = `${totalThrust.toFixed(1)} kN/m`;

         // SVG geometry
         const topY = 55;
         const baseY = 235;
         const wallPxH = baseY - topY;
         const wallX = 165;
         const waterY = baseY - wtRatio * wallPxH;
         const maxP = Math.max(30, pSurcharge + pSoilBase + pWaterBase);
         const scaleP = 115 / maxP;

         const topW = pSurcharge * scaleP;
         const soilBotW = (pSurcharge + pSoilBase) * scaleP;
         const totalBotW = (pSurcharge + pSoilBase + pWaterBase) * scaleP;
         const diagStartX = 330;

         retSvg.innerHTML = `
            <!-- Retained Soil -->
            <rect x="${wallX + 20}" y="${topY}" width="125" height="${wallPxH}" fill="rgba(143, 120, 240, 0.14)" />
            <!-- Water Table Fill -->
            ${hw > 0.05 ? `
               <rect x="${wallX + 20}" y="${waterY}" width="125" height="${baseY - waterY}" fill="rgba(106, 209, 227, 0.14)" />
               <line x1="${wallX + 20}" y1="${waterY}" x2="${wallX + 145}" y2="${waterY}" stroke="#6ad1e3" stroke-width="1.6" stroke-dasharray="5 3" />
               <text x="${wallX + 140}" y="${waterY - 6}" text-anchor="end" fill="#6ad1e3" font-size="10">GWT (${hw.toFixed(1)} m)</text>
            ` : ''}
            <!-- Surcharge Arrows -->
            ${q > 0 ? `
               <line x1="${wallX + 22}" y1="${topY - 16}" x2="${wallX + 142}" y2="${topY - 16}" stroke="#f5c06b" stroke-width="1.6" />
               <text x="${wallX + 82}" y="${topY - 22}" text-anchor="middle" fill="#f5c06b" font-size="10">q = ${q} kPa</text>
            ` : ''}
            <!-- L-Shape Retaining Wall -->
            <path d="M ${wallX} ${topY} L ${wallX + 20} ${topY} L ${wallX + 20} ${baseY} L ${wallX + 95} ${baseY} L ${wallX + 95} ${baseY + 20} L ${wallX - 45} ${baseY + 20} L ${wallX - 45} ${baseY} L ${wallX} ${baseY} Z"
                  fill="#232334" stroke="#e4e4f2" stroke-width="1.8" />
            <!-- Height Dimension -->
            <line x1="95" y1="${topY}" x2="95" y2="${baseY}" stroke="#9a9ab0" stroke-width="1.2" />
            <text x="86" y="${(topY + baseY) / 2}" text-anchor="end" fill="#c7baff" font-size="11">H = ${H.toFixed(1)} m</text>

            <!-- Pressure Distribution Diagram -->
            <line x1="${diagStartX}" y1="${topY}" x2="${diagStartX}" y2="${baseY}" stroke="#9a9ab0" stroke-width="1.4" />
            <polygon points="${diagStartX},${topY} ${diagStartX + topW},${topY} ${diagStartX + soilBotW},${baseY} ${diagStartX},${baseY}"
                     fill="rgba(159, 135, 255, 0.28)" stroke="#9f87ff" stroke-width="1.8" />
            ${hw > 0.05 ? `
               <polygon points="${diagStartX + topW + ((soilBotW - topW) * (1 - wtRatio))},${waterY} ${diagStartX + totalBotW},${baseY} ${diagStartX + soilBotW},${baseY}"
                        fill="rgba(106, 209, 227, 0.30)" stroke="#6ad1e3" stroke-width="1.6" />
            ` : ''}
            <text x="${diagStartX}" y="${topY - 12}" fill="#e4e4f2" font-size="11">Conceptual Lateral Pressure</text>
            <text x="${diagStartX + totalBotW + 6}" y="${baseY}" fill="#c7baff" font-size="10">${(pSurcharge + pSoilBase + pWaterBase).toFixed(0)} kPa</text>
         `;
      };

      retControls.addEventListener('input', updateRetaining);
      updateRetaining();
   }

   /*--------------------------------------------------------------------------
     3. COURSES HUB (courses.html)
   --------------------------------------------------------------------------*/
   const coursesGrid = document.getElementById('courses-grid');
   const coursesFilterBar = document.getElementById('courses-filters');

   if (coursesGrid && coursesFilterBar) {
      let activeTrack = 'All Tracks';
      const tracks = data.courses.length ? ['All Tracks', ...new Set(data.courses.map(c => c.track))] : [];

      const renderCourseVideo = (course) => {
         if (!course.videoUrl) return '';

         let videoURL;
         try {
            videoURL = new URL(course.videoUrl);
         } catch {
            return '<p class="hub-card__note" role="alert">The course video URL must be a valid HTTPS address.</p>';
         }

         if (videoURL.protocol !== 'https:') {
            return '<p class="hub-card__note" role="alert">The course video URL must use HTTPS.</p>';
         }

         const host = videoURL.hostname.toLowerCase();
         let embedURL = null;

         if (host === 'youtu.be') {
            const shortId = videoURL.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/);
            if (shortId) embedURL = `https://www.youtube-nocookie.com/embed/${shortId[1]}`;
         } else if ([
            'youtube.com',
            'www.youtube.com',
            'm.youtube.com',
            'youtube-nocookie.com',
            'www.youtube-nocookie.com'
         ].includes(host)) {
            const embedPath = videoURL.pathname.match(/^\/(?:embed|shorts)\/([A-Za-z0-9_-]{11})\/?$/);
            const videoId = videoURL.searchParams.get('v') || (embedPath && embedPath[1]);
            if (videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId)) {
               embedURL = `https://www.youtube-nocookie.com/embed/${videoId}`;
            }
         } else if (host === 'vimeo.com' || host === 'www.vimeo.com') {
            const vimeoId = videoURL.pathname.match(/^\/(\d+)\/?$/);
            if (vimeoId) embedURL = `https://player.vimeo.com/video/${vimeoId[1]}`;
         } else if (host === 'player.vimeo.com') {
            const vimeoId = videoURL.pathname.match(/^\/video\/(\d+)\/?$/);
            if (vimeoId) embedURL = `https://player.vimeo.com/video/${vimeoId[1]}`;
         }

         if (!embedURL) {
            return `
               <div class="hub-card__actions">
                  <a class="hub-action-btn" href="${escapeHtml(videoURL.href)}" target="_blank" rel="noopener noreferrer">
                     Open course video <i class="ri-external-link-line" aria-hidden="true"></i>
                  </a>
               </div>
            `;
         }

         return `
            <div class="course-video">
               <iframe
                  src="${embedURL}"
                  title="${escapeHtml(course.title)} video"
                  loading="lazy"
                  referrerpolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowfullscreen
               ></iframe>
            </div>
         `;
      };

      coursesFilterBar.innerHTML = tracks.map(track => `
         <button
            type="button"
            class="filter-pill ${track === 'All Tracks' ? 'is-active' : ''}"
            data-track="${escapeHtml(track)}"
            aria-pressed="${track === 'All Tracks' ? 'true' : 'false'}"
         >${escapeHtml(track)}</button>
      `).join('');

      const renderCourses = () => {
         const filtered = data.courses.filter(
            course => activeTrack === 'All Tracks' || course.track === activeTrack
         );

         coursesGrid.innerHTML = filtered.length ? filtered.map(course => `
            <article class="hub-card course-card">
               <div class="hub-card__top">
                  <span class="hub-card__category">${escapeHtml(course.track)}</span>
                  <span class="status-badge status-badge--starter">${escapeHtml(course.level)}</span>
               </div>
               <h3 class="hub-card__title">${escapeHtml(course.title)}</h3>
               <p class="course-card__meta">
                  <span><i class="ri-stack-line" aria-hidden="true"></i> ${(course.modules || []).length} modules</span>
               </p>
               <p class="hub-card__summary">${escapeHtml(course.summary)}</p>
               ${renderCourseVideo(course)}
               <div class="hub-card__actions">
                  <button type="button" class="hub-action-btn js-toggle-syllabus" aria-expanded="false" data-syllabus-id="syllabus-${escapeHtml(course.id)}">
                     <span>View syllabus</span>
                     <i class="ri-arrow-down-s-line" aria-hidden="true"></i>
                  </button>
               </div>
               <div class="syllabus-drawer" id="syllabus-${escapeHtml(course.id)}" hidden>
                  <ul class="syllabus-list">
                     ${(course.modules || []).map(mod => `<li>${escapeHtml(mod)}</li>`).join('')}
                  </ul>
               </div>
            </article>
         `).join('') : '<p class="hub-empty">Learning resources will appear here when published.</p>';
      };

      coursesFilterBar.addEventListener('click', (event) => {
         const btn = event.target.closest('.filter-pill');
         if (!btn) return;
         activeTrack = btn.dataset.track || 'All Tracks';
         coursesFilterBar.querySelectorAll('.filter-pill').forEach(pill => {
            const active = pill === btn;
            pill.classList.toggle('is-active', active);
            pill.setAttribute('aria-pressed', String(active));
         });
         renderCourses();
      });

      coursesGrid.addEventListener('click', (event) => {
         const btn = event.target.closest('.js-toggle-syllabus');
         if (!btn) return;
         const targetId = btn.dataset.syllabusId;
         const drawer = targetId ? document.getElementById(targetId) : null;
         if (!drawer) return;

         const isHidden = drawer.hasAttribute('hidden');
         if (isHidden) drawer.removeAttribute('hidden');
         else drawer.setAttribute('hidden', '');

         btn.setAttribute('aria-expanded', String(isHidden));
         const label = btn.querySelector('span');
         if (label) label.textContent = isHidden ? 'Hide syllabus' : 'View syllabus';
      });

      renderCourses();
   }


   /*--------------------------------------------------------------------------
     4. BLOGS & TECHNICAL NOTES HUB (blogs.html)
   --------------------------------------------------------------------------*/
   const blogPosts = (Array.isArray(data.blogs) ? data.blogs : [])
      .slice()
      .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
   const formatBlogDate = (value) => {
      const date = new Date(`${value}T00:00:00`);
      return Number.isNaN(date.getTime())
         ? value
         : new Intl.DateTimeFormat('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
         }).format(date);
   };

   const featuredBlogsGrid = document.getElementById('featured-blogs-grid');
   if (featuredBlogsGrid) {
      const featuredPosts = blogPosts.slice(0, 3);
      featuredBlogsGrid.innerHTML = featuredPosts.length
         ? featuredPosts.map((post, index) => `
            <article class="insight-item${index === 0 ? ' insight-item--lead' : ''}">
               <div class="insight-item__meta">
                  <span>${escapeHtml(post.category)}</span>
                  <span>${escapeHtml(post.readTime)}</span>
                  ${post.date ? `<time datetime="${escapeHtml(post.date)}">${escapeHtml(formatBlogDate(post.date))}</time>` : ''}
               </div>
               <h3><a href="blogs.html#post-${encodeURIComponent(post.id)}">${escapeHtml(post.title)}</a></h3>
               ${index === 0 ? `<p>${escapeHtml(post.summary)}</p>` : ''}
               <a class="text-link" href="blogs.html#post-${encodeURIComponent(post.id)}">
                  Read article <span aria-hidden="true">↗</span>
               </a>
            </article>
         `).join('')
         : '';
   }

   const blogsGrid = document.getElementById('blogs-grid');
   const blogsFilterBar = document.getElementById('blogs-filters');
   const blogsSearch = document.getElementById('blogs-search');
   const blogReader = document.getElementById('blog-reader');

   if (blogsGrid && blogsFilterBar) {
      let activeBlogCategory = 'All';
      let blogQuery = '';
      const requestedPostId = location.hash.startsWith('#post-')
         ? location.hash.slice('#post-'.length)
         : null;
      let activePostId = blogPosts.some(post => post.id === requestedPostId)
         ? requestedPostId
         : null;

      const blogCats = blogPosts.length ? ['All', ...new Set(blogPosts.map(post => post.category))] : [];
      const toolbar = blogsFilterBar.closest('.hub-toolbar');
      if (toolbar) toolbar.hidden = !blogPosts.length;

      blogsFilterBar.innerHTML = blogCats.map(cat => `
         <button
            type="button"
            class="filter-pill ${cat === 'All' ? 'is-active' : ''}"
            data-category="${escapeHtml(cat)}"
            aria-pressed="${cat === 'All' ? 'true' : 'false'}"
         >${escapeHtml(cat)}</button>
      `).join('');

      const renderBlogReader = (postId) => {
         if (!blogReader) return;
         const post = blogPosts.find(b => b.id === postId);
         if (!post) {
            blogReader.setAttribute('hidden', '');
            return;
         }
         activePostId = post.id;
         blogReader.removeAttribute('hidden');
         let image = '';
         if (post.image) {
            try {
               const url = new URL(post.image, document.baseURI);
               if (url.protocol === 'https:' || (url.protocol === 'http:' && url.origin === location.origin)) image = url.href;
            } catch {
               console.warn(`Invalid image URL for article "${post.id}".`);
            }
         }
         const related = blogPosts.filter(item => item.id !== post.id).slice(0, 2);
         blogReader.innerHTML = `
            <div class="blog-reader__header">
               <div>
                  <span class="hub-card__category">${escapeHtml(post.category)}</span>
                  <h2 class="blog-reader__title">${escapeHtml(post.title)}</h2>
                  <p class="blog-reader__meta">${post.date ? `${escapeHtml(formatBlogDate(post.date))} · ` : ''}${escapeHtml(post.readTime)}</p>
               </div>
               ${(post.tags || []).length ? `
                  <ul class="hub-card__tags">
                     ${post.tags.map(t => `<li class="hub-tag">${escapeHtml(t)}</li>`).join('')}
                  </ul>
               ` : ''}
            </div>
            <div class="blog-reader__body">
               ${image ? `<img class="blog-reader__image" src="${escapeHtml(image)}" alt="${escapeHtml(post.title)}" loading="lazy">` : ''}
               <p><strong>${escapeHtml(post.summary)}</strong></p>
               ${post.bodyHtml || (post.sections || []).map(sec => `
                  <h4>${escapeHtml(sec.heading)}</h4>
                  <p>${escapeHtml(sec.body)}</p>
               `).join('')}
            </div>
            ${related.length ? `<nav class="blog-related" aria-label="Related articles"><h3>More articles</h3>${related.map(item => `<a href="#post-${encodeURIComponent(item.id)}">${escapeHtml(item.title)}</a>`).join('')}</nav>` : ''}
         `;
         blogReader.querySelectorAll('.blog-reader__body img').forEach(image => {
            const showUnavailable = () => {
               const message = document.createElement('p');
               message.textContent = 'Article image unavailable.';
               image.replaceWith(message);
            };
            image.addEventListener('error', showUnavailable, { once: true });
            if (image.complete && image.naturalWidth === 0) showUnavailable();
         });
      };

      const renderBlogs = () => {
         const q = blogQuery.trim().toLowerCase();
         const filtered = blogPosts.filter(post => {
            const matchCat = activeBlogCategory === 'All' || post.category === activeBlogCategory;
            const articleText = (post.sections || [])
               .map(section => `${section.heading} ${section.body}`)
               .join(' ');
            const haystack = `${post.title} ${post.category} ${post.summary} ${(post.tags || []).join(' ')} ${articleText} ${post.bodyText || ''}`.toLowerCase();
            const matchSearch = !q || haystack.includes(q);
            return matchCat && matchSearch;
         });

         if (!filtered.length) {
            blogsGrid.innerHTML = `
               <div class="hub-empty">
                  <i class="ri-search-line" aria-hidden="true"></i>
                  <p>${blogPosts.length ? `No posts match "${escapeHtml(blogQuery)}".` : 'Ideas and practical perspectives will appear here when published.'}</p>
               </div>`;
            return;
         }

         blogsGrid.innerHTML = filtered.map(post => `
            <article class="hub-card" id="post-${escapeHtml(post.id)}">
               <div class="hub-card__top">
                  <span class="hub-card__category">${escapeHtml(post.category)}</span>
                  <span class="status-badge status-badge--starter">${escapeHtml(post.readTime)}</span>
               </div>
               <h3 class="hub-card__title">${escapeHtml(post.title)}</h3>
               ${post.date ? `<p class="hub-card__meta-line">${escapeHtml(formatBlogDate(post.date))}</p>` : ''}
               <p class="hub-card__summary">${escapeHtml(post.summary)}</p>
               <ul class="hub-card__tags">
                  ${(post.tags || []).map(tag => `<li class="hub-tag">${escapeHtml(tag)}</li>`).join('')}
               </ul>
               <div class="hub-card__actions">
                  <button type="button" class="hub-action-btn hub-action-btn--primary js-read-post" data-post-id="${escapeHtml(post.id)}">
                     Read article <i class="ri-book-read-line" aria-hidden="true"></i>
                  </button>
               </div>
            </article>
         `).join('');
      };

      blogsFilterBar.addEventListener('click', (event) => {
         const btn = event.target.closest('.filter-pill');
         if (!btn) return;
         activeBlogCategory = btn.dataset.category || 'All';
         blogsFilterBar.querySelectorAll('.filter-pill').forEach(pill => {
            const active = pill === btn;
            pill.classList.toggle('is-active', active);
            pill.setAttribute('aria-pressed', String(active));
         });
         renderBlogs();
      });

      window.addEventListener('hashchange', () => {
         if (location.hash.startsWith('#post-')) renderBlogReader(location.hash.slice(6));
      });

      if (blogsSearch) {
         blogsSearch.addEventListener('input', (event) => {
            blogQuery = event.target.value;
            renderBlogs();
         });
      }

      blogsGrid.addEventListener('click', (event) => {
         const btn = event.target.closest('.js-read-post');
         if (!btn) return;
         renderBlogReader(btn.dataset.postId);
         history.replaceState(null, '', `#post-${encodeURIComponent(btn.dataset.postId)}`);
         if (blogReader) {
            blogReader.scrollIntoView({
               behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
               block: 'start'
            });
         }
      });

      renderBlogs();
      if (activePostId && blogReader) {
         renderBlogReader(activePostId);
         requestAnimationFrame(() => {
            blogReader.scrollIntoView({
               behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
               block: 'start'
            });
         });
      }
   }
})();
