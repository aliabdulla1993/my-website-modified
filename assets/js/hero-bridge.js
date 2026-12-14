/* Lightweight projected 3D models, with the original illustration as fallback. */
(() => {
   const figure = document.querySelector('.home-visual');
   const canvas = figure && figure.querySelector('.home-visual__canvas');
   const context = canvas && canvas.getContext('2d');
   if (!figure || !canvas || !context) return;

   const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
   let width = 0;
   let height = 0;
   let angle = .7;
   let elapsed = 0;
   let lastFrame = 0;
   let frameId = 0;
   let inView = true;

   const draw = () => {
      if (!width || !height) return;
      const scale = Math.min(width / 10.8, height / 7.6);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const pitch = .42;
      const primitives = [];
      const sceneDuration = 9000;
      const sceneTime = elapsed % sceneDuration;
      const showFrame = Math.floor(elapsed / sceneDuration) % 2 === 1;

      const project = ([x, y, z]) => {
         const horizontal = x * cos - z * sin;
         const depth = x * sin + z * cos;
         return {
            x: width / 2 + horizontal * scale,
            y: height * .63 + (-y * Math.cos(pitch) + depth * Math.sin(pitch)) * scale,
            depth: depth * Math.cos(pitch) + y * Math.sin(pitch)
         };
      };

      const add = (points, color, lineWidth, fill = false) => {
         const projected = points.map(project);
         primitives.push({
            points: projected,
            color,
            lineWidth,
            fill,
            depth: projected.reduce((sum, point) => sum + point.depth, 0) / projected.length
         });
      };
      const line = (from, to, color, lineWidth = 1) => add([from, to], color, lineWidth);

      context.clearRect(0, 0, width, height);
      const backdrop = context.createRadialGradient(width * .5, height * .45, 0, width * .5, height * .45, width * .75);
      backdrop.addColorStop(0, '#23243a');
      backdrop.addColorStop(1, '#10121b');
      context.fillStyle = backdrop;
      context.fillRect(0, 0, width, height);

      for (let x = -6; x <= 6; x += 1) {
         line([x, -.95, -4], [x, -.95, 4], 'rgba(170, 161, 220, .10)');
      }
      for (let z = -4; z <= 4; z += 1) {
         line([-6, -.95, z], [6, -.95, z], 'rgba(170, 161, 220, .10)');
      }

      const edge = 3.8;
      const halfWidth = .92;
      if (!showFrame) {
         add([[-edge, 0, -halfWidth], [edge, 0, -halfWidth], [edge, 0, halfWidth], [-edge, 0, halfWidth]], '#33364c', 1, true);
         add([[-edge, 0, halfWidth], [edge, 0, halfWidth], [edge, -.22, halfWidth], [-edge, -.22, halfWidth]], '#242538', 1, true);

         for (const z of [-halfWidth, halfWidth]) {
            line([-edge, 0, z], [edge, 0, z], '#dad5ef', 2.5);
            line([-edge, -.65, z], [edge, -.65, z], '#8585a7', 1.8);
            for (let index = 0; index <= 8; index += 1) {
               const x = -edge + index * edge / 4;
               line([x, 0, z], [x, -.65, z], '#aaa8c6', 1.2);
               if (index < 8) {
                  const nextX = -edge + (index + 1) * edge / 4;
                  line([x, index % 2 ? -.65 : 0, z], [nextX, index % 2 ? 0 : -.65, z], '#aba7c8', 1.2);
               }
            }
            for (const towerX of [-2, 2]) {
               line([towerX, 0, z], [towerX, 2.55, z], '#e0daf5', 3);
               for (const offset of [-1.6, -.8, .8, 1.6]) {
                  line([towerX, 2.45, z], [towerX + offset, 0, z], 'rgba(181, 169, 229, .8)', 1);
               }
            }
         }

         for (let index = 0; index <= 8; index += 1) {
            const x = -edge + index * edge / 4;
            line([x, 0, -halfWidth], [x, 0, halfWidth], 'rgba(188, 180, 214, .42)', 1);
         }
         for (const towerX of [-2, 2]) {
            line([towerX, 2.55, -halfWidth], [towerX, 2.55, halfWidth], '#d4cbea', 2);
         }
         line([-edge, .025, 0], [edge, .025, 0], 'rgba(190, 179, 230, .45)', 1);
      } else {
         for (const x of [-2.4, 0, 2.4]) {
            for (const z of [-1.25, 1.25]) {
               line([x, -.7, z], [x, 3.1, z], '#d9d4ee', 2.5);
            }
         }
         for (let floor = 0; floor <= 4; floor += 1) {
            const y = -.7 + floor * .95;
            for (const z of [-1.25, 1.25]) {
               line([-2.4, y, z], [2.4, y, z], '#bfb6dc', 2);
               if (floor < 4) {
                  line([-2.4, y, z], [0, y + .95, z], 'rgba(161, 143, 222, .75)', 1.2);
                  line([0, y + .95, z], [2.4, y, z], 'rgba(161, 143, 222, .75)', 1.2);
               }
            }
            for (const x of [-2.4, 0, 2.4]) {
               line([x, y, -1.25], [x, y, 1.25], '#a9a4c7', 1.5);
            }
         }
      }

      context.save();
      const fadeIn = elapsed < sceneDuration ? 1 : Math.min(sceneTime / 500, 1);
      const fadeOut = Math.min((sceneDuration - sceneTime) / 500, 1);
      context.globalAlpha = Math.min(fadeIn, fadeOut);
      primitives.sort((a, b) => b.depth - a.depth);
      for (const primitive of primitives) {
         context.beginPath();
         context.moveTo(primitive.points[0].x, primitive.points[0].y);
         for (const point of primitive.points.slice(1)) context.lineTo(point.x, point.y);
         if (primitive.fill) {
            context.closePath();
            context.fillStyle = primitive.color;
            context.fill();
         } else {
            context.strokeStyle = primitive.color;
            context.lineWidth = primitive.lineWidth;
            context.stroke();
         }
      }

      for (const direction of [-1, 1]) {
         const progress = (elapsed / 4000) % 1;
         const point = project(showFrame
            ? [direction * 2.4, -.7 + progress * 3.8, direction * 1.25]
            : [-edge + 2 * edge * (direction > 0 ? progress : 1 - progress), .08, direction * .45]);
         context.beginPath();
         context.arc(point.x, point.y, Math.max(3, width * .009), 0, Math.PI * 2);
         context.fillStyle = direction > 0 ? '#c1a8ff' : '#9dd7df';
         context.fill();
      }
      context.restore();

      context.fillStyle = 'rgba(207, 201, 230, .72)';
      context.font = `${Math.max(9, width * .021)}px sans-serif`;
      context.letterSpacing = '1px';
      context.fillText('STRUCTURE  /  DATA  /  DESIGN', width * .07, height * .10);
      context.fillStyle = 'rgba(193, 184, 225, .55)';
      context.font = `${Math.max(9, width * .019)}px sans-serif`;
      context.fillText(showFrame ? 'DIGITAL STRUCTURAL FRAME' : 'CONCEPTUAL BRIDGE MODEL', width * .07, height * .93);
   };

   const resize = () => {
      const bounds = figure.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      draw();
   };

   const tick = (time) => {
      if (lastFrame) {
         const delta = Math.min(time - lastFrame, 50);
         angle += delta * (Math.PI * 2 / 12000);
         elapsed += delta;
      }
      lastFrame = time;
      draw();
      frameId = window.requestAnimationFrame(tick);
   };

   const updateMotion = () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      frameId = 0;
      lastFrame = 0;
      if (!reducedMotion.matches && inView && !document.hidden) {
         frameId = window.requestAnimationFrame(tick);
      } else {
         draw();
      }
   };

   canvas.hidden = false;
   figure.classList.add('home-visual--animated');
   resize();
   if ('ResizeObserver' in window) {
      new ResizeObserver(resize).observe(figure);
   } else {
      window.addEventListener('resize', resize);
   }
   if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
         inView = entries[0].isIntersecting;
         updateMotion();
      }).observe(figure);
   }
   reducedMotion.addEventListener('change', updateMotion);
   document.addEventListener('visibilitychange', updateMotion);
   updateMotion();
})();
