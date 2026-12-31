const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '..', 'assets', 'js', 'projects.js'), 'utf8');

function render(project, reducedMotion = false) {
   const elements = Object.fromEntries(
      ['featured-project', 'project-list', 'project-filters', 'project-count'].map(id => [id, {
         innerHTML: '',
         textContent: '',
         addEventListener() {},
         querySelectorAll() { return []; }
      }])
   );
   const media = { matches: reducedMotion, addEventListener() {} };
   const context = {
      window: { SITE_DATA: { projects: project ? (Array.isArray(project) ? project : [project]) : [] }, addEventListener() {} },
      document: {
         baseURI: 'https://example.test/index.html',
         getElementById: id => elements[id],
         querySelectorAll: () => []
      },
      location: { origin: 'https://example.test', hash: '' },
      matchMedia: () => media,
      URL,
      console: { warn() {} }
   };
   vm.runInNewContext(script, context);
   return elements;
}

const project = {
   id: 'example',
   title: 'Example',
   category: 'Automation',
   summary: 'A project',
   status: 'Starter',
   technologies: ['Python'],
   downloadUrl: 'scripts/example.py'
};

test('empty, single and multiple project states adjust the gallery controls', () => {
   const empty = render(null);
   assert.match(empty['featured-project'].innerHTML, /No projects published yet/);
   assert.equal(empty['project-list'].innerHTML, '');
   assert.equal(empty['project-filters'].hidden, true);
   const single = render(project);
   assert.equal(single['project-filters'].hidden, true);
   assert.match(single['project-list'].innerHTML, /project-row--single/);
   const multiple = render([project, { ...project, id: 'other', category: 'Data' }]);
   assert.equal(multiple['project-filters'].hidden, false);
   assert.match(multiple['project-filters'].innerHTML, /Data/);
});

test('projects without media show an escaped conceptual workflow and retain source access', () => {
   const result = render({ ...project, workflow: [{ label: '<Input>', detail: 'Review & check' }] });
   assert.match(result['featured-project'].innerHTML, /Conceptual workflow/);
   assert.match(result['featured-project'].innerHTML, /&lt;Input&gt;/);
   assert.match(result['featured-project'].innerHTML, /Review &amp; check/);
   assert.doesNotMatch(result['featured-project'].innerHTML, /<code|Source preview/);
   assert.match(result['project-list'].innerHTML, /View source/);
   assert.match(result['project-list'].innerHTML, /Download file/);
});

test('media is selected from the catalog and unsafe links are omitted', () => {
   const result = render({
      ...project,
      thumbnail: 'assets/img/example.png',
      videoUrl: 'https://video.example/demo.mp4',
      githubUrl: 'javascript:alert(1)'
   });
   assert.match(result['featured-project'].innerHTML, /<video controls/);
   assert.match(result['featured-project'].innerHTML, /poster="https:\/\/example\.test\/assets\/img\/example\.png"/);
   assert.doesNotMatch(result['project-list'].innerHTML, /javascript:/);
});

test('animated previews do not autoplay when reduced motion is requested', () => {
   const input = { ...project, animatedPreviewUrl: 'assets/media/preview.webm' };
   assert.match(render(input)['featured-project'].innerHTML, / autoplay/);
   assert.doesNotMatch(render(input, true)['featured-project'].innerHTML, / autoplay/);
   assert.match(render(input, true)['featured-project'].innerHTML, /controls playsinline/);
});

test('conceptual BIM visuals display sample parameters and project limitations', () => {
   const result = render({
      ...project,
      problem: 'Missing model information',
      approach: 'Review parameters',
      limitations: ['Requires a model collection'],
      visual: {
         type: 'bim-audit',
         elements: [{ name: 'Beam <A>', parameters: [{ name: 'Mark', value: '' }] }]
      }
   });
   assert.match(result['featured-project'].innerHTML, /Simulated data/);
   assert.match(result['featured-project'].innerHTML, /Beam &lt;A&gt;/);
   assert.match(result['featured-project'].innerHTML, /data-bim-select="0"/);
   assert.match(result['featured-project'].innerHTML, /Missing/);
   assert.match(result['project-list'].innerHTML, /Engineering problem/);
   assert.match(result['project-list'].innerHTML, /Known limitations/);
});

test('quantity visuals and screenshot galleries use supplied, escaped content', () => {
   const result = render({
      ...project,
      visual: {
         type: 'quantity-summary',
         rows: [{ grade: 'C32/40', volume: 12 }],
         summary: [{ grade: 'C32/40', volume: 12 }]
      },
      screenshots: [
         { src: 'assets/img/screen.png', alt: 'Schedule & output', caption: 'Example <view>' },
         { src: 'javascript:alert(1)' }
      ]
   });
   assert.match(result['featured-project'].innerHTML, /not a live calculation/);
   assert.match(result['featured-project'].innerHTML, /data-quantity-panel="output" hidden/);
   assert.match(result['project-list'].innerHTML, /Schedule &amp; output/);
   assert.match(result['project-list'].innerHTML, /Example &lt;view&gt;/);
   assert.doesNotMatch(result['project-list'].innerHTML, /javascript:/);
});

test('malformed demo data falls back instead of showing a partial result', () => {
   const result = render({
      ...project,
      visual: {
         type: 'quantity-summary',
         rows: [{ grade: 'C32/40', volume: 12 }, { grade: 'C40/50', volume: 'invalid' }],
         summary: [{ grade: 'C32/40', volume: 12 }]
      }
   });
   assert.match(result['featured-project'].innerHTML, /Conceptual workflow/);
   assert.doesNotMatch(result['featured-project'].innerHTML, /data-demo="quantity-summary"/);
});
