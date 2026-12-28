"use strict";
/* AURORA CURLING — original curling game logic (entry file, self-written) */
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
const W=1280,H=720;
const RINK={x:70,y:118,w:1140,h:470};
const HOUSE={x:1035,y:RINK.y+RINK.h/2,r:112};
const HACK={x:185,y:HOUSE.y};
const STONE_R=16,ENDS=3,STONES_PER_END=4;
const FRICTION=56,SWEEP_FRICTION=42,CURL_ACCEL=15;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const rand=(a,b)=>a+Math.random()*(b-a);
let AC=null;
function beep(f,d,type,g){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();
 const o=AC.createOscillator(),gn=AC.createGain();o.type=type||'sine';o.frequency.value=f;
 gn.gain.setValueAtTime(g||.12,AC.currentTime);gn.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);
 o.connect(gn).connect(AC.destination);o.start();o.stop(AC.currentTime+d);}catch(e){}}
const sfx={throw:()=>beep(180,.25,'triangle',.15),hit:v=>beep(90+v*2,.12,'square',clamp(v/220,.04,.2)),
 score:()=>{[523,659,784].forEach((f,i)=>setTimeout(()=>beep(f,.22,'sine',.14),i*110));},
 bad:()=>beep(140,.35,'sawtooth',.08),sweep:()=>beep(rand(700,950),.05,'triangle',.03)};
const G={phase:'menu',end:1,turn:'you',thrown:{you:0,cpu:0},stones:[],moving:null,
 score:{you:0,cpu:0},endScores:[],aim:-0.02,power:0,charging:false,chargeDir:1,spin:0,
 sweeping:false,sweepStamina:1,particles:[],shake:0,aiTimer:0,msgTimer:0,started:false,mouse:{x:900,y:353}};
const params=new URLSearchParams(location.search);
function setMsg(t,hold){const m=document.getElementById('msg');m.textContent=t;m.style.opacity=1;
 clearTimeout(G.msgTimer);if(!hold)G.msgTimer=setTimeout(()=>m.style.opacity=.88,2800);}
function updateHud(){
 document.getElementById('scoreYou').textContent=G.score.you;
 document.getElementById('scoreCpu').textContent=G.score.cpu;
 const e=document.getElementById('ends');e.innerHTML='';
 for(let i=1;i<=ENDS;i++){const d=document.createElement('div');
  d.className='endcell'+(i===G.end&&G.phase!=='over'?' now':'');
  const s=G.endScores[i-1];
  d.innerHTML='END '+i+'<b>'+(s?s.you+' : '+s.cpu:'– : –')+'</b>';e.appendChild(d);}
 document.getElementById('throwBtn').disabled=!(G.phase==='aim'&&G.turn==='you');
}
function stonesLeft(who){return STONES_PER_END-G.thrown[who];}
function startMatch(){G.end=1;G.score={you:0,cpu:0};G.endScores=[];G.started=true;
 document.getElementById('overlay').classList.add('hidden');startEnd();}
function startEnd(){G.stones=[];G.moving=null;G.thrown={you:0,cpu:0};
 G.turn=(G.end%2===1)?'you':'cpu';G.phase='wait';updateHud();
 setMsg('End '+G.end+' — '+(G.turn==='you'?'you throw first.':'CPU throws first.'),true);
 setTimeout(beginTurn,params.has('demo')?60:900);}
function beginTurn(){G.phase='aim';G.power=0;G.charging=false;G.sweepStamina=1;updateHud();
 if(G.turn==='you')setMsg('Your stone — '+stonesLeft('you')+' left this end. Aim, hold, release!');
 else{setMsg('CPU is reading the ice…',true);G.aiTimer=rand(.8,1.4);}}
function nextTurn(){const other=G.turn==='you'?'cpu':'you';
 if(stonesLeft(other)>0)G.turn=other;else if(stonesLeft(G.turn)>0){}
 else return endOfEnd();beginTurn();}
function throwStone(who,angle,power,spin){
 const speed=150+power*3.2;
 const s={x:HACK.x,y:HACK.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
  owner:who,spin:spin,rot:rand(0,6.28),alive:true,trail:[]};
 G.stones.push(s);G.moving=s;G.thrown[who]++;G.phase='slide';G.sweepStamina=1;
 sfx.throw();updateHud();return s;}
function aiThrow(){
 const mine=G.stones.filter(s=>s.alive&&s.owner==='cpu');
 const theirs=G.stones.filter(s=>s.alive&&s.owner==='you');
 const bestTheirs=theirs.sort((a,b)=>dist(a,HOUSE)-dist(b,HOUSE))[0];
 let tx=HOUSE.x+rand(-26,26),ty=HOUSE.y+rand(-26,26),power,spin=0;
 const takeout=bestTheirs&&dist(bestTheirs,HOUSE)<HOUSE.r&&Math.random()<0.55;
 if(takeout){tx=bestTheirs.x;ty=bestTheirs.y;}
 const dx=tx-HACK.x,dy=ty-HACK.y,d=Math.hypot(dx,dy);
 /* speed to arrive: v^2 = 2*friction*d (+extra to blast a takeout) */
 let v=Math.sqrt(2*FRICTION*d)*(takeout?1.22:1.0);
 v*=rand(0.94,1.06);
 power=clamp((v-150)/3.2,5,100);
 const angle=Math.atan2(dy,dx)+rand(-0.012,0.012);
 if(!takeout&&Math.random()<0.5){spin=Math.random()<0.5?-1:1;}
 setMsg(takeout?'CPU goes for the takeout!':'CPU draws toward the button…',true);
 throwStone('cpu',angle,power,spin);}
function endOfEnd(){
 G.phase='scoring';
 const inHouse=G.stones.filter(s=>s.alive&&dist(s,HOUSE)<=HOUSE.r+STONE_R*0.4)
   .sort((a,b)=>dist(a,HOUSE)-dist(b,HOUSE));
 let pts={you:0,cpu:0};
 if(inHouse.length){const winner=inHouse[0].owner;
  const bestOpp=inHouse.find(s=>s.owner!==winner);
  const limit=bestOpp?dist(bestOpp,HOUSE):1e9;
  pts[winner]=inHouse.filter(s=>s.owner===winner&&dist(s,HOUSE)<limit).length;}
 G.score.you+=pts.you;G.score.cpu+=pts.cpu;G.endScores.push(pts);updateHud();
 if(pts.you>0)sfx.score();else if(pts.cpu>0)sfx.bad();
 const last=G.end>=ENDS;
 setMsg('End '+G.end+': '+(pts.you?('You score '+pts.you+'!'):pts.cpu?('CPU scores '+pts.cpu+'.'):'Blank end — nobody scores.'),true);
 setTimeout(()=>{if(last)gameOver();else{G.end++;startEnd();}},params.has('demo')?120:2600);}
function gameOver(){G.phase='over';updateHud();
 const won=G.score.you>G.score.cpu,draw=G.score.you===G.score.cpu;
 document.getElementById('cardText').innerHTML=
  '<b style="font-size:22px;color:#fff">'+(draw?'A DRAW ON THE ICE':won?'🏆 YOU WIN THE MATCH':'CPU TAKES THE MATCH')+'</b><br>'+
  'Final score — You <b>'+G.score.you+'</b> : <b>'+G.score.cpu+'</b> CPU<br>'+
  G.endScores.map((s,i)=>'End '+(i+1)+': '+s.you+'–'+s.cpu).join(' &nbsp;·&nbsp; ');
 document.getElementById('startBtn').textContent='PLAY AGAIN';
 document.getElementById('overlay').classList.remove('hidden');
 if(won)sfx.score();}
/* ---------- physics ---------- */
function stepPhysics(dt){
 let anyMoving=false;
 for(const s of G.stones){if(!s.alive)continue;
  const sp=Math.hypot(s.vx,s.vy);if(sp<0.5){s.vx=s.vy=0;continue;}
  anyMoving=true;
  const isMain=(s===G.moving);
  const sweeping=isMain&&G.sweeping&&G.sweepStamina>0;
  if(sweeping){G.sweepStamina=Math.max(0,G.sweepStamina-dt*0.42);
    if(Math.random()<0.5){spawnIce(s);sfx.sweep();}}
  const fr=sweeping?SWEEP_FRICTION:FRICTION;
  /* curl: lateral acceleration, stronger as the stone slows */
  if(s.spin!==0&&sp>12){const curl=CURL_ACCEL*(sweeping?0.35:1)*clamp(160/sp,0.35,1.5);
    s.vx+=(-s.vy/sp)*curl*s.spin*dt;s.vy+=(s.vx/sp)*curl*s.spin*dt;}
  const nsp=Math.max(0,sp-fr*dt);
  s.vx*=nsp/sp;s.vy*=nsp/sp;
  s.x+=s.vx*dt;s.y+=s.vy*dt;s.rot+=s.spin*dt*1.4+sp*dt*0.004;
  if(isMain&&(G.stones.length%1===0)){s.trail.push({x:s.x,y:s.y});if(s.trail.length>90)s.trail.shift();}
  /* out of play: past back line / off the sheet / short of hog line once stopped */
  if(s.x>HOUSE.x+HOUSE.r+22||s.y<RINK.y-24||s.y>RINK.y+RINK.h+24){s.alive=false;burst(s,'#bfe3ff',14);}
 }
 /* stone-stone collisions: equal mass elastic */
 const alive=G.stones.filter(s=>s.alive);
 for(let i=0;i<alive.length;i++)for(let j=i+1;j<alive.length;j++){
  const a=alive[i],b=alive[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  if(d>0&&d<STONE_R*2){const nx=dx/d,ny=dy/d,overlap=(STONE_R*2-d)/2;
   a.x-=nx*overlap;a.y-=ny*overlap;b.x+=nx*overlap;b.y+=ny*overlap;
   const va=a.vx*nx+a.vy*ny,vb=b.vx*nx+b.vy*ny;
   if(va>vb){const diff=va-vb;
    a.vx-=diff*nx;a.vy-=diff*ny;b.vx+=diff*nx;b.vy+=diff*ny;
    sfx.hit(diff);G.shake=Math.min(6,diff/28);burst({x:(a.x+b.x)/2,y:(a.y+b.y)/2},'#ffffff',10);}}}
 if(G.phase==='slide'&&!anyMoving){
  /* remove stones that never crossed the hog line */
  for(const s of G.stones)if(s.alive&&s.x<HOUSE.x-HOUSE.r-190&&s===G.moving){s.alive=false;
    setMsg('Too light — hogged stone, removed.',true);}
  G.moving=null;G.sweeping=false;
  setTimeout(nextTurn,params.has('demo')?60:650);G.phase='wait';}
}
function spawnIce(s){G.particles.push({x:s.x+rand(-14,14),y:s.y+rand(-8,18),vx:rand(-30,30),vy:rand(-70,-15),life:rand(.3,.7),c:'#dff2ff',r:rand(1.5,3.5)});}
function burst(p,c,n){for(let i=0;i<n;i++)G.particles.push({x:p.x,y:p.y,vx:rand(-130,130),vy:rand(-130,130),life:rand(.25,.6),c:c,r:rand(1.5,3.5)});}
/* ---------- rendering ---------- */
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function drawIce(t){
 const g=ctx.createLinearGradient(0,RINK.y,0,RINK.y+RINK.h);
 g.addColorStop(0,'#eaf6ff');g.addColorStop(.5,'#cfe9fb');g.addColorStop(1,'#a9d4f2');
 ctx.fillStyle='#0a1830';ctx.fillRect(0,0,W,H);
 /* arena glow + crowd silhouettes */
 const rg=ctx.createRadialGradient(640,330,80,640,330,760);
 rg.addColorStop(0,'rgba(90,160,255,.30)');rg.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=rg;ctx.fillRect(0,0,W,H);
 ctx.fillStyle='rgba(255,255,255,.05)';
 for(let i=0;i<70;i++){const x=(i*83)%W,y=8+((i*37)%70);ctx.beginPath();ctx.arc(x,y,3.2,0,7);ctx.fill();}
 roundRect(RINK.x-14,RINK.y-14,RINK.w+28,RINK.h+28,26);
 ctx.fillStyle='#12325e';ctx.fill();ctx.strokeStyle='rgba(150,205,255,.55)';ctx.lineWidth=2;ctx.stroke();
 roundRect(RINK.x,RINK.y,RINK.w,RINK.h,18);ctx.fillStyle=g;ctx.fill();
 ctx.save();roundRect(RINK.x,RINK.y,RINK.w,RINK.h,18);ctx.clip();
 /* pebbled ice speckle (deterministic) */
 ctx.fillStyle='rgba(255,255,255,.35)';
 for(let i=0;i<420;i++){const x=RINK.x+((i*197)%RINK.w),y=RINK.y+((i*131)%RINK.h);ctx.fillRect(x,y,2,2);}
 ctx.fillStyle='rgba(90,150,210,.14)';
 for(let i=0;i<26;i++){ctx.beginPath();ctx.ellipse(RINK.x+((i*263)%RINK.w),RINK.y+((i*167)%RINK.h),30+((i*37)%60),10,0,0,7);ctx.fill();}
 /* centre + hog + tee lines */
 ctx.strokeStyle='rgba(30,90,170,.5)';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(RINK.x,HOUSE.y);ctx.lineTo(RINK.x+RINK.w,HOUSE.y);ctx.stroke();
 ctx.strokeStyle='rgba(220,40,40,.75)';ctx.lineWidth=5;
 const hogX=HOUSE.x-HOUSE.r-190;
 ctx.beginPath();ctx.moveTo(hogX,RINK.y);ctx.lineTo(hogX,RINK.y+RINK.h);ctx.stroke();
 ctx.fillStyle='rgba(220,40,40,.8)';ctx.font='700 12px Segoe UI';ctx.fillText('HOG LINE',hogX-30,RINK.y+20);
 ctx.strokeStyle='rgba(30,90,170,.6)';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(HOUSE.x,RINK.y);ctx.lineTo(HOUSE.x,RINK.y+RINK.h);ctx.stroke();
 /* the house: concentric rings */
 const rings=[[HOUSE.r,'#2470e0'],[HOUSE.r*0.66,'#ffffff'],[HOUSE.r*0.4,'#e8322a'],[HOUSE.r*0.16,'#ffffff']];
 for(const[r,c]of rings){ctx.beginPath();ctx.arc(HOUSE.x,HOUSE.y,r,0,7);ctx.fillStyle=c;ctx.fill();
  ctx.strokeStyle='rgba(20,60,120,.35)';ctx.lineWidth=1.5;ctx.stroke();}
 ctx.beginPath();ctx.arc(HOUSE.x,HOUSE.y,5,0,7);ctx.fillStyle='#12325e';ctx.fill();
 /* hack */
 ctx.fillStyle='#33475e';roundRect(HACK.x-26,HACK.y-7,34,14,5);ctx.fill();
 ctx.fillStyle='rgba(18,50,94,.75)';ctx.font='800 13px Segoe UI';ctx.fillText('HACK',HACK.x-22,HACK.y-18);
 /* sweeping shimmer */
 if(G.moving&&G.sweeping&&G.sweepStamina>0){const s=G.moving;
  ctx.strokeStyle='rgba(255,209,102,'+(0.55+0.35*Math.sin(t*30))+')';ctx.lineWidth=4;
  for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(s.x+18,s.y+i*13-9);ctx.lineTo(s.x+52,s.y+i*13+9);ctx.stroke();}}
 ctx.restore();
}
function drawStone(s){
 ctx.save();ctx.translate(s.x,s.y);
 ctx.beginPath();ctx.ellipse(3,6,STONE_R,STONE_R*0.72,0,0,7);ctx.fillStyle='rgba(10,40,80,.30)';ctx.fill();
 const g=ctx.createRadialGradient(-6,-7,3,0,0,STONE_R+2);
 g.addColorStop(0,'#ffffff');g.addColorStop(.55,'#c9d6e4');g.addColorStop(1,'#7d93ab');
 ctx.beginPath();ctx.arc(0,0,STONE_R,0,7);ctx.fillStyle=g;ctx.fill();
 ctx.strokeStyle='rgba(40,70,110,.6)';ctx.lineWidth=1.5;ctx.stroke();
 ctx.beginPath();ctx.arc(0,0,STONE_R*0.68,0,7);ctx.strokeStyle='rgba(90,120,160,.45)';ctx.stroke();
 const red=s.owner==='you';
 const hg=ctx.createRadialGradient(-4,-5,2,0,0,11);
 hg.addColorStop(0,red?'#ffb3ab':'#b9d9ff');hg.addColorStop(1,red?'#c01a12':'#1553b8');
 ctx.save();ctx.rotate(s.rot);
 ctx.beginPath();ctx.arc(0,0,10.5,0,7);ctx.fillStyle=hg;ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.92)';roundRect(-9,-3.2,18,6.4,3.2);ctx.fill();
 ctx.restore();ctx.restore();
}
function drawAim(){
 if(G.phase!=='aim'||G.turn!=='you')return;
 const a=G.aim;
 ctx.save();ctx.setLineDash([4,10]);ctx.lineWidth=3;ctx.strokeStyle='rgba(18,50,94,.75)';
 ctx.beginPath();let x=HACK.x,y=HACK.y,vx=Math.cos(a),vy=Math.sin(a);
 ctx.moveTo(x,y);
 for(let i=0;i<46;i++){x+=vx*17;y+=vy*17;
  if(G.spin!==0){const c=0.0038*G.spin;const nvx=vx-vy*c,nvy=vy+vx*c;vx=nvx;vy=nvy;}
  ctx.lineTo(x,y);if(x>RINK.x+RINK.w-8)break;}
 ctx.stroke();ctx.setLineDash([]);
 /* ghost stone at hack + power arc */
 drawStone({x:HACK.x,y:HACK.y,owner:'you',rot:0});
 ctx.beginPath();ctx.arc(HACK.x,HACK.y,30,-Math.PI/2,-Math.PI/2+G.power/100*Math.PI*2);
 ctx.strokeStyle=G.power>82?'#ff5347':G.power>55?'#f5a623':'#37d67a';ctx.lineWidth=6;ctx.stroke();
 ctx.restore();
}
function drawStonesLeft(){
 for(const[who,y]of[['you',RINK.y+RINK.h+28],['cpu',RINK.y-20]]){
  ctx.font='800 12px Segoe UI';ctx.fillStyle=who==='you'?'#ffb3ab':'#b9d9ff';
  ctx.fillText(who==='you'?'YOUR STONES':'CPU STONES',who==='you'?430:895,y+4);
  for(let i=0;i<STONES_PER_END;i++){const x=(who==='you'?545:1010)+i*34;
   ctx.globalAlpha=i<stonesLeft(who)?1:0.18;drawStone({x:x,y:y,owner:who,rot:0});ctx.globalAlpha=1;}}
}
function render(t){
 ctx.save();
 if(G.shake>0.2){ctx.translate(rand(-G.shake,G.shake),rand(-G.shake,G.shake));G.shake*=0.86;}
 drawIce(t);
 /* trail of the moving stone */
 if(G.moving&&G.moving.trail.length>1){ctx.beginPath();
  G.moving.trail.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
  ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=3;ctx.stroke();}
 drawAim();
 for(const s of G.stones)if(s.alive)drawStone(s);
 for(const p of G.particles){ctx.globalAlpha=clamp(p.life*1.8,0,1);
  ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fillStyle=p.c;ctx.fill();}
 ctx.globalAlpha=1;drawStonesLeft();ctx.restore();
}
/* ---------- input ---------- */
function canvasPos(e){const r=cv.getBoundingClientRect();
 return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};}
cv.addEventListener('mousemove',e=>{G.mouse=canvasPos(e);
 if(G.phase==='aim'&&G.turn==='you')
  G.aim=clamp(Math.atan2(G.mouse.y-HACK.y,G.mouse.x-HACK.x),-0.42,0.42);});
function startCharge(){if(G.phase==='aim'&&G.turn==='you'&&!G.charging){
 G.charging=true;G.power=0;G.chargeDir=1;}}
function releaseThrow(){if(!G.charging)return;G.charging=false;
 if(G.phase==='aim'&&G.turn==='you'&&G.power>4)throwStone('you',G.aim,G.power,G.spin);
 G.power=0;}
cv.addEventListener('mousedown',startCharge);
window.addEventListener('mouseup',releaseThrow);
const tb=document.getElementById('throwBtn');
tb.addEventListener('mousedown',e=>{e.preventDefault();startCharge();});
tb.addEventListener('mouseup',releaseThrow);
function setSpin(v){G.spin=v;
 for(const[id,val]of[['spinL',-1],['spin0',0],['spinR',1]])
  document.getElementById(id).classList.toggle('on',val===v);}
document.getElementById('spinL').onclick=()=>setSpin(-1);
document.getElementById('spin0').onclick=()=>setSpin(0);
document.getElementById('spinR').onclick=()=>setSpin(1);
const keys={};
window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;
 if(e.key===' '){e.preventDefault();startCharge();}
 if(e.key.toLowerCase()==='a')setSpin(-1);
 if(e.key.toLowerCase()==='d')setSpin(1);
 if(e.key==='ArrowUp')G.aim=clamp(G.aim-0.008,-0.42,0.42);
 if(e.key==='ArrowDown')G.aim=clamp(G.aim+0.008,-0.42,0.42);});
window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;
 if(e.key===' ')releaseThrow();});
document.getElementById('startBtn').onclick=startMatch;
/* ---------- main loop ---------- */
let last=performance.now();
function frame(now){const dt=clamp((now-last)/1000,0,0.033)*(params.has('fast')?3:1);last=now;
 if(G.charging){G.power+=G.chargeDir*dt*62;
  if(G.power>=100){G.power=100;G.chargeDir=-1;}
  if(G.power<=0){G.power=0;G.chargeDir=1;}}
 G.sweeping=!!keys['s']&&G.phase==='slide'&&G.moving&&G.moving.owner==='you';
 if(!G.sweeping)G.sweepStamina=Math.min(1,G.sweepStamina+dt*0.25);
 if(G.phase==='aim'&&G.turn==='cpu'){G.aiTimer-=dt;if(G.aiTimer<=0)aiThrow();}
 if(G.phase==='slide'||G.stones.some(s=>s.alive&&Math.hypot(s.vx,s.vy)>0.5))stepPhysics(dt);
 for(const p of G.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=160*dt;p.life-=dt;}
 G.particles=G.particles.filter(p=>p.life>0);
 document.getElementById('powerFill').style.width=G.power+'%';
 document.getElementById('powerNum').textContent=Math.round(G.power)+'%';
 document.getElementById('sweepFill').style.width=(G.sweepStamina*100)+'%';
 render(now/1000);requestAnimationFrame(frame);}
updateHud();requestAnimationFrame(frame);
/* demo / screenshot mode: ?demo=1 auto-plays a scripted delivery */
if(params.has('demo')){startMatch();beginTurn();setSpin(1);
 setTimeout(()=>{throwStone('you',-0.03,46,1);keys['s']=true;
  setTimeout(()=>{keys['s']=false;},800);},400);}
window.__game=G;window.__throwStone=throwStone;window.__startMatch=startMatch;
