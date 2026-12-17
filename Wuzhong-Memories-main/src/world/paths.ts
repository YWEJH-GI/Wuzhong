// Positions are in campus coordinates. The collision footprint includes walking clearance.
export const cherryTrees = [[-52.9, 70.8],[-52.9, 89.2]] as const;
export const gate = {x: 267.6, y: -105.65};
export const canteens = [-2, -74.5];
export const trackBench = { x: -209, y: 166 };
export const trees = [-94,-86,-78,-70,-62,-54];
export const gardenEdges = [161.55,174.45];

export function outdoorBlocked(x:number, y:number): boolean {
  const near = (cx:number,cy:number,w:number,h:number) =>
    Math.abs(x-cx) < w/2+.26 && Math.abs(y-cy) < h/2+.26;
  if(x>250 && y < -90 && y > -136) {
    if(near(gate.x, gate.y, 1.42,2.18) || near(262.8,-118.3,0.6,3.55)) return true;
    for(const s of [-1,1]) if(near(271.6,-114+s*11.8,6.5,.42))return true;
  }
  if(x < -191 && x > -204) for(const cy of canteens) {
    if(near(-197.1,cy+7.2,.32,2.18) || near(-197.7,cy, .38,20.1))return true;
    for(const s of [-1,1]) if(near(-195.6,cy+s*10.5,1.6,1.6))return true;
  }
  if(near(trackBench.x,trackBench.y,1.13,5.6))return true;
  if(x>155 && x<180 && y< -45 && y> -100) {
    for(const edge of gardenEdges) for (const cy of trees) {
      if(near(edge,cy,.6,.6)||near(edge,cy+3,.3,.3))return true;
    }
  }
  if(x< -51 && x> -55) for(const [cx,cy] of cherryTrees) if(near(cx,cy,.62,.62))return true;
  return false;
}
