// Seat anchors are in vehicle-local metres, with the nose facing -Z.
(function(root){
  const Crash=typeof module==='undefined'?root.CrashSim:require('./crash.js');
  const seats={
    rig:[-.32,1.55,-3.33],truck:[-.27,1.21,-3.06],
    taxi:[-.24,.87,-.12],van:[-.22,1.02,-1.39],weaver:[0,.68,.02],
    cone:[-.24,1.19,-1.78],bus:[-.35,2.47,-4.55],wagon:[-.12,1.11,-2.39],duck:[0,1.05,-1.87]
  };
  function make(race,roadAt){
    const flying=new Map();
    function eject(car,speed,incoming){
      if(car.scrap || car.ejected || speed<12 || !seats[car.kind])return;
      const [dx,y,z]=seats[car.kind],dir=car.kind==='rig'?-1:1;
      const x=car.x+dir*dx,s=car.s-dir*z,hw=roadAt(race.p,s,{}).hw;
      const side=-(car.motion?.side||dir),power=Math.min(1,speed/32);
      const w={kind:'driver',n:[side,0],closing:speed};
      const seed=race.seed*197+car.id*337+race.tick;
      const c={w,x,s,v:speed,k:0,T:0,seed,traffic:true};
      const boxes=[-1,1].map(d=>({x:d*(hw+.6)-x,y:5,z:0,hx:.5,hy:5,hz:65,c:1,s:0}));
      const sc={...w,v:speed,vf:0,mid:-x,hw,boxes,driver:{dir,y,
        velocity:[side*(3.8+power*2),10+power*5+(incoming?1:0),
          car.motion.dir*(incoming?speed*.39:speed*.25)]}};
      c.b=Crash.begin(sc,Crash.launches(seed,1)[0],{record:1,T:4.6});
      c.rec=c.b.rec;
      car.ejected=true;
      flying.set(car.id,c);
    }
    // Sweep the head, chest and pelvis across the moving kart's top.
    // A hand brushing the wheel or a driver lying on the road is harmless.
    function landing(c,id,onHit){
      const f=c.rec.at(-1),prev=c.rec.at(-2);
      if(!prev || c.k<c.cooldown || c.k>340)return;
      for(let j=0;j<9;j+=3){
        const top=j===0?1.79:1.67,dy=prev[j+1]-f[j+1];
        if(dy*120<7 || prev[j+1]<top || f[j+1]>top)continue;
        const u=(prev[j+1]-top)/dy;
        for(const racer of race.racers){
          if(racer.state!=='run' || racer.safe>0)continue;
          const p=racer.P,cos=Math.cos(p.h),sin=Math.sin(p.h);
          const x=c.x+prev[j]+u*(f[j]-prev[j])-p.x-u*(p.v*sin+p.kick)/120;
          const z=c.s+prev[j+2]+u*(f[j+2]-prev[j+2])-p.s-u*p.v*cos/120;
          const lateral=x*cos-z*sin;
          if(Math.abs(lateral)>.91 || Math.abs(z*cos+x*sin)>1.55)continue;
          const side=Math.sign(lateral)||1;
          c.b.rebound(j/3,side,dy*120,p.v);
          c.cooldown=c.k+42;
          c.until=c.k+210;
          onHit(c,id,racer,-side,dy*120);
          return;
        }
      }
    }
    function step(onHit){
      for(const [id,c] of flying){
        c.k++;
        // Advance only the ragdoll. It has no kart, scoring or race clock.
        if(!c.b.done && c.k<=(c.until||336)){
          c.b.fuel=.95-c.b.t;
          for(let i=0;i<4;i++)c.b.tick(0);
          c.T=c.b.t;
          if(onHit)landing(c,id,onHit);
        }
        if(c.k>Math.max(396,(c.until||0)+25))flying.delete(id);
      }
    }
    return {flying,eject,step};
  }
  const api={make,seats};
  if(typeof module==='undefined')root.TrafficDriver=api;else module.exports=api;
})(globalThis);
