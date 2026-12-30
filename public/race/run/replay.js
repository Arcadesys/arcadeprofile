// A deterministic demonstration with the current driver. No race state is advanced.
window.makeImpactReplay = function (env, root, view, opts) {

  root.replaceChildren();
  const bar=document.createElement('section');
  bar.id='replay'; bar.setAttribute('aria-label','Slow motion crash viewer');
  bar.innerHTML=`<button type="button" id="toggle">Pause</button>
    <select aria-label="Collision"><option value="wall">Barrier hit</option><option value="back">Front impact</option><option value="pile">Pileup</option><option value="after">Aftermath</option><option value="roll">Chain reaction</option><option value="drivers">Traffic drivers</option><option value="slam">Body slam</option></select>
    <label>Frame <output>0</output><input type="range" min="0" max="590" value="0" aria-label="Crash frame"></label>
    <a>Race menu</a>`;
  bar.querySelector('a').href = new URL('?race=run', location.href);
  root.append(bar);
  const button=bar.querySelector('button'),slider=bar.querySelector('input');
  const kind=bar.querySelector('select'),output=bar.querySelector('output');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active=!reduced, frame=active?0:24, last=0, lastPaint=0, rendered='';
  const original=view.race;
  function sample(){
    if(['after','roll','drivers','slam'].includes(kind.value)){
      const race=makeAftermath(RunRace,view.path,kind.value!=='after',kind.value==='slam');
      view.load(race,env.names());
      return {race,k:0};
    }
    if(view.race!==original)view.load(original,env.names());
    return view.example(kind.value);
  }
  if(new URLSearchParams(location.search).has('aftermath'))kind.value='after';
  if(new URLSearchParams(location.search).has('pileup'))kind.value='pile';
  if(new URLSearchParams(location.search).has('rollover'))kind.value='roll';
  if(new URLSearchParams(location.search).has('drivers'))kind.value='drivers';
  if(new URLSearchParams(location.search).has('slam'))kind.value='slam';
  let crash=sample();
  function play(on) {
    active=on;button.textContent=on?'Pause':'Play';
    last=0;
  }
  play(active);
  button.onclick=()=>play(!active);
  slider.oninput=()=>{play(false);frame=Number(slider.value);};
  kind.onchange=()=>{crash=sample();if(active)frame=0;};
  button.focus({preventScroll:true});
  return function render(t) {
    if(active && last) frame=(frame+Math.min(90,t-last)*.043)%620;
    last=t;
    crash.k=Math.min(590,Math.floor(frame));
    if(kind.value==='pile'||kind.value==='back') crash.k=crash.k<305?Math.round(crash.k*230/305):crash.k-75;
    const bounds=bar.getBoundingClientRect(),w=innerWidth,h=Math.max(1,Math.round(bounds.top));
    const key=[crash.k,kind.value,w,h].join('/');
    if(rendered===key && t-lastPaint<500)return;
    lastPaint=t;
    rendered=key;
    slider.value=String(Math.min(590,Math.floor(frame)));output.textContent=slider.value;
    const box={x:0,y:0,w,h,H:innerHeight};
    if(['after','roll','drivers','slam'].includes(kind.value)){
      // Stay at the crash site after the driver returns to the race.
      const roll=kind.value!=='after';
      // Ramp down before the hit and linger as the taxi crosses lanes.
      const tick=kind.value==='slam'?Math.round(crash.k<75?crash.k*1.6:120+(crash.k-75)*.76):roll?Math.round(crash.k<70?crash.k*1.5:105+(crash.k-70)*.54):crash.k*2;
      if(tick<crash.race.tick)crash=sample();
      const race=crash.race,elapsed=tick-race.tick;
      while(race.tick<tick){
        race.step([{st:0}]);
        for(const e of race.events.splice(0))if(tick-e.tick<10)view.event(e);
      }
      box.roadside=434+7*Math.min(1,tick/215)+3*Math.max(0,Math.min(1,(tick-850)/120));
      if(roll){box.roadside=440;if(kind.value==='slam')box.slam=tick+1;else if(kind.value==='drivers')box.drivers=tick+1;else box.roll=tick+1;}
      view.draw([{id:0,box}],Math.min(.1,elapsed/120),race.t);
    }else view.drawReplay(crash,box);
  };
};
