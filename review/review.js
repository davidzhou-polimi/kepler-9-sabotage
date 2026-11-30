// The review of a project's open decisions (layout drawn by David on 2026-11-30, for every project):
//   left   the problem: its number, its title, what it is about, and a slideshow of the real screens (‹ ›)
//   right  the proposals (one is picked), a comment, the pager 1/N
//   bottom a progress bar; after the last problem, every answer in one text to copy
// Only what is still to decide goes in it: what is decided lives in an archive elsewhere.
// Keys: ← → the screens of a problem, ↑ ↓ the problems (not while typing a comment). The address keeps the place:
// review.html#<problem id> opens that problem, #<problem id>/<n> that screen. Answers are kept in the browser.
//
// mountReview(el, {
//   id,                      where the answers are kept (one name per project and round)
//   title,                   the name of the review, at the top of the text to copy
//   problems: [{
//     id, title, text,       text: HTML (paragraphs)
//     screens: [{ html, caption, after(el), play(el) }],   after: called once the screen is on the page (to scroll, to fix);
//                            play: the screen moves (a transition); a «Guarda» button under it plays it, and it plays once by itself
//     options: [{ key, label, note, rec }],      rec: the proposal recommended
//   }],
//   onScreen(el),            called for every screen once it is on the page, before after()
//   story: true              a story, not a review: each step has `side` (HTML) in place of the proposals and the
//                            comment, and there is no last screen of answers
// })
export function mountReview(el, cfg) {
  const { problems } = cfg;
  const N = problems.length;
  const last = cfg.story ? N - 1 : N; // (the last page: the answers, or in a story its last step)
  const store = `review:${cfg.id}`;
  const load = () => { try { return JSON.parse(localStorage.getItem(store)) || {}; } catch { return {}; } };
  const answers = load();
  const save = () => { try { localStorage.setItem(store, JSON.stringify(answers)); } catch { /* private mode */ } };
  let p = 0; // the problem on the screen (N: the last screen, the answers)
  let s = 0; // its screen
  const fromHash = () => {
    const [id, n] = decodeURIComponent(location.hash.slice(1)).split('/');
    const i = id === 'risposte' ? N : problems.findIndex((x) => x.id === id);
    if (i >= 0) { p = i; s = Math.max(0, (Number(n) || 1) - 1); }
  };
  fromHash();
  const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  el.classList.add('rv');
  el.innerHTML = '<div class="rv-main"></div><div class="rv-bar"><i></i></div>';
  const main = el.querySelector('.rv-main');
  const bar = el.querySelector('.rv-bar > i');

  function summary() {
    const lines = [`${cfg.title}`, ''];
    problems.forEach((x, i) => {
      const a = answers[x.id] || {};
      const o = x.options.find((y) => y.key === a.choice);
      lines.push(`${i + 1}. ${x.title}: ${o ? o.label : '(da scegliere)'}`);
      if (a.comment && a.comment.trim()) lines.push(`   Commento: ${a.comment.trim().replace(/\n/g, '\n   ')}`);
    });
    return lines.join('\n');
  }

  function draw() {
    // nothing to decide: say so, and where the decided things are (cfg.archive: its address)
    if (!N) {
      bar.style.width = '100%';
      main.innerHTML = `<section class="rv-end"><p class="rv-kicker">Revisione</p><h1 class="rv-title">Niente da decidere</h1>${cfg.archive ? `<p class="rv-text">Le cose decise sono nell'<a href="${cfg.archive}">archivio delle tavole</a>.</p>` : ''}</section>`;
      return;
    }
    const where = p === N ? 'risposte' : `${problems[p].id}${s ? `/${s + 1}` : ''}`;
    if (decodeURIComponent(location.hash.slice(1)) !== where) history.replaceState(null, '', `#${where}`);
    bar.style.width = `${(Math.min(p + 1, N) / N) * 100}%`;
    const pager = `<div class="rv-pager"><button type="button" data-rv="up" aria-label="Indietro" ${p === 0 ? 'disabled' : ''}>&lsaquo;</button><span>${Math.min(p + 1, N)}/${N}</span><button type="button" data-rv="down" aria-label="Avanti" ${p === last ? 'disabled' : ''}>&rsaquo;</button></div>`;
    if (p === N) {
      main.innerHTML = `<section class="rv-end"><p class="rv-kicker">Fine</p><h1 class="rv-title">Le tue risposte</h1>
        <pre class="rv-sum"></pre>
        <div class="rv-row"><button type="button" class="rv-copy" data-rv="copy">Copia le risposte</button><span class="rv-done" aria-live="polite"></span>
        <span style="margin-left:auto;width:200px">${pager}</span></div></section>`;
      main.querySelector('.rv-sum').textContent = summary();
      return;
    }
    const x = problems[p];
    const a = answers[x.id] || {};
    const sc = x.screens[s];
    main.innerHTML = `
      <section class="rv-left">
        <p class="rv-kicker">${cfg.story ? (x.kicker || `Passo ${p + 1}`) : `Problema #${p + 1}`}</p>
        <h1 class="rv-title">${x.title}</h1>
        ${x.text ? `<div class="rv-text">${x.text}</div>` : ''}
        <div class="rv-stage">
          <div class="rv-view">
            <button type="button" class="rv-arrow rv-prev" data-rv="left" aria-label="Schermata precedente" ${s === 0 ? 'disabled' : ''}>&lsaquo;</button>
            <div class="rv-fit"><div class="rv-shot">${sc ? sc.html : ''}</div></div>
            <button type="button" class="rv-arrow rv-next" data-rv="right" aria-label="Schermata successiva" ${s >= x.screens.length - 1 ? 'disabled' : ''}>&rsaquo;</button>
          </div>
          <div class="rv-cap"><b>${sc ? sc.caption : ''}</b>${sc?.play ? '<button type="button" class="rv-play" data-rv="play">Guarda</button>' : ''}<span>${x.screens.length ? `${s + 1}/${x.screens.length}` : ''}</span></div>
        </div>
      </section>
      <aside class="rv-right">
        ${cfg.story ? `<div class="rv-side">${x.side || ''}</div>${pager}<p class="rv-keys">← → schermate · ↑ ↓ passi</p></aside>` : ''}${cfg.story ? '' : `
        <h2 class="rv-h">Proposta</h2>
        <div class="rv-opts">${x.options.map((o) => `<label class="rv-opt"><input type="radio" name="rv-${esc(x.id)}" value="${esc(o.key)}" ${a.choice === o.key ? 'checked' : ''}><b>${o.label}${o.rec ? '<span class="rv-rec">Consigliata</span>' : ''}</b>${o.note ? `<small>${o.note}</small>` : ''}</label>`).join('')}</div>
        <h2 class="rv-h">Commenti</h2>
        <textarea class="rv-comment" rows="5" placeholder="Scrivi qui">${esc(a.comment || '')}</textarea>
        ${pager}
        <p class="rv-keys">← → schermate · ↑ ↓ problemi</p>
      </aside>`}`;
    const shot = main.querySelector('.rv-shot');
    if (sc) {
      cfg.onScreen?.(shot);
      sc.after?.(shot);
    }
    fit();
    if (sc?.play) setTimeout(() => { if (main.contains(shot)) sc.play(shot); }, 600);
  }
  // the screen as large as the view lets it be, whole
  function fit() {
    const view = main.querySelector('.rv-view');
    const shot = main.querySelector('.rv-shot');
    if (!view || !shot) return;
    shot.style.transform = '';
    const w = shot.scrollWidth, h = shot.scrollHeight;
    const k = Math.min((view.clientWidth - 112) / w, (view.clientHeight - 24) / h, 2.2);
    shot.style.transform = `scale(${k})`;
    const box = shot.parentElement;
    box.style.width = `${w * k}px`; box.style.height = `${h * k}px`;
    box.style.marginLeft = `${(-w * k) / 2}px`; box.style.marginTop = `${(-h * k) / 2}px`;
  }

  const go = (np, ns = 0) => { p = Math.max(0, Math.min(last, np)); s = ns; draw(); };
  const screen = (d) => { const n = problems[p]?.screens.length || 0; const ns = s + d; if (p < N && ns >= 0 && ns < n) { s = ns; draw(); } };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rv]');
    if (!b || b.disabled) return;
    const k = b.dataset.rv;
    if (k === 'left') screen(-1);
    if (k === 'right') screen(1);
    if (k === 'play') { const sc = problems[p]?.screens[s]; const shot = main.querySelector('.rv-shot'); if (sc?.play && shot) sc.play(shot); }
    if (k === 'up') go(p - 1);
    if (k === 'down') go(p + 1);
    if (k === 'copy') {
      const t = summary();
      const ok = () => { el.querySelector('.rv-done').textContent = 'Copiate'; };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, () => select());
      else select();
    }
  });
  const select = () => { const r = document.createRange(); r.selectNodeContents(el.querySelector('.rv-sum')); getSelection().removeAllRanges(); getSelection().addRange(r); };
  el.addEventListener('change', (e) => {
    if (e.target.type !== 'radio') return;
    const x = problems[p];
    answers[x.id] = { ...answers[x.id], choice: e.target.value };
    save();
  });
  el.addEventListener('input', (e) => {
    if (!e.target.matches('.rv-comment')) return;
    const x = problems[p];
    answers[x.id] = { ...answers[x.id], comment: e.target.value };
    save();
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.matches?.('textarea, input[type=text]')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); screen(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); screen(1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); go(p - 1); }
    if (e.key === 'ArrowDown') { e.preventDefault(); go(p + 1); }
  });
  addEventListener('resize', fit);
  addEventListener('hashchange', () => { fromHash(); draw(); });
  draw();
  return { redraw: draw, fit };
}
