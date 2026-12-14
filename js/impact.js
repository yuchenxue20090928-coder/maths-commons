function resourceKey(h){
  return JSON.stringify(h.pages?.length ? h.pages : h.pdf || h.id);
}

function renderMetrics(){
  const zh = LANG === 'zh';
  const notes = new Set(HANDOUTS.filter(handSource).map(resourceKey));
  const recordings = new Set(VIDEOS.map(v=>v.url || v.yt).filter(Boolean));
  const rows = VIDEOS.filter(v=>Object.hasOwn(VIEW_SNAPSHOT.counts,v.id));
  const sum = platform => rows.reduce((n,v)=>n+VIEW_SNAPSHOT.counts[v.id][platform],0);
  const yt = sum('youtube'), bili = sum('bilibili');
  const values = [
    [notes.size,zh?'讲义与课件':'Handouts'],
    [recordings.size,zh?'讲座录像':'Lectures'],
    [yt+bili,zh?'播放量':'Views']
  ];
  $$('.stat').forEach((stat,i)=>{
    const [n,title] = values[i];
    stat.querySelector('.k').textContent = title;
    stat.querySelector('.v').dataset.total = n;
    stat.setAttribute('aria-label',title+' · '+n);
    if (i === 2) stat.title = (zh?'核对日期 ':'Checked on ')+VIEW_SNAPSHOT.date;
  });
}

function animateMetrics(){
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries){
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const start = performance.now();
      const numbers = $$('.stat .v');
      $$('.stat').forEach(stat=>stat.classList.add('in'));
      function tick(now){
        const t = motion.matches ? 1 : Math.min(1,Math.max(0,(now-start)/1550));
        for (const node of numbers) node.textContent = Math.round(node.dataset.total*(1-(1-t)**3));
        if (t<1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  },{threshold:0.18});
  observer.observe($('#stats'));
}
