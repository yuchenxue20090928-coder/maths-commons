function renderMetrics(){
  const zh = LANG === 'zh';
  const notes = new Set(HANDOUTS.filter(handSource).map(h=>JSON.stringify(h.pages?.length ? h.pages : h.pdf)));
  const recordings = new Set(VIDEOS.map(v=>v.url || v.yt).filter(Boolean));
  const rows = VIDEOS.filter(v=>Object.hasOwn(VIEW_SNAPSHOT.counts,v.id));
  const sum = platform => rows.reduce((n,v)=>n+VIEW_SNAPSHOT.counts[v.id][platform],0);
  const yt = sum('youtube'), bili = sum('bilibili');
  const values = [
    [notes.size,zh?'讲义与课件':'Handouts & slides',zh?'相同的页面列表或 PDF 路径跨课程只计一次。':'Identical page sets or PDF paths count once across courses.'],
    [recordings.size,zh?'讲座录像':'Recorded lectures',zh?'每段录像按主链接计一次，跨平台不重复。':'One primary link per recording. Mirrors are excluded.'],
    [yt+bili,zh?'双平台播放量':'Combined views',zh?'本站有播放记录的讲座共 '+rows.length+' 场，播放次数包含重复观看。':'Public plays across '+rows.length+' listed lectures, including repeat views.']
  ];
  const metrics = $('#metrics');
  metrics.replaceChildren();
  values.forEach(([n,title,rule],i)=>{
    const stat = $$('.stat')[i];
    stat.querySelector('.k').textContent = title;
    stat.querySelector('.v').dataset.total = n;
    stat.setAttribute('aria-label',title+' · '+n);
    const group = document.createElement('div');
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    const note = document.createElement('small');
    dt.textContent = title;
    note.textContent = rule;
    dd.append(String(n),note);
    group.append(dt,dd);
    metrics.append(group);
  });
  $('#statSplit').textContent = (zh?'B 站 ':'Bilibili ')+bili+' · YouTube '+yt;
  $('#viewDate').textContent = (zh?'播放量核对日期 ':'Views checked on ')+VIEW_SNAPSHOT.date;
  $('#statDate').textContent = VIEW_SNAPSHOT.date;
  const tbody = $('#viewRows');
  tbody.replaceChildren();
  for (const video of rows){
    const tr = tbody.insertRow();
    tr.insertCell().textContent = pick(video);
    for (const [platform,url] of [['youtube',video.yt],['bilibili',video.url]]){
      const a = document.createElement('a');
      a.href = url;
      a.textContent = VIEW_SNAPSHOT.counts[video.id][platform];
      tr.insertCell().append(a);
    }
  }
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
