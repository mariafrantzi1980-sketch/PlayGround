const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');
const mapCanvas=document.getElementById('map'), mctx=mapCanvas.getContext('2d');
let W,H,dpr=1,started=false,paused=false,last=0,t=0;
const keys={}, mouse={x:0,y:0,down:false};
const world={w:2600,h:2600};
const player={x:1300,y:1700,a:0,vx:0,vy:0,hp:100,armor:100,cash:2500,wanted:0,inCar:false,shots:0};
let car=null; let camera={x:0,y:0};
const missions=[{x:1860,y:700,r:45,label:'Reach the yellow marker'},{x:520,y:620,r:45,label:'Lose the heat and reach the docks'}];
let mission=0, bullets=[], pedestrians=[], particles=[], enemies=[];

function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',resize);resize();

function rand(a,b){return a+Math.random*(b-a)}
for(let i=0;i<55;i++) pedestrians.push({x:rand(150,2450),y:rand(150,2450),a:rand(0,6.28),speed:rand(.35,.8),color:['#f28b82','#66c7d9','#e6c06c','#ad82d8','#82d38a'][i%5]});
for(let i=0;i<16;i++) enemies.push({x:rand(200,2400),y:rand(200,2400),hp:100,cooldown:rand(0,120),a:0});

car={x:1380,y:1700,a:0,spd:0,color:'#e9b832'};

addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key==='Escape'&&started)togglePause();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
canvas.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;document.getElementById('crosshair').style.left=(e.clientX-9)+'px';document.getElementById('crosshair').style.top=(e.clientY-9)+'px'});
canvas.addEventListener('mousedown',()=>{mouse.down=true;if(started&&!paused)shoot()}); canvas.addEventListener('mouseup',()=>mouse.down=false);
canvas.addEventListener('contextmenu',e=>e.preventDefault());

const stick=document.getElementById('stick'), stickDot=stick.querySelector('i'); let stickV={x:0,y:0},stickId=null;
stick.addEventListener('pointerdown',e=>{stickId=e.pointerId;stick.setPointerCapture(e.pointerId);updateStick(e)}); stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)updateStick(e)}); stick.addEventListener('pointerup',()=>{stickId=null;stickV={x:0,y:0};stickDot.style.transform=''});
function updateStick(e){const r=stick.getBoundingRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;if(l<50){dx=dx*l/50;dy=dy*l/50}else if(l>50){dx*=1;dy*=1}stickV={x:dx,y:dy};stickDot.style.transform=`translate(${dx*29}px,${dy*29}px)`}
document.getElementById('actionButton').addEventListener('pointerdown',()=>{if(player.inCar)exitCar();else enterCar()});

document.getElementById('startButton').onclick=()=>{document.getElementById('startScreen').style.display='none';started=true;last=performance.now();requestAnimationFrame(loop)};
document.getElementById('resumeButton').onclick=togglePause;
function togglePause(){paused=!paused;document.getElementById('pauseScreen').style.display=paused?'flex':'none';if(!paused){last=performance.now();requestAnimationFrame(loop)}}

function enterCar(){if(Math.hypot(player.x-car.x,player.y-car.y)<90){player.inCar=true;document.getElementById('speedometer').style.display='block';document.getElementById('crosshair').style.display='none'}}
function exitCar(){player.inCar=false;player.x=car.x+Math.sin(car.a)*55;player.y=car.y-Math.cos(car.a)*55;document.getElementById('speedometer').style.display='none'}

function shoot(){const sx=player.inCar?car.x:player.x, sy=player.inCar?car.y:player.y; let a;if(mouse.down){a=Math.atan2(mouse.y-H/2,mouse.x-W/2)+camera.a}else a=player.a;bullets.push({x:sx,y:sy,vx:Math.cos(a)*780,vy:Math.sin(a)*780,life:1});player.wanted=Math.min(5,player.wanted+.35);player.shots++;for(let i=0;i<4;i++)particles.push({x:sx,y:sy,vx:rand(-90,90),vy:rand(-90,90),life:rand(.2,.5),color:'#ffd36a'})}

function update(dt){if(!started||paused)return;t+=dt; const step=Math.min(dt,.033);
  if(player.inCar){
    let throttle=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)+(-stickV.y);
    if(throttle>0.1)car.spd+=throttle*520*step; else if(throttle<-0.1)car.spd+=throttle*380*step; else car.spd*=Math.pow(.96,step*60);
    car.spd=Math.max(-220,Math.min(520,car.spd));
    let steer=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stickV.x;
    car.a+=steer*car.spd/520*2.2*step;
    car.x+=Math.cos(car.a)*car.spd*step;car.y+=Math.sin(car.a)*car.spd*step;
    car.x=Math.max(35,Math.min(world.w-35,car.x));car.y=Math.max(35,Math.min(world.h-35,car.y));player.x=car.x;player.y=car.y;
    document.getElementById('speed').textContent=Math.round(Math.abs(car.spd)*.28);
  }else{
    let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stickV.x;
    let dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+stickV.y;
    let l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;player.vx=dx*190;player.vy=dy*190;
    player.x+=player.vx*step;player.y+=player.vy*step;
    player.x=Math.max(20,Math.min(world.w-20,player.x));player.y=Math.max(20,Math.min(world.h-20,player.y));
    if(dx||dy)player.a=Math.atan2(dy,dx);
  }
  for(const p of pedestrians){p.a+=rand(-.02,.02);p.x+=Math.cos(p.a)*p.speed*step*30;p.y+=Math.sin(p.a)*p.speed*step*30;if(p.x<100||p.x>2500||p.y<100||p.y>2500)p.a+=Math.PI}
  bullets=bullets.filter(b=>b.life>0);for(const b of bullets){b.x+=b.vx*step;b.y+=b.vy*step;b.life-=step;for(const e of enemies){if(e.hp>0&&Math.hypot(b.x-e.x,b.y-e.y)<22){e.hp-=50;b.life=0;particles.push({x:e.x,y:e.y,vx:0,vy:0,life:.5,color:'#f44'})}}}
  particles=particles.filter(p=>p.life>0);for(const p of particles){p.x+=p.vx*step;p.y+=p.vy*step;p.life-=step}
  if(player.wanted>0)player.wanted=Math.max(0,player.wanted-step*.018);
  const goal=missions[mission];if(Math.hypot(player.x-goal.x,player.y-goal.y)<goal.r){mission++;if(mission>=missions.length){mission=0;player.cash+=5000;player.wanted=0}else player.cash+=2000} 
  document.getElementById('missionText').textContent=missions[mission].label;document.getElementById('cash').textContent='$'+String(Math.floor(player.cash)).padStart(6,'0');
  document.querySelectorAll('#wanted span').forEach((el,i)=>el.classList.toggle('active',i<Math.ceil(player.wanted)));
  document.getElementById('healthBar').style.width=player.hp+'%';document.getElementById('armorBar').style.width=player.armor+'%';
}

function worldToScreen(x,y){return{x:x-camera.x,y:y-camera.y}}
function draw(){ctx.clearRect(0,0,W,H);camera.x=player.inCar?car.x-W/2:player.x-W/2;camera.y=player.inCar?car.y-H/2:player.y-H/2;camera.x=Math.max(0,Math.min(world.w-W,camera.x));camera.y=Math.max(0,Math.min(world.h-H,camera.y));
  ctx.save();ctx.translate(-camera.x,-camera.y);
  ctx.fillStyle='#27352f';ctx.fillRect(0,0,world.w,world.h);
  ctx.fillStyle='#d9cfaa';for(let y=120;y<world.h;y+=360)for(let x=120;x<world.w;x+=360){ctx.fillRect(x,y,238,238)}
  ctx.fillStyle='#21272b';for(let x=358;x<world.w;x+=360){ctx.fillRect(x,0,82,world.h)}for(let y=358;y<world.h;y+=360){ctx.fillRect(0,y,82,world.w)}
  ctx.strokeStyle='#c8b95c';ctx.lineWidth=3;ctx.setLineDash([20,18]);for(let x=398;x<world.w;x+=360){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,world.h);ctx.stroke()}for(let y=398;y<world.h;y+=360){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(world.w,y);ctx.stroke()}ctx.setLineDash([]);
  ctx.fillStyle='#17221d';for(let y=145;y<world.h;y+=360)for(let x=145;x<world.w;x+=360){ctx.fillRect(x,y,188,188);ctx.fillStyle='#1d3027';ctx.fillRect(x+18,y+18,152,152);ctx.fillStyle='#17221d'}
  // Buildings and neon details
  ctx.fillStyle='#101820';for(let y=145;y<world.h;y+=720)for(let x=145;x<world.w;x+=720){ctx.fillRect(x+12,y+12,164,164);ctx.fillStyle='#263746';ctx.fillRect(x+20,y+20,148,148);ctx.fillStyle='#101820'}
  const goal=missions[mission];ctx.save();ctx.translate(goal.x,goal.y);ctx.strokeStyle='#ffe02e';ctx.lineWidth=7;ctx.beginPath();ctx.arc(0,0,goal.r+Math.sin(t*4)*5,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#ffe02e33';ctx.beginPath();ctx.arc(0,0,goal.r,0,Math.PI*2);ctx.fill();ctx.restore();
  for(const p of pedestrians){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(0,0,8,0,6.28);ctx.fill();ctx.fillStyle='#5b3b32';ctx.fillRect(-6,-14,12,7);ctx.restore()}
  for(const e of enemies){if(e.hp<=0)continue;ctx.fillStyle='#8c3e52';ctx.beginPath();ctx.arc(e.x,e.y,13,0,6.28);ctx.fill();ctx.strokeStyle='#d87';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.a)*18,e.y+Math.sin(e.a)*18);ctx.stroke()}
  for(const b of bullets){ctx.fillStyle='#fff5b0';ctx.beginPath();ctx.arc(b.x,b.y,3,0,6.28);ctx.fill()}
  for(const p of particles){ctx.globalAlpha=Math.max(0,p.life*2);ctx.fillStyle=p.color;ctx.fillRect(p.x-3,p.y-3,6,6)}ctx.globalAlpha=1;
  if(!player.inCar){ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.a);ctx.fillStyle='#d7c2a5';ctx.beginPath();ctx.arc(0,0,12,0,6.28);ctx.fill();ctx.fillStyle='#ef4775';ctx.fillRect(-10,-10,20,7);ctx.fillStyle='#262626';ctx.fillRect(8,-3,18,5);ctx.restore()}else{ctx.save();ctx.translate(car.x,car.y);ctx.rotate(car.a);ctx.fillStyle='#111';ctx.fillRect(-25,-18,12,36);ctx.fillRect(13,-18,12,36);ctx.fillStyle=car.color;ctx.beginPath();ctx.moveTo(-28,-17);ctx.lineTo(18,-17);ctx.lineTo(28,-9);ctx.lineTo(28,9);ctx.lineTo(18,17);ctx.lineTo(-28,17);ctx.closePath();ctx.fill();ctx.fillStyle='#b6d2d8';ctx.fillRect(-8,-14,17,28);ctx.fillStyle='#fff';ctx.fillRect(20,-12,5,6);ctx.fillRect(20,6,5,6);ctx.restore()}
  ctx.restore();
  const shade=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.25,W/2,H/2,Math.max(W,H)*.72);shade.addColorStop(.55,'#0000');shade.addColorStop(1,'#02040a99');ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
  drawMap();
}

function drawMap(){const cw=mapCanvas.width,ch=mapCanvas.height;mctx.clearRect(0,0,cw,ch);mctx.fillStyle='#18262b';mctx.fillRect(0,0,cw,ch);mctx.strokeStyle='#40505a';mctx.lineWidth=10;for(let x=40;x<cw;x+=65){mctx.beginPath();mctx.moveTo(x,0);mctx.lineTo(x,cw);mctx.stroke()}for(let y=40;y<ch;y+=65){mctx.beginPath();mctx.moveTo(0,y);mctx.lineTo(cw,y);mctx.stroke()}const px=player.inCar?car.x:player.x,py=player.inCar?car.y:player.y;const sx=cw/world.w,sy=ch/world.h;const goal=missions[mission];mctx.fillStyle='#ffe02e';mctx.beginPath();mctx.arc(goal.x*sx,goal.y*sy,7,0,6.28);mctx.fill();mctx.fillStyle='#58caff';mctx.beginPath();mctx.arc(px*sx,py*sy,5,0,6.28);mctx.fill()}

function loop(now){const dt=(now-last)/1000||0;last=now;update(dt);draw();if(started&&!paused)requestAnimationFrame(loop)}
// Render initial scene behind splash
draw();
