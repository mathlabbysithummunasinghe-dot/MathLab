/* MathLab 2027 Revision: 12 month slots. Each lesson is its own Firestore document. */
(function(){
var M=['January','February','March','April','May','June','July','August','September','October','November','December'];
var pics={}, med='si', month=0, open={}, list=[], scores={};
var $=function(s,r){return (r||document).querySelector(s);};
var esc=function(s){return escapeHtml(String(s==null?'':s));};
var admin=function(){return !!currentUser&&isAdminUser(currentUser);};
var col=function(){return db.collection('moramaths');};
function ready(){return Promise.resolve(authReadyPromise).then(function(){if(!window.db)throw new Error('Cloud is not connected');});}
function fail(e){console.warn(e);showToast(e&&e.code==='permission-denied'?'Firestore Rules block 2027 lessons. Update the rules.':'Error: '+e.message,'error');}

var css=document.createElement('style');
css.textContent='.cs-banner.r27-has{position:relative}.cs-banner.r27-has>*:not(.r27-gimg){visibility:hidden}.r27-gimg{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#fff}.r27-pic{display:flex;align-items:center;gap:.6rem;width:100%;flex-wrap:wrap}.r27-pic img{width:64px;height:48px;object-fit:contain}.r27-pic span{min-width:9rem;font-weight:700}#toast-container{z-index:90!important}.r27-slot{overflow:hidden;min-height:5.5rem;display:flex;flex-direction:column;justify-content:flex-end;padding:0 0 .7rem;border-radius:1rem;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;transition:transform .15s}.r27-slot:hover{transform:translateY(-3px)}.r27-slot img{display:block;width:100%;aspect-ratio:4/3;object-fit:contain;background:#fff;margin-bottom:.6rem}.r27-slot.off{background:#64748b}.r27-slot.off img{filter:grayscale(1)}.r27-slot small{display:block;font-weight:500;opacity:.85}'
+'#r27,#r27v{position:fixed;inset:0;background:#f4f5fa;color:#0f172a;display:flex;flex-direction:column}#r27{z-index:60}#r27v{z-index:70}'
+'.r27-bar{display:flex;gap:.5rem;align-items:center;padding:.6rem;background:#1e1b4b;color:#fff}.r27-bar b{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'
+'.r27-bar button,.r27-bar a,.r27-b{padding:.5rem .8rem;border-radius:.6rem;background:#4f46e5;color:#fff;font-weight:700;font-size:.8rem;cursor:pointer}'
+'.r27-body{flex:1;overflow:auto;padding:1rem;width:100%;max-width:48rem;margin:0 auto}.r27-card{background:#fff;border:1px solid #e2e5ef;border-radius:1rem;padding:1rem;margin-bottom:.8rem}'
+'.r27-card div{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.6rem}.r27-body input,.r27-body textarea{display:block;width:100%;margin:.4rem 0;padding:.6rem;border:1px solid #cbd0e0;border-radius:.6rem;background:#fff;color:#0f172a}'
+'#r27v iframe{flex:1;width:100%;border:0;background:#fff}';
document.head.appendChild(css);

function slots(grid,md){
  md=md||activeMedium;
  grid.innerHTML=M.map(function(n,i){var on=admin()||open[md+'-'+(i+1)];
    return '<button type="button" class="r27-slot'+(on?'':' off')+'" data-r27="'+(i+1)+'">'+(pics['m'+(i+1)]?'<img src="'+esc(pics['m'+(i+1)])+'" alt="" loading="lazy">':'')+''+n+' 2027<small>'+(open[md+'-'+(i+1)]?'Open':'🔒 Locked')+'</small></button>';}).join('');
}
var oldGrid=window.renderWeeksGrid;
window.renderWeeksGrid=function(){ if(activeYear==='2027') slots($('#weeks-grid')); else oldGrid(); };

/* admin section inside Content Studio */
var sec=document.createElement('div'); sec.className='admin-section hidden'; sec.dataset.section='rev27';
sec.innerHTML='<p><button type="button" class="r27-b" data-med="si">Sinhala</button> <button type="button" class="r27-b" data-med="en">English</button></p><div class="grid grid-cols-2 md:grid-cols-4 gap-3" style="margin-top:.8rem"></div>';
$('#admin-panel .admin-section[data-section="dashboard"]').parentNode.appendChild(sec);
function adminGrid(){slots(sec.lastChild,med);
  sec.querySelectorAll('[data-med]').forEach(function(b){b.style.opacity=b.dataset.med===med?1:.45;});}
sec.onclick=function(e){var b=e.target.closest('button'); if(!b)return; if(b.dataset.med){med=b.dataset.med;adminGrid();}};
/* the old 2027 week list is replaced, so admin week tools stay on 2026 */
var oldShow=window.showAdminSection;
window.showAdminSection=function(k){
  if(activeYear==='2027'&&['lessons','weeks','quizbuilder'].indexOf(k)>-1){activeYear='2026';localStorage.setItem('mathlab_rev_year','2026');weeksData=pickWeeks();setActiveMedium(activeMedium);}
  oldShow(k); if(k==='rev27'){adminGrid();loadConfig();}
};
document.querySelectorAll('#admin-panel select.yr').forEach(function(s){s.remove();});

function redraw(){ if(activeYear==='2027')slots($('#weeks-grid')); if(!sec.classList.contains('hidden'))adminGrid(); }
function loadConfig(){ready().then(function(){return col().doc('rev27_config').get();}).then(function(d){var c=d.data()||{};open=c.open||{};pics=c.img||{};redraw();gradePics();picList();}).catch(fail);}
loadConfig();

/* admin uploads for the month slots and the Grade 8, 10, 11 cards */
var box=document.createElement('div'); box.className='r27-card'; box.style.marginTop='1rem';
box.innerHTML='<strong>Card photos upload</strong><div></div>'; sec.appendChild(box);
var names={}; M.forEach(function(n,i){names['m'+(i+1)]=n+' 2027';});
['8','10','11'].forEach(function(g){names['g'+g+'-si']='Grade '+g+' (Sinhala)';names['g'+g+'-en']='Grade '+g+' (English)';});
function picList(){
  box.lastChild.innerHTML=Object.keys(names).map(function(k){return '<label class="r27-pic">'+(pics[k]?'<img src="'+esc(pics[k])+'" alt="">':'')+'<span>'+names[k]+'</span><input type="file" accept="image/png,image/jpeg,image/webp" data-k="'+k+'">'+(pics[k]?'<button type="button" class="r27-b" data-x="'+k+'">Remove</button>':'')+'</label>';}).join('');
}
function setPic(k,url){var o={};o[k]=url; return ready().then(function(){return col().doc('rev27_config').set({img:o},{merge:true});}).then(function(){pics[k]=url;redraw();gradePics();picList();showToast('Saved','success');}).catch(fail);}
box.onchange=function(e){var k=e.target.dataset.k, f=e.target.files&&e.target.files[0]; if(!k||!f)return; showToast('Uploading...','info');
  uploadFileToR2(f,'slot-images').then(function(r){return setPic(k,r.url||r);}).catch(fail);};
box.addEventListener('click',function(e){var k=e.target.dataset.x; if(k){e.preventDefault();setPic(k,'');}});
function gradePics(){
  document.querySelectorAll('#cs-grid .cs-card').forEach(function(c){
    var btn=c.querySelector('[data-open]'), ban=c.querySelector('.cs-banner'); if(!btn||!ban)return;
    var url=pics['g'+btn.dataset.open], im=ban.querySelector('.r27-gimg');
    if(!url){if(im)im.remove(); ban.classList.remove('r27-has'); return;}
    if(!im){im=document.createElement('img');im.className='r27-gimg';im.alt='';ban.appendChild(im);}
    im.src=url; ban.classList.add('r27-has');
  });
}
var cs=$('#cs-grid'); if(cs)new MutationObserver(gradePics).observe(cs,{childList:true});

document.addEventListener('click',function(e){
  var b=e.target.closest('[data-r27]'); if(!b)return;
  if(!sec.contains(b)) med=activeMedium;
  month=+b.dataset.r27;
  if(!admin()&&!open[med+'-'+month]){showToast('මේ මාසය තවම open කරලා නෑ.','info');return;}
  openMonth();
});

function openMonth(){
  var el=$('#r27'); if(!el){el=document.createElement('div');el.id='r27';document.body.appendChild(el);}
  el.innerHTML='<div class="r27-bar"><button data-a="close">← Back</button><b>'+M[month-1]+' 2027 ('+(med==='si'?'Sinhala':'English')+')</b>'
    +(admin()?'<button data-a="lock">'+(open[med+'-'+month]?'Lock':'Unlock')+'</button><button data-a="new">+ Lesson</button>':'')+'</div><div class="r27-body">Loading...</div>';
  el.onclick=onPanel; load();
}
function load(){
  var m=month, d=med;
  ready().then(function(){return col().where('kind','==','rev27').where('month','==',m).where('medium','==',d).get();}).then(function(s){
    if(m!==month||d!==med||!$('#r27'))return;
    list=s.docs.map(function(x){return x.data();}).sort(function(a,b){return a.created-b.created;}); cards();
  }).catch(fail);
}
function cards(){
  var mine=(currentUser&&currentUser.quizScores)||{};
  $('#r27 .r27-body').innerHTML=list.length?list.map(function(l,i){
    var b=function(a,t,n){return '<button class="r27-b" data-a="'+a+'" data-i="'+i+'" data-n="'+(n||0)+'">'+t+'</button>';}, s=mine[l.id];
    return '<article class="r27-card"><strong>'+esc(l.title)+'</strong><div>'
      +(l.video?b('video','▶ Recording'):'')+(l.html?b('html','Interactive lesson'):'')
      +(l.pdfs||[]).map(function(p,n){return b('pdf','📄 '+esc(p.t),n);}).join('')
      +(l.quiz?b('quiz','Quiz'+(s?' ('+s.correct+'/'+s.total+')':'')):'')
      +(admin()?b('edit','Edit')+b('marks','Marks')+b('del','Delete'):'')+'</div></article>';
  }).join(''):'තවම lessons නෑ.';
}
function onPanel(e){
  var b=e.target.closest('button'); if(!b)return; var a=b.dataset.a, l=list[+b.dataset.i];
  if(a==='close'){$('#r27').remove();}
  else if(a==='new'){form();}
  else if(a==='back'){cards();}
  else if(a==='lock'){var k=med+'-'+month, v=!open[k], o={}; o[k]=v;
    ready().then(function(){return col().doc('rev27_config').set({open:o},{merge:true});}).then(function(){open[k]=v;b.textContent=v?'Lock':'Unlock';redraw();}).catch(fail);}
  else if(a==='edit'){form(l);}
  else if(a==='del'){if(confirm('Delete "'+l.title+'"?'))col().doc(l.id).delete().then(load).catch(fail);}
  else if(a==='marks'){var rows=users.filter(function(u){return (u.quizScores||{})[l.id];}).map(function(u){var s=u.quizScores[l.id];return '<p>'+esc(u.fullname||u.username)+': '+s.correct+'/'+s.total+'</p>';});
    $('#r27 .r27-body').innerHTML='<button class="r27-b" data-a="back">← Lessons</button>'+(rows.join('')||'<p>ලකුණු තවම නෑ.</p>');}
  else if(a==='video'){var y=extractYouTubeId(l.video); view(l.title,{src:y?'https://www.youtube-nocookie.com/embed/'+y+'?rel=0&playsinline=1':'',link:y?'':l.video});}
  else if(a==='pdf'){var p=l.pdfs[+b.dataset.n], g=p.u.match(/drive\.google\.com\/file\/d\/([\w-]+)/); view(p.t,{src:g?'https://drive.google.com/file/d/'+g[1]+'/preview':p.u,link:p.u});}
  else if(a==='html'){view(l.title,{html:l.html});}
  else if(a==='quiz'){view(l.title+' · Quiz',{html:l.quiz,quiz:l.id});}
}
function form(l){
  l=l||{}; var body=$('#r27 .r27-body');
  body.innerHTML='<div class="r27-card"><input id="f-t" placeholder="Lesson title"><input id="f-v" placeholder="YouTube link">'
   +'<textarea id="f-p" rows="3" placeholder="PDF / tute: එක line එකකට එකක්  නම | https://link"></textarea><label>PDF upload<input type="file" id="f-pf" accept="application/pdf"></label>'
   +'<label>Interactive lesson (HTML file හෝ code)<input type="file" id="f-hf" accept=".html,.htm"></label><textarea id="f-h" rows="4"></textarea>'
   +'<label>Interactive quiz (HTML file හෝ code)<input type="file" id="f-qf" accept=".html,.htm"></label><textarea id="f-q" rows="4"></textarea>'
   +'<button type="button" class="r27-b" id="f-save">Save</button> <button class="r27-b" data-a="back">Cancel</button></div>';
  $('#f-t').value=l.title||''; $('#f-v').value=l.video||''; $('#f-h').value=l.html||''; $('#f-q').value=l.quiz||'';
  $('#f-p').value=(l.pdfs||[]).map(function(p){return p.t+' | '+p.u;}).join('\n');
  [['#f-hf','#f-h'],['#f-qf','#f-q']].forEach(function(x){$(x[0]).onchange=function(){var f=this.files[0]; if(f)f.text().then(function(t){$(x[1]).value=t;});};});
  $('#f-pf').onchange=function(){var f=this.files[0]; if(!f)return; var btn=$('#f-save'); btn.disabled=true; showToast('Uploading...','info');
    uploadFileToR2(f,'lesson-pdfs').then(function(r){var box=$('#f-p'); box.value+=(box.value?'\n':'')+f.name.replace(/\.pdf$/i,'')+' | '+(r.url||r); showToast('Uploaded','success');}).catch(fail).finally(function(){btn.disabled=false;});};
  $('#f-save').onclick=function(){
    var btn=this, pdfs=$('#f-p').value.split('\n').map(function(x){var at=x.lastIndexOf('|'); return {t:x.slice(0,at<0?0:at).trim()||'Tute',u:x.slice(at+1).trim()};}).filter(function(p){return p.u;});
    var x={id:l.id||'rev27_'+uid(),kind:'rev27',month:month,medium:med,created:l.created||Date.now(),title:$('#f-t').value.trim(),video:$('#f-v').value.trim(),pdfs:pdfs,html:$('#f-h').value.trim(),quiz:$('#f-q').value.trim()};
    if(!x.title){showToast('Title එකක් දාන්න','error');return;}
    if([x.video].concat(pdfs.map(function(p){return p.u;})).some(function(u){return u&&!/^https:\/\//.test(u);})){showToast('Links https:// වලින් පටන් ගන්න ඕනේ','error');return;}
    if(new Blob([JSON.stringify(x)]).size>950000){showToast('HTML එක ලොකු වැඩියි (1 MB limit). Pictures අඩු කරන්න.','error');return;}
    btn.disabled=true;
    ready().then(function(){return col().doc(x.id).set(x);}).then(function(){showToast('Saved','success');load();}).catch(function(err){btn.disabled=false;fail(err);});
  };
}

/* Runs inside the sandboxed quiz: reads the visible score and reports it to the site. */
var bridge='<scr'+'ipt>(function(){try{window.localStorage.length}catch(e){var m={};Object.defineProperty(window,"localStorage",{value:{getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]}}})}'
+'var used=false,last="";addEventListener("click",function(){used=true},true);addEventListener("change",function(){used=true},true);'
+'function scan(){if(!used||!document.body)return;var t=document.body.innerText,r=/(?:score|result|marks|you got|ලකුණු|ප්‍රතිඵලය)\\s*[:\\-]?\\s*(\\d{1,3})\\s*(?:\\/|out of)\\s*(\\d{1,3})/i.exec(t);'
+'if(r&&r[0]!==last){last=r[0];parent.postMessage({type:"r27-score",correct:+r[1],total:+r[2]},"*")}}'
+'new MutationObserver(function(){setTimeout(scan,100)}).observe(document.documentElement,{subtree:true,childList:true,characterData:true});})()</scr'+'ipt>';

var current=null;
function view(title,o){
  closeView();
  var v=document.createElement('div'); v.id='r27v';
  v.innerHTML='<div class="r27-bar"><button data-x>✕</button><b>'+esc(title)+'</b><span></span>'+(o.link?'<a target="_blank" rel="noopener" href="'+esc(o.link)+'">Open</a>':'')+'<button data-f>⛶ Full screen</button></div>';
  var f=document.createElement('iframe'); f.allow='fullscreen; autoplay; encrypted-media'; f.allowFullscreen=true;
  if(o.html){f.setAttribute('sandbox','allow-scripts allow-forms allow-modals'); f.srcdoc=o.quiz?bridge+o.html:o.html;}
  else if(o.src){f.src=o.src;}
  v.appendChild(f); document.body.appendChild(v); current={frame:f,quiz:o.quiz,score:null};
  v.onclick=function(e){
    if(e.target.closest('[data-x]'))closeView();
    else if(e.target.closest('[data-f]')){ if(document.fullscreenElement)document.exitFullscreen(); else if(v.requestFullscreen)v.requestFullscreen().catch(function(){}); }
  };
}
function closeView(){
  var v=$('#r27v'); if(!v)return;
  if(current&&current.score) save(current.quiz,current.score);
  current=null; if(document.fullscreenElement)document.exitFullscreen(); v.remove(); if($('#r27')&&!$('#f-t'))cards();
}
addEventListener('message',function(e){
  if(!current||!current.quiz||e.source!==current.frame.contentWindow||!e.data)return;
  var t=e.data.type; if(t!=='r27-score'&&t!=='mathlab-quiz-result')return;
  var c=Math.round(+e.data.correct), n=Math.round(+e.data.total); if(!(n>0&&c>=0&&c<=n))return;
  current.score={correct:c,total:n,date:Date.now()};
  $('#r27v span').textContent='ලකුණු '+c+'/'+n;
  if(t==='mathlab-quiz-result') save(current.quiz,current.score);
});
function save(id,s){
  if(!currentUser||admin())return;
  currentUser.quizScores=currentUser.quizScores||{}; currentUser.quizScores[id]=s;
  localStorage.setItem('moramaths_current_user',JSON.stringify(currentUser));
  var u=users.find(function(x){return x.username===currentUser.username;});
  if(u){u.quizScores=currentUser.quizScores; localStorage.setItem('moramaths_users',JSON.stringify(users)); cloudPush();}
}
if(activeYear==='2027')window.renderWeeksGrid();
})();
