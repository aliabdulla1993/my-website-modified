/*=============== SHARED SITE SCRIPT ===============*/
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/*=============== CUSTOM POINTER CURSOR ===============*/
if (!document.body.classList.contains('editorial-home') && !prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
   const cursor = document.createElement('span');
   cursor.className = 'cursor hide-cursor';
   cursor.setAttribute('aria-hidden', 'true');
   document.body.append(cursor);
   document.body.classList.add('has-custom-cursor');

   document.addEventListener('pointermove', ({ clientX, clientY, target }) => {
      cursor.style.setProperty('--cursor-x', `${clientX}px`);
      cursor.style.setProperty('--cursor-y', `${clientY}px`);
      cursor.classList.remove('hide-cursor');

      if (target instanceof Element) {
         cursor.classList.toggle(
            'cursor--interactive',
            Boolean(target.closest('a, button, input, select, [role="button"]'))
         );
      }
   }, { passive: true });

   document.addEventListener('pointerdown', () => cursor.classList.add('cursor--pressed'));
   document.addEventListener('pointerup', () => cursor.classList.remove('cursor--pressed'));
   document.addEventListener('pointercancel', () => cursor.classList.remove('cursor--pressed'));
   document.addEventListener('pointerout', event => {
      if (!event.relatedTarget) cursor.classList.add('hide-cursor');
   });
   document.addEventListener('keydown', () => cursor.classList.add('hide-cursor'));
   window.addEventListener('blur', () => cursor.classList.add('hide-cursor'));
}

/*=============== MOBILE NAVIGATION TOGGLE ===============*/
const navToggle = document.getElementById('nav-toggle');
const navMenu = document.getElementById('nav-menu');

if (navToggle && navMenu) {
   const setMenuState = (open) => {
      navMenu.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
   };

   navToggle.addEventListener('click', () => {
      const isOpen = navMenu.classList.contains('is-open');
      setMenuState(!isOpen);
   });

   navMenu.querySelectorAll('.nav__link').forEach(link => {
      link.addEventListener('click', () => setMenuState(false));
   });

   document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navMenu.classList.contains('is-open')) {
         setMenuState(false);
         navToggle.focus();
      }
   });

   document.addEventListener('click', (event) => {
      if (
         navMenu.classList.contains('is-open') &&
         event.target instanceof Node &&
         !navMenu.contains(event.target) &&
         !navToggle.contains(event.target)
      ) {
         setMenuState(false);
      }
   });
}

/*=============== WORK TABS ===============*/
const tabs = document.querySelectorAll('[data-target]');
const tabContents = document.querySelectorAll('[data-content]');

if (tabs.length && tabContents.length) {
   tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
         const targetSelector = tab.dataset.target;
         const targetContent = targetSelector ? document.querySelector(targetSelector) : null;
         if (!targetContent) return;

         tabContents.forEach((content) => content.classList.remove('work-active'));
         tabs.forEach((t) => t.classList.remove('work-active'));

         tab.classList.add('work-active');
         targetContent.classList.add('work-active');
      });
   });
}

/*=============== SERVICES ACCORDION ===============*/
const servicesButtons = document.querySelectorAll('.services__button');

if (servicesButtons.length) {
   const openCard = document.querySelector('.services__card.services-open .services__info');
   if (openCard) {
      openCard.style.height = `${openCard.scrollHeight}px`;
   }

   servicesButtons.forEach(button => {
      button.addEventListener('click', () => {
         const servicesCards = document.querySelectorAll('.services__card');
         const currentCard = button.closest('.services__card');
         if (!currentCard) return;

         const currentInfo = currentCard.querySelector('.services__info');
         const isCardOpen = currentCard.classList.contains('services-open');

         servicesCards.forEach(card => {
            card.classList.remove('services-open');
            card.classList.add('services-close');
            const info = card.querySelector('.services__info');
            if (info) info.style.height = '0';
            const btn = card.querySelector('.services__button');
            if (btn) btn.setAttribute('aria-expanded', 'false');
         });

         if (!isCardOpen && currentInfo) {
            currentCard.classList.remove('services-close');
            currentCard.classList.add('services-open');
            currentInfo.style.height = `${currentInfo.scrollHeight}px`;
            button.setAttribute('aria-expanded', 'true');
         }
      });
   });
}

/*=============== COPY EMAIL IN CONTACT ===============*/
const copyBtn = document.getElementById('contact-btn');
const copyEmailEl = document.getElementById('contact-email');

if (copyBtn && copyEmailEl) {
   const emailAddress = copyEmailEl.textContent.trim();

   copyBtn.addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
         navigator.clipboard.writeText(emailAddress).then(() => {
            copyBtn.innerHTML = 'Email copied <i class="ri-check-line" aria-hidden="true"></i>';
            setTimeout(() => {
               copyBtn.innerHTML = 'Copy email <i class="ri-file-copy-line" aria-hidden="true"></i>';
            }, 2000);
         }).catch(() => {
            window.location.href = `mailto:${emailAddress}`;
         });
      } else {
         window.location.href = `mailto:${emailAddress}`;
      }
   });
}

/*=============== CURRENT YEAR OF THE FOOTER ===============*/
const textYear = document.getElementById('footer-year');
if (textYear) {
   textYear.textContent = String(new Date().getFullYear());
}

/*=============== SCROLL SECTIONS ACTIVE LINK (HOME SECTIONS ONLY) ===============*/
const homeSections = document.querySelectorAll('main > section[id]');
const isHomePage = Boolean(document.getElementById('home'));
const isProfilePage = Boolean(document.getElementById('about-profile'));

if (isHomePage && homeSections.length) {
   const scrollActive = () => {
      const scrollY = window.scrollY;
      homeSections.forEach(section => {
         const id = section.id;
         const top = section.offsetTop - 90;
         const height = section.offsetHeight;
         const link = document.querySelector(`.nav__menu a[href="#${id}"]`);
         if (!link) return;

         link.classList.toggle('active-link', scrollY >= top && scrollY < top + height);
      });
   };
   window.addEventListener('scroll', scrollActive, { passive: true });
}

/*=============== SCROLL REVEAL ANIMATION ===============*/
if (!prefersReducedMotion && typeof ScrollReveal !== 'undefined' && (isHomePage || isProfilePage)) {
   const sr = ScrollReveal({
      origin: 'top',
      distance: '16px',
      duration: 480,
      delay: 0,
   });

   if (isHomePage) {
      sr.reveal('.page-hero__inner, .contact__container');
      sr.reveal('.hub-portal__card', { interval: 70, distance: '12px' });
   }

   if (isProfilePage) {
      sr.reveal('.about-profile__portrait', { origin: 'left' });
      sr.reveal('.about__data', { origin: 'right' });
   }
}
