function displayLanguage(lang){
  const code = lang === 'zh' ? 'zh' : 'en';
  document.documentElement.lang = code === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('main [lang]').forEach(el=>el.hidden = !el.lang.startsWith(code));
  document.querySelectorAll('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.lang===code));
  document.querySelectorAll('a[href^="index.html"]').forEach(link=>{
    const url = new URL(link.href);
    url.searchParams.set('lang',code);
    link.href = url.href;
  });
  document.title = document.querySelector('main [lang]:not([hidden]) h1').textContent+' · Maths Commons';
  try {
    localStorage.setItem('cmc-lang',code);
    const url = new URL(location.href);
    url.searchParams.set('lang',code);
    history.replaceState(null,'',url);
  } catch {}
}
let preferred;
try { preferred = localStorage.getItem('cmc-lang'); } catch {}
displayLanguage(new URL(location.href).searchParams.get('lang') || preferred);
document.querySelectorAll('[data-lang]').forEach(el=>el.onclick = ()=>displayLanguage(el.dataset.lang));
document.querySelector('#save')?.addEventListener('click',()=>{
  const content = document.querySelector('main [lang]:not([hidden]) article');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content.innerText],{type:'text/plain;charset=utf-8'}));
  link.download = 'Maths-Commons-coins-'+document.documentElement.lang+'.txt';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),10000);
});
