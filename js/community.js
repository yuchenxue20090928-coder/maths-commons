/* ================= board: a shared question board ================= */
/* 要真正上线：把下面 url 和 key 填上（Supabase 项目的两个值），再推送。空着 = 本机预览。 */
const FO_CFG = { url:'https://aitgvqkcmoozwtuuovvr.supabase.co',
                 key:'sb_publishable_DpfFxSMijhpbbRN-FGr6dg_FpZz2AkF' };
const FO_LIVE = !!(FO_CFG.url && FO_CFG.key);
const FO_LS = 'mc_board_v1';
const FO_MINE = 'mc_board_mine';
// Display owner badges only after server-side verification is available.
let boardReady = false;
let FO_POSTS = [];
let FO_OPEN = null;
let FO_BUSY = false;
let FO_ERR = '';

const foEsc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function foErrText(e){
  const m = String(e && e.message || '');
  const L = I18N[LANG];
  if (/permission denied/i.test(m)) return L['fo.err_grant'];
  if (/40[13]/.test(m)) return L['fo.err_auth'];
  if (/404/.test(m))   return L['fo.err_table'];
  return L['fo.err_net'];
}

// Best-effort contact screening; never claim this replaces server moderation.
const contactPattern = /(?:[\w.+-]+@[\w.-]+\.\w+|(?:^|\s)@[\w.-]+|(?:\+?\d[ ()-]*){10,15}|(?:微信|wechat|qq)\s*[:：]\s*\S+)/i;
function publicText(value){
  return contactPattern.test(value) ? (LANG==='zh'?'含联系方式，已隐藏。':'Hidden for privacy.') : foEsc(value);
}
function foMine(){ try { return JSON.parse(localStorage.getItem(FO_MINE) || '[]'); } catch(e){ return []; } }
function foMarkMine(id){
  const a = foMine(); const k = String(id);
  if (!a.includes(k)){ a.push(k); try { localStorage.setItem(FO_MINE, JSON.stringify(a.slice(-80))); } catch(e){} }
}
function foLocalAll(){ try { return JSON.parse(localStorage.getItem(FO_LS) || '[]'); } catch(e){ return []; } }
function foLocalSave(a){ try { localStorage.setItem(FO_LS, JSON.stringify(a)); } catch(e){} }

/* Supabase now issues two kinds of key: legacy JWT (eyJ…) and the new
   publishable key (sb_publishable_…). Both are sent as `apikey`; the
   Authorization header only helps the JWT kind, so on a 401 we retry
   without it rather than guessing which project is on which system. */
async function foFetch(path, opts){
  opts = opts || {};
  const extra = opts.headers || {};
  const mk = auth => Object.assign({}, opts, {
    headers: Object.assign(auth
      ? { apikey: FO_CFG.key, Authorization: 'Bearer ' + FO_CFG.key }
      : { apikey: FO_CFG.key }, extra)
  });
  let r = await fetch(FO_CFG.url + path, mk(true));
  if (r.status === 401 || r.status === 403){
    const body = await r.clone().text();
    if (!/permission denied/i.test(body)) r = await fetch(FO_CFG.url + path, mk(false));
  }
  return r;
}

// Only retrieve names explicitly submitted for public display.
const publicPrefix = 'MC-public:';
function authorField(){
  const zh = LANG === 'zh';
  return `<div class="field">
    <label for="foName">${zh?'公开署名（姓名或昵称）':'Public name or nickname'}</label>
    <input id="foName" type="text" required maxlength="32" autocomplete="off"
      aria-describedby="foNameHint" placeholder="${zh?'建议使用昵称':'A nickname is recommended'}">
    <div class="hint" id="foNameHint">${zh?'所有访客都能看到你的署名。':'Everyone can see this name.'}</div>
  </div>`;
}
function validAuthor(name){
  return name && name.length <= 32 && /[\p{L}\p{N}]/u.test(name) &&
    !contactPattern.test(name) && !/[@<>\p{C}]/u.test(name);
}
function authorLabel(row){
  const name = row.name?.startsWith(publicPrefix) ? row.name.slice(publicPrefix.length).trim() : '';
  return validAuthor(name) ? `<span class="fo-author" dir="auto">${foEsc(name)}</span>` : '';
}

async function foLoad(){
  if (!FO_LIVE){ FO_POSTS = foLocalAll(); return; }
  const r = await foFetch('/rest/v1/forum_posts?select=id,body,tried,track,parent_id,created_at&order=created_at.asc');
  if (!r.ok) throw new Error('load ' + r.status + ' ' + await r.text());
  const rows = await r.json();
  // Keep discussions readable if the server restricts access to the name column.
  const names = await foFetch('/rest/v1/forum_posts?select=id,name&name=like.MC-public:*')
    .then(res=>res.ok ? res.json() : []).catch(()=>[]);
  const byId = new Map(names.map(row=>[row.id,row.name]));
  for (const row of rows) row.name = byId.get(row.id);
  const seen = new Set(rows.map(row=>row.id));
  FO_POSTS = rows.concat(FO_POSTS.filter(post=>!seen.has(post.id)));
}

async function foInsert(row){
  if (!FO_LIVE){
    const a = foLocalAll();
    const rec = Object.assign({ id: 'L' + Date.now() + Math.floor(Math.random() * 900), created_at: new Date().toISOString() }, row);
    a.push(rec); foLocalSave(a); return rec;
  }
  const r = await foFetch('/rest/v1/forum_posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify(row)
  });
  if (!r.ok) throw new Error('post ' + r.status + ' ' + await r.text());
  const j = await r.json();
  return Array.isArray(j) ? j[0] : j;
}

const foQ = () => FO_POSTS.filter(p => p.parent_id == null)
  .sort((a, b) => String(b.created_at) > String(a.created_at) ? 1 : -1);
const foR = id => FO_POSTS.filter(p => String(p.parent_id) === String(id))
  .sort((a, b) => String(a.created_at) > String(b.created_at) ? 1 : -1);

function foWhen(iso){
  if (!iso) return '';
  const d = new Date(iso); if (isNaN(d.getTime())) return '';
  const p = n => String(n).padStart(2, '0');
  return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

function foTrackName(t){
  const L = I18N[LANG];
  if (t && TRACKS[t]) return pickShort(TRACKS[t]);
  return L['ak.t5'];
}

function foCard(p){
  const L = I18N[LANG];
  const n = foR(p.id).length;
  const mine = foMine().includes(String(p.id));
  const rep = n ? n + ' ' + (LANG === 'zh' ? '条回复' : (n === 1 ? 'reply' : 'replies'))
                : (LANG === 'zh' ? '还没有回复' : 'no reply yet');
  return `<button class="fo-card${mine ? ' mine' : ''}" type="button" data-q="${foEsc(p.id)}">`
       +   `<div class="q">${publicText(p.body)}</div>`
       +   `<div class="f"><span class="tag">${mine ? '<i class="mine-dot"></i>' : ''}${foEsc(foTrackName(p.track))}</span>`
       +   `<span class="rep${n ? '' : ' zero'}">${rep}</span></div>`
       + `</button>`;
}

function renderPeerWork(){
  for (const list of document.querySelectorAll('.peer-work')){
    const answers = foQ().filter(p=>p.body?.startsWith(list.dataset.key+'\n'));
    list.innerHTML = answers.map((p,i)=>`<button type="button" data-q="${foEsc(p.id)}">${LANG==='zh'?'同学解法':'Peer solution'} ${i+1} · ${foR(p.id).length} ${LANG==='zh'?'条回复':'replies'}</button>`).join('');
  }
}

function foRenderStream(){
  renderPeerWork();
  const empty = $('#foEmpty'), stream = $('#foStream');
  const L = I18N[LANG];
  const qs = foQ();
  stream.innerHTML = qs.map(foCard).join('');
  stream.hidden = !qs.length;
  empty.innerHTML = !qs.length && boardReady && !FO_ERR
    ? `<div class="fo-empty"><b>${L['fo.empty_t']}</b><span>${L['fo.empty_s']}</span></div>` : '';
  $('#foCount').textContent = qs.length ? qs.length + (LANG==='zh'?' 条讨论':' discussions') : '';
  if (qs.length && !stream.classList.contains('bloom')){
    const reveal = new IntersectionObserver(([entry],observer)=>{
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const cards = [...stream.children];
      const offsets = cards.map(card=>[
        stream.clientWidth/2 - card.offsetLeft - card.offsetWidth/2,
        Math.min(stream.clientHeight,460)/2 - card.offsetTop - card.offsetHeight/2
      ]);
      cards.forEach((card,i)=>{
        const [x,y] = offsets[i];
        card.style.setProperty('--dx',Math.max(-145,Math.min(145,x))+'px');
        card.style.setProperty('--dy',Math.max(-90,Math.min(90,y))+25+'px');
        card.style.setProperty('--tilt', (x>0?5:-5)+'deg');
        card.style.setProperty('--delay',Math.min(400,Math.hypot(x,y)*.6)+'ms');
      });
      stream.classList.add('bloom');
    });
    reveal.observe(stream);
  }
}

function foBanner(){
  const n = $('#foNote'); if (!n) return;
  if (FO_LIVE && !FO_ERR){ n.hidden = true; return; }
  n.hidden = false;
  if (FO_LIVE){
    n.innerHTML = foErrText({ message: FO_ERR });
    return;
  }
  n.innerHTML = I18N[LANG]['fo.local'];
}

let boardTrigger;
function foShow(){
  const m = $('#foModal'); if (!m) return;
  if (!m.classList.contains('on')) boardTrigger = document.activeElement;
  m.classList.add('on'); m.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  $('#foClose').focus();
}
function foHide(){
  const m = $('#foModal'); if (!m) return;
  if (!m.classList.contains('on')) return;
  $('#foPane').replaceChildren();
  (boardTrigger?.isConnected ? boardTrigger : $('#foNew')).focus({preventScroll:true});
  m.classList.remove('on'); m.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  FO_OPEN = null;
}

function foOpenThread(id){
  const L = I18N[LANG];
  const q = FO_POSTS.find(p => String(p.id) === String(id));
  if (!q) return;
  FO_OPEN = id;
  const reps = foR(id);
  const mine = foMine().includes(String(id));
  const pane = $('#foPane');
  pane.innerHTML = `
    <div class="fo-kicker"><span>${foEsc(foTrackName(q.track))}</span>${authorLabel(q)}${mine ? `<span>· ${L['fo.yours']}</span>` : ''}</div>
    <p class="fo-qtext">${publicText(q.body)}</p>
    ${q.tried ? `<div class="fo-tried"><b>${L['fo.tried']}</b>${publicText(q.tried)}</div>` : ''}
    <div class="fo-reps">
      ${reps.length ? reps.map(r => `
        <div class="fo-rep">
          <div class="who">${authorLabel(r)}<span>${foWhen(r.created_at)}</span></div>
          <div class="bd">${publicText(r.body)}</div>
        </div>`).join('') : `<div class="fo-norep">${L['fo.norep']}</div>`}
    </div>
    <form class="fo-cform" id="foReplyForm">
      ${authorField()}
      <div class="field">
        <label for="foRB">${L['fo.reply_l']}</label>
        <textarea id="foRB" placeholder="${foEsc(L['fo.reply_ph'])}"></textarea>
      </div>
      <button class="askbtn" type="submit">${L['fo.reply_btn']}</button>
      <p class="privacy">${L["fo.sub"]}</p><div class="askmsg" role="status" id="foMsg"></div>
    </form>`;
  foShow();
  const form = $('#foReplyForm');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#foMsg');
    const body = ($('#foRB').value || '').trim();
    if (body.length < 2){ msg.className = 'askmsg err'; msg.textContent = L['fo.err_short']; return; }
    if (contactPattern.test(body) || contactPattern.test(form.querySelector('#foTB')?.value || '')){
      msg.textContent = LANG==='zh'?'请先移除联系方式。':'Remove contact details before posting.';
      return;
    }
    const author = form.querySelector('#foName');
    const name = author.value.trim();
    if (!validAuthor(name)){
      msg.textContent = LANG==='zh'?'请填写不含联系方式的姓名或昵称。':'Enter a name or nickname without contact details.';
      author.focus();
      return;
    }
    if (FO_BUSY) return;
    msg.textContent = '';
    FO_BUSY = true;
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    try {
      const rec = await foInsert({ name:publicPrefix+name, parent_id: q.id, body,
        is_owner: false });
      FO_POSTS.push(rec);
      foRenderStream();
      if (!form.isConnected) return;
      foOpenThread(id);
      const m2 = $('#foMsg'); if (m2) m2.textContent = L['fo.ok_reply'];
    } catch (err) {
      msg.className = 'askmsg err'; msg.textContent = foErrText(err);
      if (btn) btn.disabled = false;
    } finally { FO_BUSY = false; }
  });
}

function foOpenCompose(problem){
  const L = I18N[LANG];
  FO_OPEN = null;
  $('#foPane').innerHTML = `
    <div class="fo-kicker"><span>${L['fo.compose_k']}</span></div>
    <form id="foNewForm">
      ${authorField()}
      <div class="field">
        <label for="foQB">${L['fo.q_l']}</label>
        <textarea id="foQB" placeholder="${foEsc(L['fo.q_ph'])}"></textarea>
        <div class="hint">${L['fo.q_h']}</div>
      </div>
      <div class="field">
        <label for="foTB">${L['fo.tried_l']}</label>
        <textarea id="foTB" placeholder="${foEsc(L['fo.tried_ph'])}"></textarea>
      </div>
      <div class="f2">
        <div class="field">
          <label for="foTS">${L['fo.track_l']}</label>
          <select id="foTS">
            <option value="m9709">${L['ak.t1']}</option>
            <option value="m9231">${L['ak.t2']}</option>
            <option value="adm">${L['ak.t3']}</option>
            <option value="comp">${L['ak.t4']}</option>
            <option value="other">${L['ak.t5']}</option>
          </select>
        </div>
      </div>
      <button class="askbtn" type="submit">${L['fo.post']}</button>
      <p class="privacy">${L["fo.sub"]}</p><div class="askmsg" role="status" id="foMsg"></div>
    </form>`;
  foShow();
  const form = $('#foNewForm');
  const key = problem ? `[MC ${weekDate(selectedWeek)} Q${problem}]\n` : '';
  if (problem){
    const zh = LANG==='zh';
    $('#foPane .fo-kicker span').textContent = weekDate(selectedWeek)+' · '+pick(practicePair(selectedWeek)[problem-1]);
    form.querySelector('label[for=foQB]').textContent = zh?'我的解法':'My solution';
    $('#foQB').placeholder = zh?'写下你的推理过程…':'Explain your reasoning…';
    form.querySelector('.hint').textContent = zh?'解答将公开在本题下方和论坛中。':'Your solution will appear under this problem and on the public board.';
    form.querySelector('button').textContent = zh?'发布解法':'Post solution';
    $('#foTB').closest('.field').hidden = true;
    $('#foTS').value = selectedWeek ? 'other' : problem===1?'m9709':'comp';
    $('#foTS').closest('.f2').hidden = true;
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#foMsg');
    const body = ($('#foQB').value || '').trim();
    if (body.length < 6){ msg.className = 'askmsg err'; msg.textContent = L['fo.err_q']; $('#foQB').focus(); return; }
    if (contactPattern.test(body) || contactPattern.test(form.querySelector('#foTB')?.value || '')){
      msg.textContent = LANG==='zh'?'请先移除联系方式。':'Remove contact details before posting.';
      return;
    }
    const author = form.querySelector('#foName');
    const name = author.value.trim();
    if (!validAuthor(name)){
      msg.textContent = LANG==='zh'?'请填写不含联系方式的姓名或昵称。':'Enter a name or nickname without contact details.';
      author.focus();
      return;
    }
    if (FO_BUSY) return;
    msg.textContent = '';
    FO_BUSY = true;
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    try {
      const rec = await foInsert({
        name:publicPrefix+name, body:key+body, tried: ($('#foTB').value || '').trim() || null,
        track: $('#foTS').value,
        is_owner: false
      });
      FO_POSTS.push(rec);
      foMarkMine(rec.id);
      foRenderStream();
      if (form.isConnected) foOpenThread(rec.id);
    } catch (err) {
      msg.className = 'askmsg err'; msg.textContent = foErrText(err);
      if (btn) btn.disabled = false;
    } finally { FO_BUSY = false; }
  });
}

(function foInit(){
  const modal = $('#foModal');
  if (!modal) return;

  document.addEventListener('click', e => {
    const card = e.target.closest && e.target.closest('.fo-card,.peer-work button');
    if (card && card.dataset.q) { foOpenThread(card.dataset.q); }
  });
  const nb = $('#foNew');
  if (nb) nb.addEventListener('click', ()=>foOpenCompose());
  $('#qgrid').addEventListener('click',e=>{
    if (e.target.dataset.problem) foOpenCompose(Number(e.target.dataset.problem));
  });
  const xb = $('#foClose');
  if (xb) xb.addEventListener('click', foHide);
  modal.addEventListener('click', e => { if (e.target === modal) foHide(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') foHide(); });

  foBanner();
  foRenderStream();
  const retry = $('#loadBoard');
  async function refreshBoard(){
    retry.hidden = true;
    try { await foLoad(); FO_ERR = ''; boardReady = true; }
    catch(err){ FO_ERR = String(err.message || 'net'); retry.hidden = false; }
    foBanner();
    foRenderStream();
  }
  retry.addEventListener('click',refreshBoard);
  const near = new IntersectionObserver(entries=>{
    if (!entries.some(entry=>entry.isIntersecting)) return;
    near.disconnect();
    refreshBoard();
  },{rootMargin:'300px'});
  near.observe($('#weekly'));
  near.observe($('#ask'));
})();
