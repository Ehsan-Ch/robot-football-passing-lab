// Idealized team robots on a 9 m by 6 m pitch. Metres and seconds throughout.
export const FIELD = {width:9,height:6};
export const BALL = {kickSpeed:5.2,deceleration:.85};
export const PRESSURE = {
  ordinary:{name:'Ordinary pressure',speed:1.45,reaction:.22,radius:.19},
  intense:{name:'High pressure',speed:1.90,reaction:.16,radius:.19},
};
export const PRESETS = {
  press:{name:'Blocked short pass',ball:[1.5,3],targets:[[3,3],[4.3,4.9],[4.7,1.2]],defenders:[[2.5,3.03],[5.9,3.7],[5.9,.9]]},
  wing:{name:'Wide overload',ball:[2.2,1.3],targets:[[4.5,1.1],[5.6,3.0],[3.7,4.7]],defenders:[[3.5,1.15],[5,2.6],[6.4,4.9]]},
  open:{name:'Open midfield',ball:[1.4,3.0],targets:[[3.1,2.2],[5.2,3.0],[4.1,5.0]],defenders:[[6.6,1.0],[6.9,4.8],[5.9,4.1]]},
};

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

export function ballTime(metres) {
  const {kickSpeed:v,deceleration:a}=BALL;
  const remaining=v*v-2*a*metres;
  return remaining<0 ? null : 2*metres/(v+Math.sqrt(remaining));
}

export function ballPosition(start,target,time){
  const length=distance(start,target);
  const t=Math.min(Math.max(time,0),BALL.kickSpeed/BALL.deceleration);
  const progress=length?Math.min(1,(BALL.kickSpeed*t-.5*BALL.deceleration*t*t)/length):0;
  return start.map((v,i)=>v+(target[i]-v)*progress);
}

export function defenderTime(point,start,defender){
  const gap=distance(point,start)-defender.radius;
  return gap<=0?0:defender.reaction+gap/defender.speed;
}

export function evaluate(scene,target,defender){
  const length=distance(scene.ball,target);
  const arrival=ballTime(length);
  if(arrival===null)return {length,arrival:null,margin:-Infinity,intercept:null,success:false};
  // Use no more than 3 centimetres between samples, including both endpoints.
  const steps=Math.max(1,Math.ceil(length/.03));
  let margin=Infinity, intercept=null;
  for(let i=0;i<=steps;i++){
    const ratio=i/steps, point=scene.ball.map((v,k)=>v+(target[k]-v)*ratio);
    const time=ballTime(length*ratio);
    for(const [index,start] of scene.defenders.entries()){
      const gap=defenderTime(point,start,defender)-time;
      margin=Math.min(margin,gap);
      if(gap<=0&&!intercept)intercept={index,time,point};
    }
  }
  return {length,arrival,margin,intercept,success:intercept===null};
}

export function compare(scene,defender){
  const candidates=scene.targets.map((t,index)=>({...evaluate(scene,t,defender),index}));
  const nearest=candidates.reduce((best,c)=>c.length<best.length?c:best);
  const margin=candidates.reduce((best,c)=>c.margin>best.margin?c:best);
  return {candidates,nearest,margin};
}

export function generatedScene(seed){
  let state=seed>>>0;
  const uniform=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
  const range=(lo,hi)=>lo+(hi-lo)*uniform();
  return {
    ball:[range(.8,2.4),range(1.7,4.3)],
    targets:[[range(2.8,4.2),range(.7,2.0)],[range(3.6,5.7),range(2.5,3.5)],
             [range(4.2,6.7),range(4.0,5.4)]],
    defenders:Array.from({length:3},()=>[range(2.5,6.8),range(.6,5.4)]),
  };
}

export function benchmark(defender,count=180){
  const totals={nearest:0,margin:0,bothBlocked:0,changed:0,marginOnly:0,nearestOnly:0};
  for(let i=0;i<count;i++){
    const scene=generatedScene(2459+i*7919);
    const {nearest,margin}=compare(scene,defender);
    // Replay with a separately seeded variation that neither decision rule sees.
    const noise=generatedScene(16381+i*12097).ball;
    const speedScale=.78+.44*(noise[0]-.8)/1.6;
    const reactionOffset=.18*(noise[1]-1.7)/2.6-.09;
    const realized={...defender,speed:defender.speed*speedScale,
      reaction:defender.reaction+reactionOffset};
    const a=evaluate(scene,scene.targets[nearest.index],realized).success;
    const b=evaluate(scene,scene.targets[margin.index],realized).success;
    totals.nearest+=Number(a);totals.margin+=Number(b);
    totals.bothBlocked+=Number(!a&&!b);
    totals.marginOnly+=Number(!a&&b);totals.nearestOnly+=Number(a&&!b);
    totals.changed+=Number(nearest.index!==margin.index);
  }
  return {count,...totals};
}
