import {FIELD,BALL,PRESSURE,PRESETS,ballPosition,compare,benchmark} from './passing.mjs';

const $=id=>document.getElementById(id);
const c=$('pitch'),ctx=c.getContext('2d');
const names=['A','B','C'];
const fmt=n=>n.toFixed(2);
for(const [id,values] of [['scene',PRESETS],['pressure',PRESSURE]]){
  $(id).innerHTML=Object.entries(values).map(([key,v])=>'<option value="'+key+'">'+v.name+'</option>').join('');
}
let scene,defender,result,pick,elapsed=0,end=0,running=false,frameId=null,prior=null;
const cache=new Map();
function draw(){
  const ratio=window.devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;
  const width=Math.round(w*ratio),height=Math.round(h*ratio);
  if(c.width!==width||c.height!==height){c.width=width;c.height=height;}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
  const scale=Math.min((w-26)/FIELD.width,(h-26)/FIELD.height);
  const offsetX=(w-FIELD.width*scale)/2,offsetY=(h-FIELD.height*scale)/2;
  const point=([x,y])=>[offsetX+x*scale,offsetY+y*scale];
  const line=(a,b,color,width=1)=>{
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...point(a));ctx.lineTo(...point(b));ctx.stroke();
  };
  const circle=(p,r,color)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(...point(p),r,0,Math.PI*2);ctx.fill();
  };
  ctx.fillStyle='#195144';ctx.fillRect(offsetX,offsetY,FIELD.width*scale,FIELD.height*scale);
  ctx.strokeStyle='#b2d8c8';ctx.lineWidth=1;ctx.strokeRect(offsetX,offsetY,FIELD.width*scale,FIELD.height*scale);
  line([4.5,0],[4.5,6],'#b2d8c8');
  ctx.beginPath();ctx.arc(...point([4.5,3]),.65*scale,0,Math.PI*2);ctx.stroke();
  ctx.setLineDash([5,5]);
  scene.targets.forEach((target,i)=>line(scene.ball,target,i===pick.index?'#e6ffe7':'#82ae9e',i===pick.index?2.5:1));
  ctx.setLineDash([]);
  const strike=pick.intercept;
  const target=scene.targets[pick.index];
  scene.defenders.forEach((p,i)=>{
    circle(p,9,'#d58c62');
    if(strike?.index!==i||elapsed<=defender.reaction)return;
    const d=Math.hypot(strike.point[0]-p[0],strike.point[1]-p[1]);
    const move=d?Math.min(Math.max(0,d-defender.radius),defender.speed*(elapsed-defender.reaction))/d:0;
    circle(p.map((v,k)=>v+(strike.point[k]-v)*move),9,'#ffab85');
  });
  circle(scene.ball,10,'#5faed7');
  scene.targets.forEach((p,i)=>{
    circle(p,11,i===pick.index?'#ade8ff':'#5faed7');
    const [x,y]=point(p);ctx.fillStyle='#153247';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText(names[i],x,y+4);
  });
  ctx.textAlign='left';
  if(strike)circle(strike.point,4,'#ffab85');
  circle(ballPosition(scene.ball,target,elapsed),5,'#fff');
  $('clock').textContent='Time '+fmt(elapsed)+' / '+fmt(end)+' s'+(elapsed>=end?' · Replay complete':'');
  $('seek').value=elapsed;
}
function run(value){
  running=value;prior=null;$('play').textContent=value?'Pause':'Play';
  if(frameId!==null){cancelAnimationFrame(frameId);frameId=null;}
  if(value)frameId=requestAnimationFrame(frame);
}
function frame(now){
  frameId=null;
  if(!running)return;
  if(prior!==null)elapsed=Math.min(end,elapsed+Math.min(.1,(now-prior)/1000)*.5);
  prior=now;draw();
  if(elapsed>=end)run(false);else frameId=requestAnimationFrame(frame);
}
const verdict=p=>p.success?'Pass reaches teammate':p.intercept?'Pass intercepted':'Ball stops short';
function update(){
  run(false);elapsed=0;
  scene=PRESETS[$('scene').value];defender=PRESSURE[$('pressure').value];
  result=compare(scene,defender);pick=result[$('policy').value];
  end=pick.intercept?.time??pick.arrival??BALL.kickSpeed/BALL.deceleration;
  $('seek').max=end;
  $('outcome').textContent=verdict(pick);$('outcome').className=pick.success?'good':'bad';
  $('decision').textContent='Receiver '+names[pick.index]+' · '+fmt(pick.length)+' m pass · '+fmt(pick.margin)+' s minimum margin.';
  $('lanes').innerHTML=result.candidates.map(p=>'<tr class="'+(p.index===pick.index?'selected':'')+'"><th scope="row">'+names[p.index]+'</th><td>'+fmt(p.length)+' m</td><td>'+fmt(p.margin)+' s</td><td>'+verdict(p)+'</td></tr>').join('');
  const key=$('pressure').value;
  if(!cache.has(key))cache.set(key,benchmark(defender));
  const b=cache.get(key);
  $('bench').textContent='Nearest teammate completed '+b.nearest+' / '+b.count+' passes. Largest margin completed '+b.margin+' / '+b.count+'.';
  $('pair').textContent='Largest margin alone succeeded in '+b.marginOnly+' scenarios. Nearest alone succeeded in '+b.nearestOnly+'. Both rules failed in '+b.bothBlocked+'.';
  draw();
}
for(const id of ['scene','pressure','policy'])$(id).onchange=update;
$('play').onclick=()=>{if(!running&&elapsed>=end)elapsed=0;run(!running);draw();};
$('reset').onclick=()=>{run(false);elapsed=0;draw();};
$('seek').oninput=()=>{
  run(false);
  const position=Number($('seek').value);
  elapsed=end-position<1e-9?end:position;
  draw();
};
$('export').onclick=()=>{
  const lines=['situation,pressure,policy,receiver,distance_m,uninterrupted_arrival_s,min_margin_s,interception_s,completed',
    ...result.candidates.map(p=>[$('scene').value,$('pressure').value,$('policy').value,names[p.index],p.length,p.arrival??'',p.margin,p.intercept?.time??'',p.success].join(','))];
  const url=URL.createObjectURL(new Blob([lines.join('\n')+'\n'],{type:'text/csv'}));
  const a=document.createElement('a');a.href=url;a.download='robot-football-passes.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
update();
new ResizeObserver(draw).observe(c);
