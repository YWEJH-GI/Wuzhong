import { gate, canteens, cherryTrees, gardenEdges, trees, trackBench } from "./paths";

// Reference IDs refer to 图片索引.csv in the school memoir library.
export function createOutdoorDetails({ landmark, group, box, rod, quad, panel }) {
  const { sin, cos, PI } = Math;
  let seed = 1978;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const tau=PI*2;
  const dark="324447", steel="7b8994", brass="e4b563";
  function oval(x,y,z,a,b,c,col,n=10,steps=6) {
    const point = (i,j) => {
      const u=i*tau/n, v=(j/steps-.5)*PI;
      return [x+a*cos(v)*cos(u), y+b*cos(v)*sin(u), z+c*sin(v)];
    };
    for(let i=0;i<n;i++) for(let j=0;j<steps;j++)
      quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),col);
  }

  // IMG037 / 053 / 060. Keep the gate's central pedestrian lane clear.
  landmark("eastGate",262,-114,.17,24,()=>{
    box(2.05,0,10.67,.28,10.27,2.69,"483527",1);
    panel("eastPlaque",2.21,0,10.67,10.05,2.46,1,5);
    for (const y of [-9.5,-3.88,3.88,9.5]) {
      const x=.06, h=Math.abs(y)>6?5.83:7.56;
      rod([x,y,h+.68],[x,y,h+2.19],.038,brass);
      oval(x,y,h,.79,.86,.72,"c62725",16,9);
      for(let j=0;j<12;j++) {
        const u=tau*j/12;
        for(let k=0;k<6;k++){
          const p=t=>[x+.793*cos(u)*cos(t),y+.863*sin(u)*cos(t),h+.72*sin(t)];
          rod(p(-1.26+.42*k),p(-.84+.42*k),.013,"e8833e",0,5);
        }
      }
      for(const s of [-1,1]) rod([x,y,h+s*.62],[x,y,h+s*.77],.29,brass,0,12);
      for(let i=-2;i<=2;i++) rod([x,y+i*.045,h-.74],[x,y+i*.071,h-1.22],.035,i%2?"db3623":brass);
    }
    for(const s of [-1,1]){
      panel("gateBoard",1.01,s*17.7,3.9,9.14,2.18,1,5);
      for(let j=0;j<=12;j++){
        const x=6.4+j*.53, y=s*11.8;
        box(x,y,.58,.068,.078,1.15,j%3===0?"e9ac33":dark,6);
        if(j%3===0) box(x,y,.032,.13,.49,.07,dark);
      }
      for(const z of [.16,1.13]) box(9.6,s*11.8,z,6.45,.085,.084,dark,6);
    }
    for(let i=0;i<9;i++){
      const y=-6+i*.413;
      box(.8,y,.98,.115,.1,1.88,steel,6);
      for(const z of [.46,1.03]){
        rod([.78,y,z],[.78,y+.413,z+.5],.037,dark,6);
        rod([.82,y,z+.5],[.82,y+.413,z],.037,steel,6);
      }
      rod([.68,y,.15],[.91,y,.15],.148,"212d30");
    }
    const x=gate.x-262,y=gate.y+114;
    rod([x,y,.02],[x,y,3.64],.064,"d4d4c8",6);
    const parasol=(r,i,h)=>[x+r*cos(i*PI/6),y+r*sin(i*PI/6),h];
    for(let i=0;i<12;i++){
      const p=parasol(2.3,i,2.65),q=parasol(2.3,i+1,2.65);
      quad([x,y,3.59],p,q,[x,y,3.59],i%2?"bc2031":"d72d39");
      quad(p,q,parasol(2.3,i+1,2.5),parasol(2.3,i,2.5),"9e2026");
      rod([x,y,3.51],p,.022,"8e5046");
    }
    box(x+.25,y,1, .92,2.1,.09,"b99974",1);
    for(const u of [-.12,.64]) for(const v of [-.94,.94]) box(x+u,y+v,.5,.063,.062,1,dark,6);
    box(x+.39,y+.35,1.072,.52,.7,.046,"fffce5",0,.15);
    rod([x+.35,y+.12,1.11],[x+.5,y+.53,1.11],.025,dark);
    rod([x+.24,y-.59,1.05],[x+.24,y-.59,1.46],.102,"b1c9cb",6,12);
  });

  // IMG160 / 163 and the breakfast recollections. The original canteen footprints are retained.
  for (const cy of canteens) landmark("breakfast"+cy,-198,cy,.08,15,()=>{
    for (const y of [-8,-4,0,4,8]) {
      box(.3,y,3.45,.15,3.69,4.97,"203639");
      for(const s of [-1,1]) {
        box(.405,y+s*.91,2.88,.05,1.67,3.65,"4b6366",8);
        box(.444,y+s*.91,2.29,.062,1.69,.18,"af4232");
        box(.449,y+s*.91,1.26,.076,1.69,.56,"82888a",6);
        box(.487,y+s*.17,2.63,.063,.049,.91,"ccd1cb",6);
      }
      box(.43,y,5.29,.07,3.59,.84,"678082",8);
      for(const u of [-1.87,0,1.87])box(.464,y+u,3.45,.06,.082,4.88,dark,6);
      box(.47,y,4.77,.06,3.73,.1,dark,6);
      box(.3,y,6.21,1.78,3.99,.15,"d8d7c8");
      box(.91,y,6.09,.19,2.6,.065,"fdf7e5",4);
    }
    box(.88,7.2,2.45,.17,2.22,3.06,dark,6);
    panel("foodBoard",.98,7.2,2.45,2.07,2.89,1,5);
    for(const s of [-1,1]){
      for(const dy of [6.31,8.09])box(.88,dy,.55,.1,.095,1.09,dark);
      const y=10.5*s;
      rod([2.4,y,0],[2.4,y,.79],.56,"9d6451",0,12,.81);
      for(let i=0;i<12;i++)oval(2.4+.52*cos(i*2.4),y+.52*sin(i*2.4),.96+random()*.39,.32,.33,.47,i%2?"437144":"638143",6,4);
      for(let i=0;i<8;i++)box(5.8,s*(1.5+i*2.71),.044,7.4,.102,.013,"ede6d4");
    }
  });

  // IMG153 / 834. A trackside bench with sports bags, drinking bottles and relay batons.
  landmark("trackBench",trackBench.x,trackBench.y,.18,5,()=>{
    for(let i=0;i<5;i++){
      box((i-2)*.183,0,.632,.157,5.6,.093,"aa6341",1);
      if(i<3)box(.428,0,.92+.194*i,.093,5.6,.155,"ac6e46",1);
    }
    for(const y of [-2.53,0,2.53]){
      box(.422,y,.73,.081,.095,1.4,dark,6);
      box(-.33,y,.3,.081,.095,.6,dark,6);
      box(.06,y,.544,.96,.097,.082,dark,6);
    }
    for(const y of [-2.2,1.86]){
      box(0,y,.98,.72,.91,.59,y<0?"284057":"993e26",0,.1);
      rod([-.2,y,1.24],[.17,y,1.24],.06,"252628");
      box(-.37,y,.99,.12,.8,.29,"354957");
    }
    for(let i=0;i<4;i++){
      const y=-1.32+i*.46;
      rod([.02,y,.68],[.02,y,1.18],.117,i%2?"548fb6":"a9c9c7",6,10);
      rod([.02,y,1.18],[.02,y,1.26],.074,i%2?"fafcf4":"e67737");
      rod([-.33+.14*i,.75,.74],[-.28+.14*i,1.22,.74],.056,i%2?"f5b34e":"e34d2f");
    }
  });
  // IMG045 / 103 / 835. Keep the blossom pair by the entrance and the gold trees along the road.
  function tree(isCherry) {
    const bark = isCherry ? "5f4234" : "756855";
    const height=isCherry?4.2:6.2;
    rod([0,0,0],[0,0,1.4],.29,isCherry?bark:"eeeadf",0,9,.23);
    rod([0,0,1.4],[.12,0,height],.23,bark,0,9,.14);
    const colors = isCherry ? ["ffdad7","edb4c5","fff2de","e9b6aa"] : ["ffbc29","dfa638","c87a25","f7d74a"];
    for(let j=0;j<10;j++) {
      const a=j*2.4, r=isCherry?2.3+1.2*random():1.4+random();
      const p=[r*cos(a),r*sin(a),height-1+j*.32];
      rod([.1,0,1.8+j*.23],p,.116,bark,0,7,.035);
      for(let k=0;k<4;k++){
        const u=a-1.8+k*1.17;
        const q=[p[0]+.96*cos(u),p[1]+.96*sin(u),p[2]+random()*1.36];
        rod(p,q,.045,bark,0,5,.014);
        if(!isCherry)oval(...q,.96,.89,1.32,colors[(j+k)%4],6,4);
        for(let i=0;i<(isCherry?32:8);i++){
          const x=q[0]+random()*1.82-.91, y=q[1]+random()*1.82-.91, z=q[2]+random()*1.5-.75;
          const t=i*2.4, w=(isCherry?.085:.23)+random()*.11;
          const dx=w*cos(t),dy=w*sin(t);
          quad([x-dx,y-dy,z],[x+dy,y-dx,z+w],[x+dx,y+dy,z],[x-dy,y+dx,z-w*.6],colors[i%4]);
        }
      }
    }
    for(let i=0;i<310;i++){
      const d=3.6*random(), a=random()*tau, x=d*sin(a), y=d*cos(a);
      const z=.027+.008*random();
      const r=isCherry?.052:.096;
      quad([x-r,y,z],[x,y+r,z+.005],[x+1.36*r,y,z],[x,y-r,z+.015],colors[i%4]);
    }
  }
  for (const [x,y] of cherryTrees) landmark("cherry"+y,x,y,.16,12,()=>tree(true));
  for (const x of gardenEdges) for (const y of trees) landmark("gold"+x+"_"+y,x,y,.105,14,()=>{
    tree(false);
    box(0,3,.52,.28,.28,1.04,"304449",6);
    box(0,3,1.03,.32,.32,.12,"f8ecc4",4);
    box(0,3,1.12,.35,.35,.062,dark);
  });

  // IMG023 / 024 / 025 and IMG078. Meshes are shared across the flock and school of fish.
  group("goose",()=>{
    oval(0,0,.205,.65,.335,.35,"f2f2e7",16,9);
    for(const s of [-1,1]) {
      oval(-.095,.204*s,.26,.49,.143,.248,"e2e4d9",12,7);
      for(let k=0;k<4;k++)rod([-.14,.26*s,.44-k*.044],[-.76,.09*s,.42-k*.04],.086,"eeede4",0,8,.018);
    }
    const spine=[[.32,0,.26],[.53,0,.54],[.51,0,.76],[.45,0,.98],[.48,0,1.14],[.58,0,1.24]];
    for(let i=1;i<spine.length;i++){
      const r=.146-.012*i;
      rod(spine[i-1],spine[i],r+.013,"faf8ee",0,11,r);
      oval(...spine[i],r,r,r,"faf8ee",10,6);
    }
    oval(.62,0,1.255,.204,.147,.159,"fffdf3",12,8);
    oval(.847,0,1.227,.155,.105,.068,"ef8d25");
    oval(.776,0,1.328,.056,.079,.054,"ef9232");
    for(const s of [-1,1])oval(.678,.136*s,1.291,.026,.021,.028,"242829");
    for(let q=0;q<3;q++){
      const radius=1.03+.31*q;
      const pt=a=>[radius*cos(a)-.29-q*.19,.48*radius*sin(a),.011];
      for(let j=0;j<32;j++) if(j%7)rod(pt(j*tau/32),pt((j+1)*tau/32),.013,"aac2af",0,4);
    }
  });
  for(const [n,color] of ["d8562b","dd8a3a","d5ce91"].entries())group("koi"+n,()=>{
    oval(0,0,0,.32,.092,.037,color);
    rod([-.22,0,0],[-.39,0,0],.058,color,0,6,.029);
    for(const s of [-1,1]){
      quad([-.34,0,0],[-.5,.12*s,0],[-.476,.03*s,0],[-.4,0,0],color);
      quad([.09,.063*s,.003],[-.06,.174*s,.003],[-.1,.132*s,.003],[-.02,.06*s,.003],color);
    }
    oval(.14,0,.022,.061,.077,.02,n===2?"d87641":"eed4ae",7,4);
  });
  return (t,draw) => {
    for (let j=0;j<4;j++){
      const phase=.13*t+j*1.54;
      const a=3.12+.29*(j%2),b=2.47;
      draw("goose",134.9+a*cos(phase),298.9+b*sin(phase),.102+.009*sin(t*2+j),
           Math.atan2(b*cos(phase),-a*sin(phase)));
    }
    for(let j=0;j<19;j++){
      const a=t*(.27+.024*(j%5))+2.4*j;
      const r=.62+.28*(j%7);
      draw("koi"+(j%5===0?2:j%3===0?1:0),138+r*cos(a),297.4+.72*r*sin(a)+.34*sin(j*3.4),
           .095+.007*cos(3*a),Math.atan2(.72*cos(a),-sin(a))+.15*sin(6*t+j));
    }
  };
}
