/* the mimox-style shell: language buttons in the menu, the turning stamp's words, the back-to-top square, reveals */
(() => {
  const MG = window.MG; if (!MG) return;
  const { $, $$ } = MG, root = document.documentElement;
  root.classList.add('mx');

  /* the language row in the menu */
  const langs = () => $$('[data-setlang]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.setlang === 'ar') === MG.ar)));
  $$('[data-setlang]').forEach((b) => b.addEventListener('click', () => { const ar = b.dataset.setlang === 'ar'; if (ar !== MG.ar) MG.setLang(ar); }));

  /* the stamp: Latin letters are spread round the ring, Arabic keeps its own spacing */
  const stamp = () => $$('svg.mark textPath, .mx-stamp textPath').forEach((tp) => {
    if (!tp.dataset.len) tp.dataset.len = tp.getAttribute('textLength') || '';
    if (MG.ar) tp.removeAttribute('textLength'); else if (tp.dataset.len) tp.setAttribute('textLength', tp.dataset.len);
  });
  const paint = () => { langs(); stamp(); };
  paint(); MG.page((why) => { if (why === 'lang') paint(); });

  /* the menu: the page under it stays still */
  const mm = $('#mmenu');
  if (mm) new MutationObserver(() => root.classList.toggle('mx-menu', !mm.hidden)).observe(mm, { attributes: true, attributeFilter: ['hidden'] });

  /* back to top: after one screen, never over the footer */
  const up = $('#mxup'), ft = $('footer');
  if (up) {
    let overFoot = false;
    const tick = () => up.classList.toggle('on', scrollY > innerHeight && !overFoot);
    if (ft && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => { overFoot = e.isIntersecting; tick(); }).observe(ft);
    addEventListener('scroll', tick, { passive: true }); tick();
    up.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: MG.still ? 'auto' : 'smooth' }); });
  }
})();
