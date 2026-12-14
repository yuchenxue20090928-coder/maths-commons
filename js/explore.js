const INITIAL_HANDOUTS = 8;
// Count unordered representations by adding one denomination at a time.
function coinCount(n) {
  const counts = Array(n + 1).fill(0);
  counts[0] = 1;
  for (const coin of [1, 2, 5]) {
    for (let i = coin; i <= n; i++) counts[i] += counts[i - coin];
  }
  return counts[n];
}

function showCount() {
  const input = $('#amount');
  const n = input.valueAsNumber;
  const zh = LANG === 'zh';
  const proof = $('#countProof');
  if (!input.validity.valid) {
    $('#ways').textContent = zh ? '请输入 0 到 1996 的整数' : 'Enter a whole number from 0 to 1996';
    proof.textContent = '';
    return;
  }
  const count = coinCount(n).toLocaleString('en-US');
  $('#ways').textContent = zh ? n + ' 有 ' + count + ' 种凑法' :
    count + (n < 2 ? ' way to make ' : ' ways to make ') + n;

  // An independent check: fixing the number of fives leaves only twos and ones.
  const terms = Math.floor(n / 5) + 1;
  const ways = k => Math.floor((n - 5 * k) / 2) + 1;
  const explanation = zh
    ? '固定面值 5 的枚数后，每选定一种面值 2 的枚数，余下的就只能用 1 补齐。'
    : 'Fix the number of 5s. Each possible number of 2s leaves exactly one way to fill the gap with 1s. ';
  if (n === 1996) {
    proof.textContent = explanation + (zh
      ? '用 0 枚或 1 枚 5，分别有 999、996 种。依次将 0 和 1、2 和 3，直到 398 和 399 配对。每对比前一对少 10 种，最后一对有 4 + 1 种。因此总数为 200 × (1995 + 5) ÷ 2 = 200,000。'
      : 'Zero or one 5 gives 999 or 996 ways. Pair the counts for 0 and 1, then 2 and 3, up to 398 and 399. Each pair loses ten ways. The last gives 4 + 1. So the sum is 200 × (1995 + 5) ÷ 2 = 200,000.');
  } else if (terms === 1) {
    proof.textContent = zh ? '用不了 5。面值 2 的枚数可以从 0 到 ' + Math.floor(n/2) + '，其余用 1 补齐。'
      : 'No 5 fits. Use between 0 and ' + Math.floor(n/2) + ' twos and fill the rest with ones.';
  } else {
    const sum = terms <= 6 ? Array.from({length:terms}, (_,k)=>ways(k)).join(' + ')
      : [ways(0), ways(1), ways(2), '…', ways(terms-2), ways(terms-1)].join(' + ');
    proof.textContent = explanation + (zh ? '依次用 0 到 ' + (terms-1) + ' 枚 5，得到 '
      : 'Using 0 through ' + (terms-1) + ' fives gives ') + sum + ' = ' + count + (zh ? '。' : '.');
  }
}

function refreshLibrary() {
  const zh = LANG === 'zh';
  const search = $('#lookup');
  search.placeholder = zh ? '搜索讲义和视频 · 例如矩阵、BMO、9231' : 'Search notes and lectures by topic or code';
  search.setAttribute('aria-label',search.placeholder);
  const terms = search.value.toLowerCase().trim().split(/\s+/);
  const more = $('#moreNotes');
  const total = new Set(HANDOUTS.map(resourceKey)).size;
  const expanded = more.getAttribute('aria-expanded') === 'true';
  more.hidden = !!search.value.trim() || hFilter !== 'all' || total <= INITIAL_HANDOUTS;
  more.textContent = expanded ? (zh ? '收起讲义' : 'Show fewer notes') :
    (zh ? '查看全部 ' + total + ' 条讲义' : 'View all ' + total + ' handout listings');
  for (const [data,grid,filter,key] of [[HANDOUTS,'hgrid',hFilter,'hfilters'],[VIDEOS,'vgrid',activeFilter,'filters']]) {
    let count = 0;
    const seen = new Set();
    const cards = document.getElementById(grid).children;
    data.forEach((item,i) => {
      const text = [item.id,item.en,item.zh,item.label,item.den,item.dzh,TRACKS[item.track].en,TRACKS[item.track].zh].join(' ').toLowerCase();
      let match = (filter === 'all' || filter === item.track) && terms.every(t=>text.includes(t));
      if (grid === 'hgrid' && match) {
        const key = resourceKey(item);
        match = !seen.has(key);
        seen.add(key);
      }
      const folded = grid === 'hgrid' && !more.hidden && !expanded && count >= INITIAL_HANDOUTS;
      cards[i].classList.toggle('hide', !match || folded);
      if (match) count++;
    });
    document.querySelectorAll('#'+key+' button').forEach((button,i)=>{
      const on = FILTERS[i].k === filter;
      button.classList.toggle('on',on);
      button.setAttribute('aria-pressed',on);
    });
    const status = document.getElementById(grid+'Status');
    status.textContent = count ? (zh ? count+' 项' : count+' results') :
      (zh ? '没有匹配项，请调整搜索或分类。' : 'No matches. Try another course or search.');
  }
}

function refreshExplore() {
  const zh = LANG === 'zh';
  document.querySelectorAll('[data-en]').forEach(el => el.textContent = zh ? el.dataset.zh : el.dataset.en);
  $('#menu').setAttribute('aria-label',zh ? '导航菜单' : 'Navigation menu');
  showCount();
  refreshLibrary();
  if (window.renderMathInElement) {
    for (const id of ['qgrid','explore']) renderMathInElement(document.getElementById(id),{throwOnError:false,trust:false});
  }
}

function toggleMenu(open) {
  $('#menu').setAttribute('aria-expanded',open);
  $('#navigation').classList.toggle('expanded',open);
}
function initExplore() {
  $('#menu').onclick = () => toggleMenu(!$('#navigation').classList.contains('expanded'));
  document.addEventListener('click',e=>{if (!e.target.closest('#menu')) toggleMenu(false);});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && $('#navigation').classList.contains('expanded')){
      toggleMenu(false);
      $('#menu').focus();
    }
  });
  $('#moreNotes').onclick = function(){
    const collapse = this.getAttribute('aria-expanded') === 'true';
    this.setAttribute('aria-expanded', !collapse);
    refreshLibrary();
    if (collapse) goTo('#handouts');
    else $$('#hgrid .handout:not(.hide)')[INITIAL_HANDOUTS]?.focus();
  };
  $('#lookup').oninput = refreshLibrary;
  $('#resetSearch').onclick = () => {
    $('#lookup').value = '';
    activeFilter = hFilter = 'all';
    refreshLibrary();
  };
  $('#amount').oninput = showCount;
  $('#try1996').onclick = () => { $('#amount').value = 1996; showCount(); };
  $('#openSlides').onclick = () => openHandout(HANDOUTS.findIndex(h=>h.id==='ADM-STEP-GF'));
  $('#openNotes').onclick = () => openHandout(HANDOUTS.findIndex(h=>h.id==='9231-GEN-FN'));
  for (const a of document.querySelectorAll('[data-lecture]')){
    const video = VIDEOS.find(v=>v.id===a.dataset.lecture);
    a.href = video[a.dataset.platform];
  }
}
