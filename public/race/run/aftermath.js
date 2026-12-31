// A separate stretch of road for the scrubber, driven by the actual race
// stepper. Three oncoming lorries approach at different times.
(function(root){
  function make(Race,path,rollover=false,slam=false){
    if(rollover){
      // The taxi is already stranded. Only starting positions are staged:
      // the truck impact and the rival's fate come from race.step.
      const zone={a:160,b:820,x:-3,right:-7};
      const cars=[
        {...Race.RIDES.taxi,id:0,x0:-2,s0:440,v0:0,ph:0,kind:'taxi'},
        {...Race.RIDES.rig,id:1,x:-3,x0:-3,v0:29,v:-29,off:343,zone:0,kind:'rig'}
      ];
      const race=Race.make({showcase:true,path:{...path,zones:[zone],cars},racers:[{name:'You'},{name:'Bo'}]});
      race.t=0;
      race.road.stop(race.cars[0],0);
      Object.assign(race.racers[0].P,{s:210,x:4,v:28});
      Object.assign(race.racers[1].P,slam?{s:262.5,x:3.23,v:51}:{s:302,x:3,v:51});
      return race;
    }
    const s=440,zone={a:s-220,b:s+400,x:-3,right:-1.5};
    const cars=[0,46,224].map((gap,id)=>({
      ...Race.RIDES.rig,kind:'rig',id,x:zone.x+[0,1.1,-.25][id],x0:zone.x,v:-26,v0:26,
      zone:0,off:zone.b-s-gap,sig:0
    }));
    const race=Race.make({showcase:true,path:{...path,zones:[zone],cars},racers:[{name:'You'}]});
    race.t=0;
    Object.assign(race.racers[0].P,{s:s-19,x:zone.x,v:68});
    return race;
  }
  if(typeof module!=='undefined')module.exports=make;else root.makeAftermath=make;
})(globalThis);
