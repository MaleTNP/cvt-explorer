import {PARTS, MODES, STEPS, SETS, speeds} from './lessons/planetary-gear.js';
import {build} from './stage.js';

/* ---------- 3. PANEL ---------- */
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const state = {mode:'low', set:0, playing:!calm, speed:35, apart:0, tab:'try', focus:null, step:-1};
let model = null;
const num = n => n.toFixed(2).replace(/\.?0+$/,'');

function draw(){
  const set = SETS[state.set], m = MODES[state.mode], v = speeds(state.mode,set);
  const out = v[m.output], ratio = Math.abs(1/out);
  $('modes').innerHTML = Object.entries(MODES).map(([k,x])=>`<button data-mode="${k}" aria-pressed="${k===state.mode}">${x.name}</button>`).join('');
  $('sets').innerHTML = SETS.map((x,i)=>`<button data-set="${i}" aria-pressed="${i===state.set}">Sun ${x.s}<small>Planet ${x.p}, ring ${x.r}</small></button>`).join('');
  $('ratio').textContent = num(ratio)+' : 1';
  $('say').textContent = m.say;
  $('rows').innerHTML = ['sun','carrier','ring'].map(k=>{
    const role = k===m.input?'Input':k===m.output?'Output':k===m.held?'Held':'Locked', rpm = Math.round(v[k]*1000);
    return `<div class="row"><b>${PARTS[k].name.replace(' gear','')}<small>${role}</small></b><div class="track"><span style="width:${Math.abs(v[k])/1.6*100}%;background:${PARTS[k].color}"></span></div><i>${Math.abs(rpm).toLocaleString('en')} rpm${rpm<0?'<small>backwards</small>':''}</i></div>`}).join('');
  $('p-parts').innerHTML = '<p>Select a part to see it on its own.</p>'+Object.entries(PARTS).map(([k,x])=>`<button class="item" style="--c:${x.color}" data-part="${k}" aria-pressed="${!!state.focus&&state.step<0&&state.focus.includes(k)}"><b>${x.name}</b>${x.text}</button>`).join('');
  $('p-steps').innerHTML = '<p>Select a step to watch it on the model.</p>'+STEPS.map((x,i)=>`<button class="item" style="--c:${PARTS[x.show[0]].color}" data-step="${i}" aria-pressed="${i===state.step}"><b>${x.title}</b>${x.text}</button>`).join('');
  for(const t of ['try','parts','steps']){ $('t-'+t).setAttribute('aria-selected',t===state.tab); $('p-'+t).hidden = t!==state.tab; }
  $('play').textContent = state.playing?'Pause':'Play';
  $('speed').value = state.speed; $('apart').value = state.apart;
  model?.update();
}
document.addEventListener('click', e=>{
  const b = e.target.closest('button'); if(!b) return;
  const d = b.dataset;
  if(d.mode) state.mode = d.mode;
  else if(d.set) state.set = +d.set;
  else if(d.part){ const same = state.step<0 && state.focus?.[0]===d.part; state.focus = same?null:[d.part]; state.step=-1; }
  else if(d.step){ const i=+d.step; if(state.step===i){state.step=-1;state.focus=null} else {state.step=i;state.focus=STEPS[i].show;state.mode=STEPS[i].mode} }
  else if(b.id==='play') state.playing = !state.playing;
  else if(b.role==='tab'){ state.tab=b.id.slice(2); state.focus=null; state.step=-1; }
  else return;
  const sel = ['mode','set','part','step'].filter(k=>d[k]).map(k=>`[data-${k}="${d[k]}"]`)[0], from = b.closest('.pane');
  draw();
  if(sel) (from||document).querySelector(sel)?.focus({preventScroll:true}); // the list was redrawn
});
$('tabs').addEventListener('keydown', e=>{
  const step = {ArrowRight:1,ArrowLeft:-1}[e.key]; if(!step) return;
  const all=[...$('tabs').children], n=all[(all.indexOf(document.activeElement)+step+3)%3]; n.click(); n.focus();
});
$('speed').addEventListener('input',e=>state.speed=+e.target.value);
$('apart').addEventListener('input',e=>state.apart=+e.target.value);

/* ---------- 5. START ---------- */
const keep=['mode','set','playing','speed','apart','tab'], hot=window.claude?.hot;
hot?.snapshot?.(()=>Object.fromEntries(keep.map(k=>[k,state[k]])));
function start(saved){
  for(const k of keep) if(saved&&k in saved) state[k]=saved[k];
  draw();
  build(state).then(m=>{model=m; model.update();}).catch(err=>{console.error(err); const w=$('wait'); if(w) w.textContent='The 3D model could not load. Check your connection, or try a browser with WebGL turned on.';});
}
hot?.ready ? hot.ready(start) : start(hot?.data);
