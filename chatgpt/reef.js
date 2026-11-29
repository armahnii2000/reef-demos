const canvas = document.querySelector('#world');
const ctx = canvas.getContext('2d', { alpha: true });
const pointsInput = document.querySelector('#points');
const balanceInput = document.querySelector('#balance');
const pointsOutput = document.querySelector('#points-value');
const balanceOutput = document.querySelector('#balance-value');
const population = document.querySelector('#population');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
import { FLORA_MAX, FAUNA_MAX, getPopulation } from './population.js';

let seed = 80317;
function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
const range = (a, b) => a + random() * (b - a);
const TAU = Math.PI * 2;
const floraNames = ['rose', 'orange', 'fan', 'plate', 'kelp', 'grass', 'anemone', 'sponge'];
const faunaNames = ['chromis', 'anthias', 'fusilier', 'clownfish', 'turtle', 'ray', 'seahorse', 'jelly', 'crab', 'shrimp', 'cuttlefish', 'nudibranch'];
const textures = {};
let width = innerWidth, height = innerHeight, unit = 1, ready = false;
let counts = getPopulation(pointsInput.value, balanceInput.value);
let lastFrame = 0, elapsed = 0, drawnFlora = 0, drawnFauna = 0;
let controlBounds;

// Positions follow the bare limestone's exposed ledges, from far to near.
// x and y are fractions of the viewport; every colony remains in view on mobile.
const placements = [
  ['rose',.39,.675,168], ['kelp',.105,.805,120], ['orange',.535,.505,142],
  ['fan',.69,.68,176], ['grass',.89,.825,100], ['plate',.61,.665,167],
  ['anemone',.455,.76,122], ['sponge',.75,.78,98],
  ['rose',.28,.745,185], ['fan',.32,.59,163], ['kelp',.835,.785,102],
  ['plate',.475,.60,151], ['orange',.615,.755,174], ['grass',.155,.84,94],
  ['rose',.58,.59,142], ['anemone',.715,.71,98], ['plate',.24,.68,134],
  ['kelp',.2,.72,92], ['fan',.56,.735,147], ['sponge',.365,.775,77],
  ['orange',.785,.81,145], ['grass',.415,.555,77], ['plate',.69,.61,126],
  ['rose',.465,.49,129], ['kelp',.94,.865,100], ['anemone',.205,.8,96],
  ['orange',.365,.585,135], ['grass',.07,.86,78], ['fan',.805,.73,143],
  ['plate',.42,.71,146], ['rose',.645,.565,120], ['sponge',.535,.65,71],
  ['grass',.755,.64,75], ['kelp',.26,.67,84], ['orange',.505,.825,167],
  ['anemone',.64,.815,113], ['plate',.14,.785,138], ['fan',.41,.805,160],
  ['rose',.86,.85,128], ['grass',.56,.51,62], ['sponge',.315,.68,75],
  ['orange',.71,.835,149], ['kelp',.045,.885,87], ['plate',.57,.565,104],
  ['anemone',.335,.835,115], ['fan',.625,.66,129], ['rose',.18,.875,164],
  ['plate',.78,.665,106], ['grass',.68,.78,79], ['orange',.45,.665,121],
  ['sponge',.9,.885,76], ['rose',.575,.865,148], ['kelp',.78,.83,94],
  ['plate',.345,.745,119], ['grass',.49,.8,81], ['fan',.24,.845,138]
];
const flora = placements.map(([type,x,y,w],id) => ({
  id,type,x,y,w,phase:range(0,TAU),tilt:range(-.07,.07),born:-10,
  tall: type==='kelp' ? 2.32 : type==='grass' ? 1.97 : 0,
}));

const fauna = [];
function animal(type,x,y,w,extra={}) {
  const a = {id:fauna.length,type,x,y,w,phase:range(0,TAU),speed:range(.018,.029),span:.065,born:-10,...extra};
  fauna.push(a); return a;
}
// Early arrivals include the signature species; small schools fill out later.
animal('chromis',.36,.47,29,{school:0});
animal('anthias',.65,.43,30,{school:1});
animal('clownfish',.455,.715,37,{span:.023,home:6});
animal('turtle',.72,.31,156,{span:.16,speed:.019});
animal('ray',.31,.30,182,{span:.16,speed:.016});
animal('crab',.23,.888,43,{span:.011,speed:.07});
animal('seahorse',.835,.66,24,{span:.005,home:10});
animal('jelly',.87,.24,51,{span:.026,speed:.035});
animal('shrimp',.59,.70,36,{span:.008,speed:.11});
animal('cuttlefish',.2,.59,65,{span:.07,speed:.025});
animal('clownfish',.482,.73,29,{span:.019,home:6});
animal('nudibranch',.365,.738,26,{span:.008,speed:.015});
animal('seahorse',.2,.63,21,{span:.004,home:17});
animal('shrimp',.7,.765,31,{span:.009,speed:.09});
animal('jelly',.14,.25,38,{span:.022,speed:.029});
animal('fusilier',.48,.34,38,{school:2});
while (fauna.length < FAUNA_MAX) {
  const n=fauna.length-16, school=n%3;
  const home = [[.37,.455],[.67,.45],[.49,.335]][school];
  animal(['chromis','anthias','fusilier'][school], home[0]+range(-.105,.105), home[1]+range(-.065,.065),range(19,33),{school,span:.065,speed:.022+school*.003});
}
const motes = Array.from({length:78},()=>({x:random(),y:random(),r:range(.4,1.25),speed:range(.001,.004),phase:range(0,TAU),alpha:range(.10,.32)}));

function resize() {
  width = innerWidth; height = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 1.75);
  canvas.width = Math.round(width*dpr); canvas.height = Math.round(height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  unit = Math.min(width/1672,height/941);
  if (width/height<1) unit = Math.min(width/1120,height/941);
  controlBounds=document.querySelector('.controls').getBoundingClientRect();
}
addEventListener('resize',resize,{passive:true}); resize();

async function loadTexture(name) {
  const img = new Image(); img.src = `assets/${name}.webp`;
  await img.decode();
  const sheet = document.createElement('canvas'); sheet.width=img.width; sheet.height=img.height;
  const c=sheet.getContext('2d');
  c.filter='saturate(.82)'; c.drawImage(img,0,0); c.filter='none';
  c.globalCompositeOperation='source-atop';
  c.fillStyle='rgba(2,91,91,.10)'; c.fillRect(0,0,sheet.width,sheet.height);
  const shadow=c.createLinearGradient(0,0,0,sheet.height);shadow.addColorStop(0,'rgba(0,32,35,0)');shadow.addColorStop(1,'rgba(0,32,35,.14)');
  c.fillStyle=shadow;c.fillRect(0,0,sheet.width,sheet.height);
  textures[name]=sheet;
}

function syncPopulation() {
  const next = getPopulation(pointsInput.value,balanceInput.value);
  flora.forEach((p,i)=>{if(i>=counts.flora&&i<next.flora)p.born=elapsed;});
  fauna.forEach((a,i)=>{if(i>=counts.fauna&&i<next.fauna)a.born=elapsed;});
  counts=next;
  pointsOutput.value=pointsInput.value;
  balanceOutput.value=Number(balanceInput.value)>0?`+${balanceInput.value}`:balanceInput.value;
  pointsInput.style.setProperty('--fill',`${Number(pointsInput.value)/4}%`);
  population.textContent=`Flora: ${counts.flora} · Fauna: ${counts.fauna}`;
  canvas.setAttribute('aria-label',`Sunlit underwater reef with ${counts.flora} flora colonies and ${counts.fauna} animals.`);
}
pointsInput.addEventListener('input',syncPopulation);
balanceInput.addEventListener('input',syncPopulation);
syncPopulation();

const smooth = v => {const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
function floraDimensions(p) {
  const image=textures[p.type],w=p.w*unit;
  return {w,h:p.tall?w*p.tall:w*image.height/image.width};
}
function drawPlant(p,t) {
  const img=textures[p.type]; if(!img)return;
  const {w,h}=floraDimensions(p);
  const x=width*p.x;
  let y=height*p.y;
  // Keep a useful part of every colony visible above the translucent dock.
  if(x>controlBounds.left-w/2&&x<controlBounds.right+w/2)
    y=Math.min(y,controlBounds.top+h*.45);
  const growth=reducedMotion.matches?1:.12+.88*smooth((elapsed-p.born)/1.6);
  const flexible=['kelp','grass','anemone','fan'].includes(p.type);
  const bend=flexible?(p.type==='kelp'?w*.062:w*.027):w*.007;
  ctx.save();ctx.translate(x,y);ctx.rotate(p.tilt*.35);ctx.scale(growth,growth);
  // A rooted deformation: the stem stays fixed while the tips follow a slow current.
  const strips=flexible?22:1;
  for(let i=0;i<strips;i++){
    const v=i/strips,sy=Math.floor(v*img.height),sh=Math.ceil(img.height/strips)+1;
    const offset=Math.sin(t*.55+p.phase+v*1.8)*bend*(1-v)**1.8;
    ctx.drawImage(img,0,sy,img.width,Math.min(sh,img.height-sy),-w/2+offset,-h+v*h,w,h/strips+.7);
  }
  ctx.restore();drawnFlora++;
}
function animalPosition(a,t) {
  if(a.school!==undefined){
    const angle=t*a.speed+a.school*1.6;
    return {x:width*(a.x+Math.sin(angle)*a.span),y:height*(a.y+Math.sin(angle*.7+a.school)*.014),face:Math.cos(angle),angle:Math.cos(angle*.7)*.025};
  }
  const angle=t*a.speed+a.phase;
  let x=a.x+Math.sin(angle)*a.span;
  let y=a.y+Math.sin(t*.36+a.phase)*.004;
  if(a.type==='turtle'||a.type==='ray') y=a.y+Math.sin(angle*.8)*.026;
  if(a.type==='jelly') y=a.y+Math.sin(angle)*.055;
  // The clownfish keeps hovering at its anemone. With flora removed it remains
  // in the same territory, so changing balance never changes fauna membership.
  return {x:width*x,y:height*y,face:Math.cos(angle),angle:(a.type==='turtle'||a.type==='ray')?Math.cos(angle)*.055:Math.sin(t*.3+a.phase)*.025};
}
function drawAnimal(a,t) {
  const img=textures[a.type];if(!img)return;
  const pos=animalPosition(a,t);
  let w=a.w*unit,h=w*img.height/img.width;
  if(a.type==='seahorse')h=w*1.9;
  if(pos.y+h/2>controlBounds.top&&pos.x+w/2>controlBounds.left&&pos.x-w/2<controlBounds.right){
    if(a.type==='crab'){
      // The little crab remains on exposed sand beside the dock.
      const gutter=width-controlBounds.right;
      w=Math.min(w,gutter-3);h=w*img.height/img.width;
      pos.x=controlBounds.right+gutter/2;
    }else pos.y=controlBounds.top-h/2-7;
  }
  const entering=reducedMotion.matches?1:.3+.7*smooth((elapsed-a.born)/1.0);
  ctx.save();ctx.translate(pos.x,pos.y);ctx.rotate(pos.angle);
  const fixed=['seahorse','jelly','crab','nudibranch'].includes(a.type);
  const direction=fixed?1:Math.sign(pos.face)||1;
  const turn=fixed?1:.63+.37*Math.min(1,Math.abs(pos.face)*7);
  ctx.scale(direction*turn*entering,entering);
  if(a.type==='jelly'){
    const pulse=Math.sin(t*1.1+a.phase);
    ctx.scale(1+pulse*.045,1-pulse*.035);ctx.globalAlpha=.74;
    const strips=18;
    for(let i=0;i<strips;i++){
      const v=i/strips,sy=Math.floor(v*img.height);
      const sway=Math.sin(t*.9+a.phase+v*2)*w*.045*v*v;
      ctx.drawImage(img,0,sy,img.width,Math.min(Math.ceil(img.height/strips)+1,img.height-sy),-w/2+sway,-h/2+v*h,w,h/strips+.55);
    }
  }else if(['chromis','anthias','fusilier','clownfish','cuttlefish'].includes(a.type)){
    // Tail oscillation travels down the body; the head is almost still.
    const strips=10;
    for(let i=0;i<strips;i++){
      const v=i/strips,sx=Math.floor(v*img.width);
      const tail=Math.sin(t*3.1+a.phase+v*1.4)*h*.075*(1-v)**2;
      ctx.drawImage(img,sx,0,Math.min(Math.ceil(img.width/strips)+1,img.width-sx),img.height,-w/2+v*w,-h/2+tail,w/strips+.55,h);
    }
  }else{
    if(a.type==='ray'||a.type==='turtle')ctx.scale(1,1+Math.sin(t*(a.type==='ray'?.85:1.1)+a.phase)*.065);
    ctx.drawImage(img,-w/2,-h/2,w,h);
  }
  ctx.restore();drawnFauna++;
}

function drawAtmosphere(t) {
  // Low-opacity reflected shafts: soft gradients only, never hard geometry.
  ctx.save();ctx.globalCompositeOperation='screen';
  for(let i=0;i<3;i++){
    const x=width*(.23+i*.105+Math.sin(t*.065+i)*.012);
    const beam=ctx.createLinearGradient(x,0,x+width*.1,height*.83);
    beam.addColorStop(0,`rgba(174,235,209,${.036+Math.sin(t*.2+i)*.008})`);
    beam.addColorStop(1,'rgba(95,201,174,0)');ctx.fillStyle=beam;
    ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+width*.045,0);ctx.lineTo(x+width*.19,height*.86);ctx.lineTo(x+width*.02,height*.86);ctx.closePath();ctx.fill();
  }
  ctx.restore();
  for(const m of motes){
    const x=((m.x+t*m.speed*.19)%1)*width+Math.sin(t*.13+m.phase)*4;
    const y=((m.y-t*m.speed*.12)%1+1)%1*height;
    ctx.fillStyle=`rgba(205,239,219,${m.alpha*(.65+.35*Math.sin(t*.4+m.phase))})`;
    ctx.beginPath();ctx.arc(x,y,m.r*Math.max(.65,unit),0,TAU);ctx.fill();
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  if(!ready||document.hidden)return;
  if(lastFrame&&now-lastFrame<30)return;
  const dt=lastFrame?Math.min((now-lastFrame)/1000,.08):0;
  lastFrame=now;elapsed+=dt;
  const t=reducedMotion.matches?0:elapsed;
  ctx.clearRect(0,0,width,height);drawnFlora=0;drawnFauna=0;
  const activePlants=flora.slice(0,counts.flora).sort((a,b)=>a.y-b.y);
  // Larger gliding species occupy open water; ground residents layer with ledges.
  fauna.slice(0,counts.fauna).filter(a=>a.y<.64).forEach(a=>drawAnimal(a,t));
  for(const p of activePlants)drawPlant(p,t);
  fauna.slice(0,counts.fauna).filter(a=>a.y>=.64).forEach(a=>drawAnimal(a,t));
  drawAtmosphere(t);
  canvas.dataset.flora=String(drawnFlora);canvas.dataset.fauna=String(drawnFauna);
}
// Read-only inspection hook lets QA verify rendered membership and bounded paths.
Object.defineProperty(window,'reefState',{get:()=>({ready,points:+pointsInput.value,balance:+balanceInput.value,...counts,drawnFlora,drawnFauna,elapsed,positions:fauna.slice(0,counts.fauna).map(a=>({type:a.type,...animalPosition(a,reducedMotion.matches?0:elapsed)}))})});
try {
  await Promise.all([...floraNames,...faunaNames].map(loadTexture));
  ready=true;canvas.dataset.ready='true';
}catch(error){
  console.error('Unable to load a reef asset:',error);
  population.textContent='Reef assets could not load. Please refresh.';
}
requestAnimationFrame(frame);
