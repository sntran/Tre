import { childAfter } from './lang-child.js';
const g = childAfter('slept', {grade:0});
const [x0,y0]=g.data.world.at('nghia-linh',0,0); const T=g.s.tileMap;
for (let y=33;y<72;y++){ const xs=[]; for(let x=0;x<56;x++){ const t=T.type(x0+x,y0+y); const tid=typeof t==='string'?t:(t?.id??t?.key??'?'); if(/road|path|dirt|stair|step/.test(tid)) xs.push(x);} console.log(y, xs[0], xs.at(-1), xs.length, g.s.env.groundY(x0+30,y0+y)); }
