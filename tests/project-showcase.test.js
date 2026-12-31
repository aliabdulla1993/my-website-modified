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
      window: { SITE_DATA: { projects: [project] }, addEventListener() {} },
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
