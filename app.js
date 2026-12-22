const $=s=>document.querySelector(s),P=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${P(d.getMonth()+1)}-${P(d.getDate())}`,D=s=>new Date(s+'T12:00');
const add=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)};
const addM=(s,n)=>{const d=D(s),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return iso(d)};
const diff=(a,b)=>Math.round((D(a)-D(b))/864e5),mon=s=>add(s,-((D(s).getDay()+6)%7));
const ko=s=>`${D(s).getMonth()+1}월 ${D(s).getDate()}일`,today=()=>iso(new Date()),W='월화수목금토일';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
const min=n=>{const a=Math.abs(n),h=Math.floor(a/60),m=a%60;return [h&&`${h}시간`,(m||!h)&&`${m}분`].filter(Boolean).join(' ')};
const gap=n=>n?`${n>0?'+':'−'}${min(n)}`:'차이 없음';
let data=[];try{data=JSON.parse(localStorage.plan||'[]')}catch(e){}
let view='cal',sel=today(),month=sel.slice(0,7)+'-01',range=7,f=null,undoData=null,timer;
const save=()=>{try{localStorage.plan=JSON.stringify(data)}catch(e){toast('저장하지 못했습니다')}};
const has=(e,d)=>d>=e.start&&(!e.rep?d===e.start:diff(d,e.start)%e.rep===0&&(!e.until||d<=e.until)&&!e.skip.includes(d));
const list=d=>data.filter(e=>has(e,d)).sort((a,b)=>a.time.localeCompare(b.time));
const btn=(a,v,label,on,extra='')=>`<button data-a="${a}" data-v="${v}" class="${on?'on':''}" ${extra}>${label}</button>`;
function grid(m,act,cls,dis){
  let h=[...W].map(w=>`<span class="m">${w}</span>`).join(''),d=mon(m);
  const last=add(addM(m,1),-1);
  for(;d<=last||D(d).getDay()!==1;d=add(d,1))h+=btn(act,d,`${D(d).getDate()}${act==='day'?`<br>${list(d).length?'•':'&nbsp;'}`:''}`,false,`${dis&&d<dis?'disabled':''} style="" `).replace('class=""',`class="${d.slice(0,7)!==m.slice(0,7)?'out ':''}${cls(d)}"`);
  return h;
}
const head=(m,a)=>`<div class="g" style="align-items:center">${btn(a,-1,'‹',0,'aria-label="이전 달" style="flex:0 0 44px"')}<h1>${D(m).getFullYear()}년 ${D(m).getMonth()+1}월</h1>${btn(a,1,'›',0,'aria-label="다음 달" style="flex:0 0 44px"')}</div>`;
function row(e,d){
  const done=e.done[d];
  const meta=[e.dur&&`예상 ${min(e.dur)}`,e.spent?.[d]!=null&&`실제 ${min(e.spent[d])}`,e.from&&`${ko(e.from)}에서 · ${e.moves}번 미룸`,{1:'매일',7:'매주',14:'격주'}[e.rep],e.memo].filter(Boolean).join(' · ');
  const k=`${e.id}|${d}`;
  return `<div class="r ${done?'done':''}">${btn('check',k,done?'✓':'',done,`aria-label="완료" style="border-radius:22px;width:44px;flex:none;border-width:2px"`)}<span class="m" style="width:40px">${e.time}</span>${`<button class="n" data-a="edit" data-v="${k}">${esc(e.title)}<div class="m">${esc(meta)}</div></button>`}${done?'':btn('snooze',k,'미루기')}</div>`;
}
function stats(){
  const t=today(),from=range===7?mon(t):t.slice(0,7)+'-01',len=range===7?7:new Date(D(t).getFullYear(),D(t).getMonth()+1,0).getDate();
  let all=0,ok=0,bars='',plan=0,real=0,days=[],items='';
  for(let i=0;i<len;i++){
    const d=add(from,i),l=d<=t?list(d):[],n=l.filter(e=>e.done[d]).length;all+=l.length;ok+=n;
    let p=0,r=0;
    for(const e of l){
      const x=e.spent?.[d];if(!e.done[d]||x==null)continue;
      if(e.dur){p+=e.dur;r+=x}
      items+=`<div class="r" style="padding:10px 0"><div style="flex:1;overflow-wrap:anywhere">${esc(e.title)}<div class="m">${ko(d)} · ${e.dur?`예상 ${min(e.dur)} → `:''}실제 ${min(x)}</div></div>${e.dur?`<b>${gap(x-e.dur)}</b>`:''}</div>`;
    }
    plan+=p;real+=r;days.push([p,r]);
    bars+=`<div style="text-align:center;min-width:0"><div style="height:130px;display:flex;align-items:flex-end"><div style="width:100%;height:${l.length?n/l.length*100:0}%;background:var(--ac);border-radius:3px"></div></div><div class="m">${range===7?W[i]:i%7?'&nbsp;':i+1}</div></div>`;
  }
  const max=Math.max(1,...days.flat());
  const bar=(v,c)=>`<div style="flex:1;height:${v/max*100}%;background:${c}"></div>`;
  const chart=days.map(([p,r],i)=>`<div style="min-width:0;text-align:center"><div style="height:110px;display:flex;align-items:flex-end">${bar(p,'var(--sub)')}${bar(r,'var(--ac)')}</div><div class="m">${range===7?W[i]:i%7?'&nbsp;':i+1}</div></div>`).join('');
  const time=`<h2 style="margin:32px 0 8px">시간</h2><div class="g"><div><div class="m">예상</div><b>${min(plan)}</b></div><div><div class="m">실제</div><b>${min(real)}</b></div><div><div class="m">차이</div><b>${gap(real-plan)}</b></div></div><div class="g" style="margin-top:16px;gap:2px">${chart}</div><div class="m"><span style="color:var(--sub)">■</span> 예상 <span style="color:var(--ac)">■</span> 실제</div>${items}`;
  return `<div class="g">${btn('range',7,'한 주',range===7)}${btn('range',30,'한 달',range===30)}</div><p style="font-size:60px;font-weight:700;margin:24px 0 0">${all?Math.round(ok/all*100):0}%</p><div class="m">${all}개 중 ${ok}개 완료</div><div class="g" style="margin-top:20px;gap:2px">${bars}</div>${time}<div class="g" style="margin-top:48px">${btn('backup','','백업 저장')}${btn('restore','','복원')}</div><input id="file" type="file" accept=".json,application/json" hidden>`;
}
function render(){
  let h='';
  if(view==='cal')h=head(month,'month')+`<div class="cal big" style="margin-top:16px">${grid(month,'day',d=>(mon(d)===mon(sel)?'hi ':'')+(d===today()?'now':''))}</div>`;
  else if(view==='week'){
    const s=mon(sel);h=btn('tab','cal',`‹ ${ko(s)} – ${ko(add(s,6))}`,0,'style="border:0;background:none;font-size:21px;font-weight:700;padding:0"');
    for(let i=0;i<7;i++){const d=add(s,i);h+=`<button class="dh" id="d${d}" data-a="open" data-v="${d}" ${d===today()?'style="color:var(--ac)"':''}><span>${D(d).getDate()} ${W[i]}</span><span>›</span></button>`+list(d).map(e=>row(e,d)).join('')}
  }else if(view==='day'){
    h=btn('tab','week',`‹ ${ko(sel)} ${W[(D(sel).getDay()+6)%7]}요일`,0,'style="border:0;background:none;font-size:21px;font-weight:700;padding:0"')+list(sel).map(e=>row(e,sel)).join('');
  }else h=stats();
  $('#add').hidden=view!=='day';
  $('main').innerHTML=h;
  $('nav').innerHTML=btn('tab','cal','캘린더',view!=='stat')+btn('tab','stat','기록',view==='stat');
}
function toast(msg,undo){
  clearTimeout(timer);$('#toast').innerHTML=esc(msg)+(undo?btn('undo','','되돌리기'):'<span style="height:44px"></span>');
  $('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,6000);
}
function change(msg,fn){undoData=JSON.stringify(data);fn();save();close();render();toast(msg,1)}
const close=()=>{f=null;$('#sh').hidden=$('#dim').hidden=true};
const open=h=>{$('#sh').innerHTML=h;$('#sh').hidden=$('#dim').hidden=false};
const find=id=>data.find(e=>e.id===id);
const base=()=>{const e=find(f.id);return e&&e.rep===f.rep&&f.date===f.d?e.start:f.date};
function fix(){
  if(f.end==='forever')f.until='';
  if(f.end==='4w')f.until=add(f.date,28);
  if(f.end==='3m')f.until=addM(f.date,3);
  if(f.end==='count')f.until=add(base(),(f.n-1)*f.rep);
  if(f.end==='date'&&(!f.until||f.until<f.date))f.until=f.date;
}
function form(){
  let r='';
  if(f.rep){
    const b=base(),next=[];
    for(let d=b;next.length<3&&(!f.until||d<=f.until);d=add(d,f.rep))if(d>=f.date)next.push(ko(d));
    r=`<div class="g">${[['forever','계속'],['4w','4주'],['3m','3개월'],['count','횟수'],['date','날짜']].map(([v,l])=>btn('end',v,l,f.end===v)).join('')}</div>`
    +(f.end==='count'?`<div class="g" style="align-items:center;text-align:center">${btn('n',-1,'−')}<b>${f.n}회</b>${btn('n',1,'+')}</div>`:'')
    +(f.end==='date'?head(f.pm,'pm')+`<div class="cal">${grid(f.pm,'pick',d=>d===f.until?'on':'',f.date)}</div>`:'')
    +`<div><b>${f.until?`${ko(f.until)}까지, 총 ${Math.floor(diff(f.until,b)/f.rep)+1}회`:'계속 반복'}</b><div class="m">${next.join(', ')}</div></div>`;
  }
  const e=find(f.id);
  open(`<input id="title" placeholder="제목" aria-label="제목" value="${esc(f.title)}"><div class="g"><input id="date" type="date" aria-label="날짜" value="${f.date}"></div><div class="g"><label class="m" style="min-width:0">시작 시간<input id="time" type="time" value="${f.time}"></label><label class="m" style="min-width:0">예상 시간(분)<input id="dur" type="number" inputmode="numeric" min="0" value="${f.dur||''}"></label></div><textarea id="memo" placeholder="메모" aria-label="메모">${esc(f.memo)}</textarea><div class="g">${[[0,'안 함'],[1,'매일'],[7,'매주'],[14,'격주']].map(([v,l])=>btn('rep',v,l,f.rep===v)).join('')}</div>${r}${e&&e.rep&&(!e.until||e.until>f.d)?btn('stop','','여기까지만 반복'):''}${btn('save','','저장',1)}${e?btn('del','','삭제',0,'style="border:0;color:#d1453b"'):''}`);
}
function edit(id,d){
  const e=find(id);
  f=e?{id,d,title:e.title,memo:e.memo,time:e.time,dur:e.dur,date:d,rep:e.rep,end:e.end,until:e.until,n:e.n||5}:{d,title:'',memo:'',time:'',dur:'',date:d,rep:0,end:'forever',until:'',n:5};
  f.pm=(f.until||d).slice(0,7)+'-01';form();
}
function commit(){
  if(!f.title.trim())return $('#title').focus();
  const e=find(f.id),o={title:f.title.trim(),memo:f.memo,time:f.time,dur:Math.max(0,Math.round(+f.dur||0)),rep:f.rep,end:f.rep?f.end:'forever',until:f.rep?f.until:'',n:f.n};
  const fresh={id:Date.now().toString(36),start:f.date,done:{},spent:{},skip:[],...o};
  if(!e)data.push(fresh);
  else if(e.rep===f.rep&&f.date===f.d)Object.assign(e,o);
  else{
    if(e.done[f.d])fresh.done[f.date]=1;
    if(e.spent?.[f.d]!=null)fresh.spent[f.date]=e.spent[f.d];
    if(e.rep&&f.d>e.start){Object.assign(e,{end:'date',until:add(f.d,-1)});data.push(fresh)}
    else Object.assign(e,o,{start:f.date,done:fresh.done,skip:[],spent:fresh.spent});
  }
  sel=f.date;month=sel.slice(0,7)+'-01';view='day';save();close();render();
}
function move(id,d,to){
  change(`${ko(to)}로 옮김`,()=>{
    const e=find(id),m={from:e.from||d,moves:(e.moves||0)+1};
    if(!e.rep){Object.assign(e,m,{start:to,done:{},spent:{}});return}
    e.skip.push(d);data.push({...e,...m,id:Date.now().toString(36),start:to,rep:0,until:'',end:'forever',done:{},spent:{},skip:[]});
  });
}
async function backup(){
  const file=new File([JSON.stringify({app:'planner',data})],`계획표-${today()}.json`,{type:'application/json'});
  if(navigator.canShare?.({files:[file]}))return navigator.share({files:[file]}).catch(()=>{});
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();
}
document.addEventListener('click',ev=>{
  if(ev.target.id==='dim')return close();
  const t=ev.target.closest('[data-a]');if(!t)return;
  const a=t.dataset.a,v=t.dataset.v,[id,d]=v.split('|');
  if(a==='tab'){view=v;render();scrollTo(0,0)}
  if(a==='month'){month=addM(month,+v);render()}
  if(a==='day'){sel=v;month=v.slice(0,7)+'-01';view='week';render();$('#d'+v).scrollIntoView({block:'center'})}
  if(a==='open'){sel=v;view='day';render();scrollTo(0,0)}
  if(a==='range'){range=+v;render()}
  if(a==='check'){
    const e=find(id);
    if(e.done[d]){delete e.done[d];delete e.spent?.[d];save();render()}
    else{f={id,d};open(`<b>${esc(e.title)}</b><label class="m">실제 걸린 시간(분)<input id="spent" type="number" inputmode="numeric" min="0" placeholder="${e.dur?`예상 ${e.dur}`:''}"></label>${btn('done','time','완료',1)}${btn('done','skip','시간 없이 완료')}`)}
  }
  if(a==='done'){
    const e=find(f.id),x=$('#spent').value;
    if(v==='time'){if(x===''||!(+x>=0))return $('#spent').focus();(e.spent??={})[f.d]=Math.round(+x)}
    e.done[f.d]=1;save();close();render();
  }
  if(a==='new')edit(null,sel);
  if(a==='edit')edit(id,d);
  if(a==='snooze'){f={id,d};const e=find(id);open(`<b>${esc(e.title)}</b><span class="m">${ko(d)} ${e.time}${e.rep?' · 이번 것만':''}</span><div class="g">${btn('by',1,'내일')}${btn('by',7,'다음 주')}${btn('choose',d.slice(0,7)+'-01','날짜 선택')}</div>`)}
  if(a==='by')move(f.id,f.d,add(f.d>today()?f.d:today(),+v));
  if(a==='choose'||a==='mm'){f.pm=a==='mm'?addM(f.pm,+v):v;open(head(f.pm,'mm')+`<div class="cal">${grid(f.pm,'to',x=>x===f.d?'hi':'')}</div>`)}
  if(a==='to'&&v!==f.d)move(f.id,f.d,v);
  if(a==='rep'){f.rep=+v;fix();form()}
  if(a==='end'){f.end=v;fix();f.pm=(f.until||f.date).slice(0,7)+'-01';form()}
  if(a==='n'){f.n=Math.max(1,f.n+ +v);fix();form()}
  if(a==='pm'){f.pm=addM(f.pm,+v);form()}
  if(a==='pick'){f.until=v;form()}
  if(a==='save')commit();
  if(a==='stop')change('반복을 끝냈습니다',()=>Object.assign(find(f.id),{end:'date',until:f.d}));
  if(a==='del'){
    const e=find(f.id),all=()=>data=data.filter(x=>x!==e);
    if(!e.rep)change('삭제했습니다',all);
    else open(`${btn('delone','','이번 것만 삭제')}${btn('delall','','지난 기록까지 모두 삭제')}`);
  }
  if(a==='delone')change('삭제했습니다',()=>find(f.id).skip.push(f.d));
  if(a==='delall')change('삭제했습니다',()=>data=data.filter(x=>x.id!==f.id));
  if(a==='undo'){data=JSON.parse(undoData);save();render();$('#toast').hidden=true}
  if(a==='backup')backup();
  if(a==='restore')$('#file').click();
});
document.addEventListener('input',ev=>{if(f&&['title','memo','time','dur'].includes(ev.target.id))f[ev.target.id]=ev.target.value});
document.addEventListener('change',async ev=>{
  const t=ev.target;
  if(t.id==='date'&&t.value){f.date=t.value;fix();form()}
  if(t.id!=='file'||!t.files[0])return;
  try{
    const j=JSON.parse(await t.files[0].text());
    const day=/^\d{4}-\d\d-\d\d$/;
    if(j.app!=='planner'||!j.data.every(e=>/^\w+$/.test(e.id)&&day.test(e.start)&&typeof e.time==='string'&&/^[\d:]*$/.test(e.time)&&[0,1,7,14].includes(e.rep)&&(e.dur==null||Number.isFinite(e.dur))&&Object.values(e.spent||{}).every(Number.isFinite)&&e.done&&Array.isArray(e.skip)&&(!e.from||day.test(e.from))&&(!e.until||day.test(e.until))))throw 0;
    open(`<b>지금 일정을 백업 내용으로 바꿉니다</b>${btn('load','','복원',1)}`);
    $('[data-a=load]').onclick=()=>change('복원했습니다',()=>data=j.data);
  }catch(e){toast('계획표 백업 파일이 아닙니다')}
  t.value='';
});
render();
navigator.storage?.persist?.();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
