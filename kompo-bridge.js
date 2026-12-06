/* KAMPEON — passerelle explicite vers KOMPO.
   Aucune table n'est exposée au navigateur : toutes les opérations passent
   par l'Edge Function kampeon-kompo et le code KAMPEON déjà activé. */
(() => {
  const API = 'https://woisfzwaedtowfgehqqf.supabase.co/functions/v1/kampeon-kompo';
  const PIN_KEY = 'kampeon-sync-pin-v1';
  const competition = {
    phase1: { key: 'phase1-n3-poule-a', type: 'phase1', label: 'Phase 1 · Niveau 3 · Poule A' },
    phase2: { key: 'phase2-d2-poule-a', type: 'phase2', label: 'Phase 2 · D2 · Poule A' },
    amicaux: { key: 'amicaux', type: 'friendly', label: 'Amicaux' },
    tournament: { key: 'tournois', type: 'tournament', label: 'Tournois' },
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
  const slug = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const say = message => window.toast ? window.toast(message) : window.alert(message);

  async function api(action, payload = {}) {
    const pin = localStorage.getItem(PIN_KEY) || '';
    if (!pin) throw new Error('Active d’abord la synchronisation KAMPEON.');
    const response = await fetch(API, { method:'POST', headers:{ 'content-type':'application/json', 'x-kampeon-pin':pin }, body:JSON.stringify({ action, ...payload }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'passerelle indisponible');
    return data;
  }
  function activeCompetition() { return competition[document.body.dataset.world] || null; }
  function matchMeta(node, index) {
    const comp = activeCompetition();
    const input = node.querySelector('input[data-k]');
    if (!comp || !input) return null;
    const teams = [...node.querySelectorAll('.team span')].map(x => x.textContent.trim());
    if (!teams.some(name => /bouc/i.test(name))) return null;
    const round = input.dataset.k || 'match';
    const order = input.dataset.i || index;
    const label = [round, ...teams].filter(Boolean).join(' · ');
    return { match_key:[comp.type, slug(round), order].join(':'), competition_key:comp.key, competition_type:comp.type, match_label:label };
  }
  function panel() {
    let root = document.querySelector('#kpKompoPanel');
    if (root) return root;
    root = document.createElement('div');
    root.id = 'kpKompoPanel';
    root.className = 'kp-panel';
    root.innerHTML = '<section class="kp-sheet"><button type="button" class="kp-close" aria-label="Fermer">×</button><div class="kp-content"></div></section>';
    document.body.append(root);
    root.querySelector('.kp-close').onclick = () => root.classList.remove('open');
    root.addEventListener('click', event => { if (event.target === root) root.classList.remove('open'); });
    return root;
  }
  function drawPlayers(meta, composition, events = []) {
    const root = panel(); const content = root.querySelector('.kp-content');
    const players = composition?.composition?.players || [];
    const count = (id, type) => events.filter(event => event.player_id === id && event.event_type === type).length;
    const cards = players.map(player => {
      const goals = count(player.player_id, 'goal'); const assists = count(player.player_id, 'assist');
      return '<article class="kp-player" data-player="'+esc(player.player_id)+'"><img src="'+esc(player.photo_off)+'" alt=""><div><strong>'+esc(player.first_name)+' '+esc(player.last_name)+'</strong><small>N° '+esc(player.shirt_number || '—')+' · '+esc(player.position_code || '—')+'</small></div><div class="kp-counter"><span>Buts</span><button data-change="goal:-1">−</button><b data-count="goal">'+goals+'</b><button data-change="goal:1">+</button></div><div class="kp-counter"><span>Passes</span><button data-change="assist:-1">−</button><b data-count="assist">'+assists+'</b><button data-change="assist:1">+</button></div></article>';
    }).join('');
    const statisticsAction = meta.competition_type === 'friendly' ? '' : '<button class="btn light" id="kpStats">Voir les classements</button>';
    content.innerHTML = '<p class="kp-kicker">'+esc(meta.competition_type.toUpperCase())+'</p><h2>'+esc(meta.match_label)+'</h2><p class="kp-intro">Composition reçue de KOMPO. Les buts et les passes ne peuvent être attribués qu’aux joueurs sélectionnés.</p>'+cards+'<div class="kp-actions"><button class="btn" id="kpSaveEvents">Enregistrer les actions</button>'+statisticsAction+'</div>';
    const update = (card, type, delta) => { const target = card.querySelector('[data-count="'+type+'"]'); target.textContent = Math.max(0, Number(target.textContent) + delta); };
    content.querySelectorAll('[data-change]').forEach(button => button.onclick = () => { const [type, delta] = button.dataset.change.split(':'); update(button.closest('.kp-player'), type, Number(delta)); });
    content.querySelector('#kpSaveEvents').onclick = async () => {
      const next = [];
      content.querySelectorAll('.kp-player').forEach(card => ['goal','assist'].forEach(type => {
        const total = Number(card.querySelector('[data-count="'+type+'"]').textContent);
        for (let i = 0; i < total; i++) next.push({ player_id:card.dataset.player, event_type:type });
      }));
      try { const result = await api('replace_events', { match_key:meta.match_key, events:next }); say(result.saved+' action(s) enregistrée(s)'); }
      catch (error) { say(error.message); }
    };
    const statisticsButton = content.querySelector('#kpStats');
    if (statisticsButton) statisticsButton.onclick = () => openStats(meta.competition_key, meta.match_label);
    root.classList.add('open');
  }
  async function openMatch(meta) {
    try {
      const data = await api('get', { match_key:meta.match_key });
      if (data.composition?.published_at) return drawPlayers(meta, data.composition);
      const prepared = await api('prepare', meta);
      const target = new URL('https://bouchard6ril-dev.github.io/KOMPO/');
      target.searchParams.set('kp_match', meta.match_key);
      target.searchParams.set('kp_token', prepared.publish_token);
      target.searchParams.set('kp_return', location.href);
      target.searchParams.set('kp_label', meta.match_label);
      window.open(target.toString(), '_blank', 'noopener');
      say('KOMPO est ouvert : valide la composition puis reviens ici pour l’importer.');
    } catch (error) { say(error.message); }
  }
  async function openStats(competitionKey, title) {
    const root = panel(); const content = root.querySelector('.kp-content');
    content.innerHTML = '<p class="kp-kicker">STATISTIQUES</p><h2>'+esc(title)+'</h2><p class="kp-intro">Chargement des buteurs et passeurs…</p>'; root.classList.add('open');
    try {
      const data = await api('stats', { competition_key:competitionKey });
      const rows = data.rows || [];
      content.innerHTML = '<p class="kp-kicker">STATISTIQUES</p><h2>'+esc(title)+'</h2><div class="kp-ranking">'+(rows.length ? rows.map((row, index) => '<article><b>'+String(index + 1)+'</b><img src="'+esc(row.photo_off)+'" alt=""><strong>'+esc(row.first_name)+' '+esc(row.last_name)+'</strong><span>'+esc(row.goals)+' but'+(row.goals > 1 ? 's' : '')+' · '+esc(row.assists)+' passe'+(row.assists > 1 ? 's' : '')+'</span></article>').join('') : '<p class="kp-intro">Aucune action saisie pour cette compétition.</p>')+'</div>';
    } catch (error) { content.innerHTML = '<h2>Statistiques</h2><p class="kp-error">'+esc(error.message)+'</p>'; }
  }
  function decorate() {
    const comp = activeCompetition();
    if (!comp) return;
    document.querySelectorAll('.matches .match').forEach((node, index) => {
      if (node.querySelector('.kp-compo-open')) return;
      const meta = matchMeta(node, index); if (!meta) return;
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'kp-compo-open'; button.textContent = 'KOMPO';
      button.onclick = () => openMatch(meta);
      node.querySelector('.matchhead')?.append(button);
    });
    const nav = document.querySelector('.world-switch');
    if (comp.type !== 'friendly' && nav && !nav.querySelector('.kp-stats-open')) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'kp-stats-open'; button.textContent = 'Stats';
      button.onclick = () => openStats(comp.key, comp.label); nav.append(button);
    }
  }
  const style = document.createElement('style');
  style.textContent = '.kp-compo-open,.kp-stats-open{border:1px solid #2e9b72;border-radius:8px;background:#e8fff3;color:#116646;font-weight:900;cursor:pointer;padding:5px 8px;font-size:11px}.kp-stats-open{margin-left:auto;align-self:center}.kp-panel{position:fixed;inset:0;z-index:99;background:#05111bb8;display:none;padding:20px;overflow:auto}.kp-panel.open{display:grid;place-items:center}.kp-sheet{position:relative;width:min(820px,100%);max-height:calc(100vh - 40px);overflow:auto;border-radius:20px;background:#fff;color:#13273b;padding:24px;box-shadow:0 30px 90px #0008}.kp-close{position:absolute;right:14px;top:10px;border:0;background:transparent;font-size:30px;cursor:pointer;color:#486}.kp-kicker{margin:0;color:#137250;font-weight:900;font-size:11px;letter-spacing:.12em}.kp-sheet h2{margin:5px 36px 6px 0}.kp-intro{color:#587082;line-height:1.4}.kp-player{display:grid;grid-template-columns:50px 1fr auto auto;gap:10px;align-items:center;border-top:1px solid #e6eef2;padding:9px 0}.kp-player img,.kp-ranking img{width:46px;height:46px;border-radius:50%;object-fit:cover;background:#edf3f4}.kp-player small{display:block;color:#647b8c;margin-top:3px}.kp-counter{display:grid;grid-template-columns:repeat(3,26px);align-items:center;text-align:center}.kp-counter span{grid-column:1/-1;font-size:10px;color:#687f8e;font-weight:800}.kp-counter button{border:1px solid #c9dce2;border-radius:6px;background:#fff;font-weight:900;cursor:pointer}.kp-counter b{font-size:15px}.kp-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}.kp-ranking article{display:grid;grid-template-columns:26px 46px 1fr auto;gap:10px;align-items:center;padding:9px 0;border-top:1px solid #e6eef2}.kp-ranking article>b{color:#196e51}.kp-ranking span{font-size:12px;color:#536e80}.kp-error{color:#a12727}@media(max-width:650px){.kp-panel{padding:8px}.kp-sheet{padding:18px 14px}.kp-player{grid-template-columns:42px 1fr auto}.kp-player>img{width:40px;height:40px}.kp-counter{grid-column:3}.kp-ranking article{grid-template-columns:24px 40px 1fr}.kp-ranking span{grid-column:2/-1}.kp-stats-open{display:none}}';
  document.head.append(style);
  const former = window.render;
  if (typeof former === 'function') window.render = function() { const result = former.apply(this, arguments); queueMicrotask(decorate); return result; };
  document.addEventListener('DOMContentLoaded', () => setTimeout(decorate, 0));
})();
