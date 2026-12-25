// A boat with rooms, for the tests and the play test: a hull with two floors, a
// door with a ramp, and a helm on its roof. 24 solids, as in any game.
const wood='#9a6a3c',dark='#6d4526',plank='#b98a55'
const box=(at,size,color=wood,turn)=>({shape:'box',at,size,color,...turn&&{turn},shine:.1})
export const ark={parts:[
 box([0,0,-.75],[22,7,1.5],dark),box([11,0,-.75],[4.9,4.9,1.5],dark,[45]),
 box([0,-3.4,1.5],[22,.25,3]),box([-6.25,3.4,1.5],[9.5,.25,3]),box([6.25,3.4,1.5],[9.5,.25,3]),box([0,3.4,2.65],[3,.25,.7]),
 box([11,0,1.5],[.25,7,3]),box([-11,0,1.5],[.25,7,3]),
 box([0,5.45,-.85],[4.4,2.6,.16],plank,[90,-20.5]),
 box([0,0,3.1],[22.4,7.2,.2],plank),
 box([-6,0,4.3],[5,4,2.2],plank),box([-6,0,5.55],[5.8,4.8,.3],dark),
 {shape:'tube',at:[3,0,6.2],size:[.35,.35,6],color:dark},box([3,0,8.2],[.15,4,2.4],'#e9dfc6')
]}
export const arkKind={name:'Ark',look:'ark',tags:['boat'],floats:1.2,aboard:true,steer:{speed:6,turn:15},holds:40}
