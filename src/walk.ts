// Rooms share parallel portal planes. The local origin changes at the plane.
export const HALF_DEPTH = 7;
export const HALF_WIDTH = 8;
export const PORTAL_RADIUS = 1.65;
export const gateX = (direction: number) => direction < 0 ? 0 : 3;
export const adjacent = (room: number, direction: number) => (room - direction + 4) % 4;
export type Pose = {room:number; x:number; z:number};
export type Obstacle = {x:number; z:number; w:number; d:number};
const body = .22;
const clamp = (x:number,min:number,max:number) => Math.max(min,Math.min(max,x));
export function move(p:Pose, dx:number, dz:number, obstacles:Obstacle[][]) {
  const blocked=(x:number,z:number)=>obstacles[p.room].some(b=>Math.abs(x-b.x)<b.w/2+body && Math.abs(z-b.z)<b.d/2+body);
  let x=clamp(p.x+dx,-HALF_WIDTH+body,HALF_WIDTH-body);
  if(!blocked(x,p.z)) p.x=x;
  let z=p.z+dz;
  const direction=Math.sign(z);
  const opening=Math.abs(p.x-gateX(direction))<PORTAL_RADIUS-body;
  if(!opening && Math.abs(z)>HALF_DEPTH-body) z=direction*(HALF_DEPTH-body);
  if(blocked(p.x,z)) return;
  if(Math.abs(z)>=HALF_DEPTH && opening){
    p.x+=gateX(-direction)-gateX(direction);
    z-=2*direction*HALF_DEPTH;
    p.room=adjacent(p.room,direction);
  }
  p.z=z;
}
