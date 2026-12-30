// Shared contact envelope in simulation seconds. Only asphalt contacts of
// the head, chest or hips flatten the whole character against the road.
(function(root){
  function squash(c) {
    let load=0;
    for(const hit of c.b?.eps||[]) {
      if(hit.o!==0 || hit.i>2 || hit.t>c.T)continue;
      const age=c.T-hit.t;
      if(age>.18)continue;
      const strength=Math.min(1,Math.max(0,(hit.peak-2)/10));
      load=Math.max(load,strength*Math.min(1,.28+age/.022)*Math.exp(-Math.max(0,age-.036)*27));
    }
    return load;
  }
  function phase(c,short) {
    if(c.example && c.pile)return (c.k-44)/128;
    if(c.example)return (c.k-(c.w.kind==='wall'?119:44))/190;
    if(short)return c.k/120;
    if(c.pile)return Math.max(c.k/155,Math.min(1,(c.T||0)/.27));
    // A low flight needs the tracking camera sooner than a high arc.
    return Math.max(c.k/232.8,Math.min(1,(c.T||0)/.42));
  }
  function pace(c) {
    if(c?.pile && !c.away)return .46;
    if(!c||c.away||!c.rec||c.k<105)return 1;
    const t=c.T||0;
    let rate=.54+.34*Math.min(1,Math.max(0,(t-1.3)/.8));
    for(const e of c.b.eps)if(e.o===0 && e.i<3 && e.peak>4) {
      const age=t-e.t;
      if(age>-.1 && age<.42)rate=Math.min(rate,.42+.32*Math.min(1,Math.abs(age)/.42));
    }
    return rate;
  }
  // A private recorded throw for the scrubber, using the same constraints,
  // tyre separation and road response as the race.
  function record(c,hw) {
    const boxes=[-1,1].map(d=>({x:d*(hw+.5)-c.x,y:6,z:50,hx:.5,hy:6,hz:100,c:1,s:0}));
    if(c.targets)boxes.push(...c.targets);
    c.boxes=boxes;
    const sc={...c.w,v:c.v,vx:0,vf:c.w.vf||0,boxes,bank:0,mid:-c.x,hw,lift:7};
    const b=root.CrashSim.begin(sc,root.CrashSim.launches(c.seed,1)[0],{record:1,T:2.8});
    while(!b.done){b.fuel=1.24-b.t;b.tick(0)}
    c.b=b;c.rec=b.rec;
    return c;
  }
  root.RunLanding={squash,phase,pace,record};
})(typeof window==='undefined'?globalThis:window);
