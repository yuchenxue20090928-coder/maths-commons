function renderArticles() {
  const labels = {
    definition:['Definition','定义'], theorem:['Theorem','定理'], proof:['Proof','证明'],
    generalisation:['Generalisation','推广'], references:['References','参考资料']
  };
  const label = key => labels[key][LANG === 'zh' ? 1 : 0];
  function add(parent,tag,text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }
  const list = $('#articles');
  list.replaceChildren();
  for (const item of ARTICLES.filter(a => a.status === 'published')) {
    const article = add(list,'article');
    article.id = item.id;
    const body = add(article,'details');
    add(body,'summary',pick(item.title));
    for (const block of item.blocks) {
      if (block.type === 'diagram') {
        const figure = add(body,'figure');
        const img = add(figure,'img');
        img.src = block.src;
        img.alt = pick(block.alt);
        add(figure,'figcaption',pick(block));
      } else {
        if (labels[block.type]) add(body,'h4',label(block.type));
        add(body,'p',pick(block));
      }
    }
    if (item.references?.length) {
      add(body,'h4',label('references'));
      const refs = add(body,'ol');
      for (const ref of item.references) {
        const li = add(refs,'li');
        if (/^https:\/\//.test(ref.href)) add(li,'a',pick(ref)).href = ref.href;
        else li.textContent = pick(ref);
      }
    }
  }
  $('#planned').hidden = !!list.children.length;
  if (window.renderMathInElement) renderMathInElement(list,{trust:false,throwOnError:false});
}

function updateMotionLabel(){
  $('#motionToggle').textContent = LANG === 'zh'
    ? (userPaused ? '播放背景' : '暂停背景') : (userPaused ? 'Play video' : 'Pause video');
}

function refreshLearning(){
  renderMetrics();
  renderArticles();
  updateMotionLabel();
  for (const link of $$('[data-about],#worksheet')){
    const url = new URL(link.href);
    url.searchParams.set('lang',LANG);
    link.href = url.href;
  }
  for (const id of ['en','zh']) $('#btn-'+id).setAttribute('aria-pressed',LANG===id);
  const names = {
    vwPrev:['Previous page','上一页'],vwNext:['Next page','下一页'],vwIn:['Zoom in','放大'],
    vwOut:['Zoom out','缩小'],vwClose:['Close','关闭'],foClose:['Close','关闭'],
    foModal:['Question board','提问板'],viewer:['Handout reader','讲义阅读器']
  };
  for (const [id,words] of Object.entries(names)) $('#'+id).setAttribute('aria-label',words[LANG==='zh'?1:0]);
}

function initLearning(){
  $('#motionToggle').onclick = () => {
    userPaused = !userPaused;
    updateMotionLabel();
    syncVideo();
  };
  $('#qgrid').addEventListener('click', event=>{
    const button = event.target.closest('[data-hint]');
    if (!button) return;
    const group = button.parentElement;
    const hints = group.querySelectorAll('li');
    const next = Number(button.dataset.hint);
    hints[next].hidden = false;
    button.dataset.hint = next + 1;
    if (next + 1 === hints.length) {
      button.hidden = true;
      group.nextElementSibling.querySelector('summary').focus({preventScroll:true});
    } else button.textContent = LANG === 'zh' ? '下一条提示' : 'Next hint';
  });
  document.addEventListener('keydown',event=>{
    if (event.key !== 'Tab') return;
    const dialog = document.querySelector('[role="dialog"].on');
    if (!dialog) return;
    const targets = [...dialog.querySelectorAll('a[href],button,input,select,textarea,iframe')]
      .filter(el=> !el.disabled && el.getClientRects().length);
    const first = targets[0], last = targets[targets.length-1];
    const edge = event.shiftKey ? first : last;
    if (document.activeElement===edge || !dialog.contains(document.activeElement)){
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  });
}
