/* KAMPEON — synchronisation par code d'accès, sans compte e-mail.
   Le code n'ouvre aucun accès aux données Coach : il sert uniquement à la
   fonction Edge kampeon-sync, isolée sur les tables kp_. */
(() => {
  const ENDPOINT = 'https://woisfzwaedtowfgehqqf.supabase.co/functions/v1/kampeon-sync';
  const PIN_KEY = 'kampeon-sync-pin-v1';
  const KEYS = ['u13-championship-v3', 'kampeon-d2-v1', 'kampeon-tournaments-v1'];
  const originalSet = Storage.prototype.setItem;
  let ready = false, hydrating = false, timer = 0;

  const say = message => window.toast ? window.toast(message) : window.alert(message);
  const pin = () => localStorage.getItem(PIN_KEY) || '';
  const snapshot = () => Object.fromEntries(KEYS.map(key => [key, localStorage.getItem(key)]));

  async function request(method, body) {
    const currentPin = pin();
    if (!currentPin) throw new Error('code requis');
    const response = await fetch(ENDPOINT, {
      method,
      headers: { 'content-type': 'application/json', 'x-kampeon-pin': currentPin },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'synchronisation indisponible');
    return data;
  }

  function panel() {
    const root = document.createElement('div');
    root.className = 'drawer'; root.id = 'syncdrawer';
    root.innerHTML = `<div class="panel"><button class="close" id="syncClose">×</button><h2>Synchronisation KAMPEON</h2><p class="meta" id="syncStatus">Chargement du statut…</p><div id="syncLogin"><div class="field"><label>Code d’accès KAMPEON</label><input id="syncPin" type="password" autocomplete="current-password" placeholder="Ton code secret"></div><p class="notice">Ce code active la synchronisation entre tes appareils. Il n’ouvre aucun accès aux données Coach.</p><div class="actions"><button class="btn" id="activateSync">Activer la synchronisation</button><button class="btn light" id="syncCancel">Annuler</button></div></div><div id="syncAccount" hidden><div class="actions"><button class="btn light" id="pullSync">Actualiser depuis le nuage</button><button class="btn light" id="logout">Désactiver sur cet appareil</button></div></div></div>`;
    document.body.append(root);
    const close = () => root.classList.remove('open');
    let trigger = document.querySelector('#sync');
    if (!trigger) {
      trigger = document.createElement('button');
      trigger.id = 'sync'; trigger.className = 'btn light'; trigger.textContent = 'Synchroniser';
      document.querySelector('.bar')?.append(trigger);
    }
    trigger.onclick = () => { root.classList.add('open'); renderStatus(); };
    root.querySelector('#syncClose').onclick = close;
    root.querySelector('#syncCancel').onclick = close;
    root.querySelector('#activateSync').onclick = activate;
    root.querySelector('#pullSync').onclick = pull;
    root.querySelector('#logout').onclick = () => { localStorage.removeItem(PIN_KEY); ready = false; renderStatus(); say('Synchronisation désactivée sur cet appareil'); };
  }

  function renderStatus() {
    const status = document.querySelector('#syncStatus');
    const login = document.querySelector('#syncLogin');
    const account = document.querySelector('#syncAccount');
    if (pin()) {
      status.textContent = 'Synchronisation activée. Les modifications sont envoyées automatiquement.';
      login.hidden = true; account.hidden = false;
    } else {
      status.textContent = 'Les données restent sur cet appareil tant que le code n’est pas activé.';
      login.hidden = false; account.hidden = true;
    }
  }

  async function activate() {
    const value = document.querySelector('#syncPin').value.trim().toUpperCase();
    if (!value) return say('Indique le code d’accès KAMPEON.');
    originalSet.call(localStorage, PIN_KEY, value);
    try {
      await pull();
      say('Synchronisation activée sur cet appareil.');
    } catch (error) {
      localStorage.removeItem(PIN_KEY);
      ready = false; renderStatus();
      say(`Connexion impossible : ${error.message}`);
    }
  }

  async function pull() {
    if (!pin()) { renderStatus(); return; }
    const data = await request('GET');
    if (!data.state) { ready = true; await push(); renderStatus(); return; }
    hydrating = true;
    let changed = false;
    KEYS.forEach(key => {
      const remote = data.state.state?.[key];
      if (remote !== null && remote !== undefined && localStorage.getItem(key) !== remote) {
        originalSet.call(localStorage, key, remote); changed = true;
      }
    });
    hydrating = false; ready = true; renderStatus();
    if (changed) window.location.reload();
  }

  async function push() {
    if (!ready || hydrating || !pin()) return;
    try { await request('POST', { schema_version: 1, state: snapshot() }); }
    catch (error) { console.warn('KAMPEON sync:', error.message); }
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(push, 650); }
  Storage.prototype.setItem = function(key, value) {
    const result = originalSet.apply(this, arguments);
    if (!hydrating && KEYS.includes(key)) schedule();
    return result;
  };
  document.addEventListener('DOMContentLoaded', () => {
    panel();
    const bridge = document.createElement('script');
    bridge.src = 'kompo-bridge.js';
    document.head.append(bridge);
    if (pin()) pull().catch(error => { ready = false; console.warn('KAMPEON sync:', error.message); });
    else renderStatus();
  });
})();
