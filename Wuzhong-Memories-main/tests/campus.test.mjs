import { test, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createServer } from "vite";

const loader = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true }, logLevel: "error"
});
after(() => loader.close());
const load = path => loader.ssrLoadModule("/src/" + path);
const { base, floorH, schools, rooms, studentsByClass, ourRoom } = await load("world/layout.ts");
const { state } = await load("core/state.ts");
const { endRooms, endRoom } = await load("world/layout.ts");
const { gate, trackBench, cherryTrees, canteens } = await load("world/paths.ts");
const { floorAt, crossStair, hallLayout } = await load("physics/floors.ts");
const { cameraBasis, halfHeight } = await load("core/projection.ts");
const { staff } = await load("npc/roster.js");
const data = path => readFileSync("src/assets/" + path);
state.ground = gunzipSync(data("scene/ground.bin"));
const close = (actual, expected) => assert(Math.abs(actual - expected) < 1e-8, actual + " vs " + expected);

test("四栋楼、30 个班和师友录", () => {
  assert.equal(rooms.length, 144);
  assert.equal(new Set(studentsByClass.slice(1)).size, 30);
  assert.equal(ourRoom.w.name, "新民楼");
  assert.equal(ourRoom.f, 4);
  assert.equal(staff.length, 15);
  for (const person of staff) {
    const [x,y,z] = person.view;
    const h = floorAt(x,y,z);
    assert(h !== null && Math.abs(h-z)<0.5, person.name);
  }
});

test("三栋楼 24 间小教室正反两门、中央通道、讲台和桌椅碰撞", () => {
  assert.equal(endRooms.length,24);
  for (const scale of [1,1.12]) {
    state.campusScale = scale;
    for (const {w,x,y,z,f,face} of endRooms) {
      assert(f < 4 && w.building < 3);
      const local = (u,v) => floorAt(x + face*u*endRoom.scale, y + w.dir*v,z);
      for(const sign of [-1,1]) {
        // Enter at the door, then follow the front aisle around the lectern.
        for(let i=sign<0 ? 25 : 0; i<=95; i++) {
          const h=local(sign*endRoom.door,i/10);
          assert(h!==null && Math.abs(h-z)<.2, JSON.stringify({name:w.name,f,sign,i,h}));
        }
      }
      for (let u=-6.8;u<=-4.8;u+=.1) assert(local(u,2.5)!==null);
      for (let v=2.5;v>=0;v-=.1) assert(local(-4.8,v)!==null);
      for(let i=-48;i<=70;i++) close(local(i/10,0),z);
      for (const row of endRoom.rows) for(const col of endRoom.columns) assert.equal(local(row,col),null);
      assert.equal(local(0,6.86),null);
      assert.equal(local(-6.2,0),null);
      close(local(6.93,.78),z);
      const endY=y+w.dir*9;
      assert.equal(floorAt(w.side*endRoom.railX,endY,z),null);
      for(let a=61;a<=76;a+=.125)close(floorAt(w.side*a,endY,z),z);
    }
  }
});
test("至善楼镜像、北侧楼平移，五层走廊和外侧阳台连通", () => {
  for (const [name,side,cy] of schools.slice(0,3)) {
    const blocks=endRooms.filter(r=>r.w.name===name);
    assert.equal(blocks.length,8);
    for (const [i,r] of blocks.entries()) {
      assert.equal(r.x,-side*endRooms[i].x);
      assert.equal(r.y,endRooms[i].y+cy-80);
      const d=r.w.dir;
      assert.equal(floorAt(r.x,r.y+d*6.9,base+4*floorH),null);
    }
    for (let f=0;f<5;f++) {
      const z=base+f*floorH;
      for (let y=-18;y<=18;y+=.2)close(floorAt(side*130,cy+y,z),z);
    }
    close(floorAt(side*137,cy+29,base+4*floorH),base+4*floorH);
  }
});
test("室外设施避让与主要步行路线", () => {
  const blocked=(x,y)=>assert.equal(floorAt(x,y,.15),null);
  blocked(gate.x,gate.y);
  blocked(trackBench.x,trackBench.y);
  for(const [x,y] of cherryTrees)blocked(x,y);
  for(const cy of canteens)blocked(-197.1,cy+7.2);
  for(const [x,y] of [[280.3,-112.6],[165.1,-91.8],[-35.2,78.15],[-184,-4.9],[-212.7,158.9]])
    assert(floorAt(x,y,.16)!==null);
  for(let x=255;x<280;x+=.25) assert(floorAt(x,-114,.15)!==null);
});
test("三维相机保持北向、俯仰角和垂直视野", () => {
  for (const yaw of [0, 0.4, -1.5, Math.PI]) for (const pitch of [-0.2, 0, 1.4]) {
    const { forward, right, up } = cameraBasis(yaw,pitch);
    close(forward[0], Math.sin(yaw)*Math.cos(pitch));
    close(forward[1], Math.cos(yaw)*Math.cos(pitch));
    close(forward[2], -Math.sin(pitch));
    close(right[0], Math.cos(yaw));
    close(up[2], Math.cos(pitch));
  }
  close(halfHeight(90), 1);
});

test("两种比例下四栋楼各层窗边通道和一层入口畅通，桌椅及书架有碰撞", () => {
  for (const scale of [1,1.12]) {
    state.campusScale = scale;
    for (const [,side,cy] of schools) {
      for(let floor=0;floor<5;floor++) {
        const z = base + floor * floorH;
        for(let t=-90;t<=90;t++) {
          assert.equal(floorAt(side*(66-hallLayout.aisleX), cy+t/10,z),z);
        }
        for (const sign of [-1,1]) {
          assert.equal(floorAt(side*(66-hallLayout.tableX),cy+sign*hallLayout.tableY(floor),z),null);
          assert.equal(floorAt(side*(66-hallLayout.shelfX),cy+sign*hallLayout.shelfY,z),null);
        }
      }
      for (let x=600;x<=715;x++) assert.notEqual(floorAt(side*x/10,cy,base),null);
    }
  }
});

test("阅览区与楼梯隔墙两侧不可穿越，南北两端和一层中央留通道", () => {
  const wall = 66 - hallLayout.wallX;
  for (const scale of [1, 1.12]) {
    state.campusScale = scale;
    for (const [, side, cy] of schools) for (let f = 0; f < 5; f++) {
      const z = base + f * floorH;
      for (const sign of [-1, 1]) {
        for (const offset of [-0.18, 0, 0.18]) {
          assert.equal(floorAt(side * (wall + offset), cy + sign * 4, z), null);
        }
        const y = cy + sign * (crossStair.end + 0.55);
        for (let x = 61; x < 70; x += 0.1) assert.equal(floorAt(side * x, y, z), z);
      }
      assert.equal(floorAt(side * wall, cy, z), f ? null : base);
    }
  }
});

test("东侧两边的 X 型楼梯可连续上下五层", () => {
  const {lower,upper,half,end} = crossStair;
  for (const [,side,cy] of schools) for(const sign of [-1,1]) {
    const path = [];
    for(let i=0;i<=50;i++) path.push([lower, end-(end-half)*i/50]);
    for(let i=1;i<=20;i++) path.push([lower+(upper-lower)*i/20,half-0.05]);
    for(let i=0;i<=50;i++) path.push([upper, half+(end-half)*i/50]);
    for(let i=1;i<=20;i++) path.push([upper-(upper-lower)*i/20,end+0.1]);
    let z = base;
    for (const dir of [1,-1]) {
      if (dir<0) path.reverse();
      for (let floor=1;floor<=4;floor++){
        for(const [x,d] of path){
          const h = floorAt(side*x,cy+sign*d,z);
          assert(h!==null && Math.abs(h-z)<0.15, JSON.stringify({x,d,h,z}));
          z=h;
        }
        close(z,base+(dir>0?floor:4-floor)*floorH);
      }
    }
  }
});

test("场景数据和 46 张图片完整", () => {
  const { n,m }=JSON.parse(data("scene/campus.json"));
  assert.equal(state.ground.length,3000*3360);
  assert.equal(gunzipSync(data("scene/geometry.bin")).length,4*(n*4+m));
  assert.equal(gunzipSync(data("scene/occlusion.bin")).length,384*480*32);
  assert.equal(readdirSync("src/assets/photos").filter(name=>name.endsWith(".webp")).length,46);
  for(let i=1;i<=46;i++) assert.equal(data("photos/"+String(i).padStart(2,"0")+".webp").toString("ascii",8,12),"WEBP");
});
