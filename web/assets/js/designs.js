/* More designs: the book (book.js reads it), other books, the design files and the bookmarks, all from the catalog.
   A piece with no price (or none left) says "coming soon" / "sold out" instead of being offered (MG.sale in mock.js). */
(function () {
  'use strict';
  const { $, t } = MG;
  const fill = (el, list, empty) => { if (list.length) el.innerHTML = list.map(MG.cellFor).join(''); else MG.state(el, 'empty', empty); };
  MG.page(function (why) {
    if (why === 'bag' || why === 'user') return;
    const books = MG.products('book').filter((p) => p.id !== (MG.book && MG.book.id));
    $('#books').hidden = !books.length; if (books.length) fill($('#bkgrid'), books);
    fill($('#dgrid'), MG.products('design'), t('New designs are on their way. Until they arrive, ask Farah for one of your own.', 'تصاميم جديدة في الطريق. وإلى أن تصل، اطلبوا من فرح تصميمًا خاصًا بكم.'));
    const marks = MG.products('bookmark');
    $('#bookmarks').hidden = !marks.length; if (marks.length) fill($('#bmgrid'), marks);
  });
})();
