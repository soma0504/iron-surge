// The whole carrier, room by room, always in the same order: the stored light relies on it.
import {Yard,ROOMS,DOORS,LIT,leaves} from './ship.js'
import {hangar,lowerDeck,livingDeck} from './rooms.js'
import {upperDeck} from './upper.js'
import {hull} from './hull.js'
import {ART} from './signs.js'
export function* construct(){
 const Y=new Yard(ART);Y.lit=LIT;for(const f of [hangar,lowerDeck,livingDeck,upperDeck,hull]){f(Y);yield Y}
 Y.doors=leaves(Y);return Y
}
export const build=()=>{const g=construct();for(;;){const q=g.next();if(q.done)return q.value}}
// Rooms that open into one another without a door share their light.
export function groups(){const g={};for(const n in ROOMS)g[n]=n;const top=n=>g[n]===n?n:top(g[n]);for(const d of DOORS)if(d.kind==='open')g[top(d.b)]=top(d.a);return n=>top(n)}
export const homeOf=zone=>{if(!zone.startsWith('d:'))return zone;const [,id,,s]=zone.split(':');return DOORS.find(d=>d.id===id)[s]}
