// Original small woodcut-style emblems. Their outlines identify columns only.
import {path,oval,many} from '../05-图形创意变体/transfer/art.mjs'
const ink='#0b3437',pale='#fff1ce',gold='#e7af58',red='#b7432a',jade='#347774',blue='#144655'
const f=(d,c=ink)=>path(d,c)
const s=(d,c=gold,w=2)=>path(d,'none',c,w)
const dot=(x,y,r,c)=>oval(x,y,r,r,c)
const mirror=a=>a+'<g transform="scale(-1 1)">'+a+'</g>'
const jewel=(y,c=gold)=>f('M0 '+y+'l5 8-5 9-5-9Z',c)
const eye=(x,y,c=pale)=>'<g transform="translate('+x+' '+y+')">'+
  f('M-11-5Q-1 7 12-6Q5 10-11-5Z',c)+dot(2,0,2.6,ink)+'</g>'
const owlEye=(x,y)=>dot(x,y,10,gold)+dot(x,y,7,ink)+dot(x-2,y-2,2.4,pale)
const ramHorn=path('M13-20C22-59 70-33 49-3Q32 16 25-7C24-21 40-22 40-9Q34-17 32-9C35 2 46-8 44-18Q39-33 24-11Z',gold,ink,2.8)+s('M26-35l8 11M40-34l-2 9M50-27l-7 5M52-14l-7-1M44-2l-4-3',ink,1.7)
const snout=oval(0,21,14,11,pale)+f('M-9 16Q0 13 9 16L0 23Z')+s('M0 23v5M-6 28l6-2 6 2',ink)
const horned=dark=>mirror(ramHorn+f('M21-6Q40-6 50 6Q31 16 22 7Z',ink)+s('M27 1L41 6',gold))+
  f('M-28-21Q0-39 28-21L16 14L7 34H-7L-16 14Z',dark?ink:jade)+
  mirror(f('M0-17L20-22L9-12L19-9L5-3L5 16L0 23Z',dark?gold:pale)+eye(14,0)+s('M17 6L10 18'))+
  f('M-6 22H6L0 29Z',gold)
const feathers=mirror(f('M5 3L53-22L45 1L26 21L10 26Z',jade)+
  s('M23 5L49-15M19 13L46-4M17 19L36 10',pale,1.9))
const bill=f('M0 30L-9 8L0 1L9 8Z',gold)+f('M0 30L0 1L9 8Z',red)
const human=f('M-17-9Q0-26 17-9L15 13L0 25L-15 13Z',pale)+
  mirror(s('M3 1Q7-4 13-3M6 3L10 2',ink,1.8)+dot(10,9,2,red))+s('M0 5L-2 10H2',ink,1.6)+s('M-5 15H5',red)
const scales=mirror(many(3,i=>s('M'+(23+i*7)+' -6q10 8 0 17',gold,2)))
export function emblem(id){
  switch(id){
    case 'S01-08':return mirror(dot(32,-24,13,ink)+dot(32,-24,7,red))+
      f('M-40-16Q0-53 40-16L34 20L0 40L-34 20Z',gold)+
      mirror(f('M4 12L34-10L29 13L16 27Z',pale)+f('M2-3L31-16L21 2L9 6Z')+eye(17,-5,gold)+f('M38 0l-15 9 15-2 M31 14L21 18L29 21 M35-20L17-17L28-27'))+
      s('M-14-24H14M-9-17H9M0-28V-6M-12-10H12',ink,3.7)+snout
    case 'S01-12':return feathers+f('M-27-32L0-19L27-32L25 0L0 37L-25 0Z')+
      mirror(f('M0-7L31-21L14 9L5 9Z',pale)+owlEye(14,-4))+bill+jewel(-33,red)
    case 'S01-03':return mirror(oval(35,-15,13,15,ink)+oval(32,10,13,12,ink)+dot(35,-15,8,gold)+dot(33,10,7,gold))+
      f('M-34-4Q-29-36 0-38Q29-36 34-4L24 22L0 37L-24 22Z')+
      mirror(f('M0-9Q18-32 24-10Q29 3 14 11L15 24L0 30Z',gold)+s('M3-5L21-13',ink,4)+eye(12,-3,ink))+
      oval(0,15,14,12,pale)+f('M-7 10L0 8L7 10L0 14Z')+s('M-7 19H7',red)
    case 'S01-04':return horned(false)+jewel(-25,ink)
    case 'S01-02':return horned(true)+mirror(f('M16 9Q32 8 42 21L20 22Z')+s('M20 15L32 18'))+owlEye(0,-24)
    case 'S01-01':return mirror(f('M0-17L43-44L36-3L46 1L22 17L0 40Z',red)+
      f('M23-14L37-33L31-8Z M0 18L32 0L0 36Z',pale)+f('M7 5Q21 9 28-10Z')+dot(19,1,2,gold))+
      f('M-7 26H7L0 34Z')+jewel(-22)
    case 'S01-06':return mirror(f('M0-40L34-23L46 6L25 29L0 35Z',ink)+s('M0-34L29-19L39 4L19 24L0 29M0-18L19-9L28 6L13 18L0 19M29-19L19-9M39 4L28 6M19 24L13 18'))+
      f('M-17 4Q0-15 17 4L13 22L0 39L-13 22Z',jade)+mirror(eye(9,10))+'<g transform="translate(0 11)">'+bill+'</g>'
    case 'S01-09':return mirror(f('M15 0L50-25L43 9L51 20L21 14Z',jade))+scales+
      f('M0-39L29-15L19 22L0 32L-19 22L-29-15Z')+human+jewel(-34)
    case 'S01-05':return mirror(path('M0-26L14-26L26-46L27-18L21 1L12 32L0 38Z',pale,ink,3)+
      f('M14-22L26-40L23-18Z',gold)+f('M5-11L22-17L14-4Z')+dot(15,-11,2,gold)+s('M17 2L8 19',gold,3))+
      f('M-11-26L16-32L-6-12Z')+oval(0,28,14,10,ink)+mirror(dot(6,26,2,pale))
    case 'S01-10':return feathers+path('M-23-22Q0-55 23-22L19 18L0 35L-19 18Z',pale,ink,3)+
      f('M-19-8L0-22L19-8L18 12L0 29L-18 12Z',red)+human+jewel(-38,red)
    case 'S01-11':return mirror(f('M0-25L41-40L30 22L0 37Z')+owlEye(13,-19)+owlEye(25,-1))+human
    case 'S01-07':return mirror(f('M5-4L49-29L38 2L53 20L10 16Z',red))+scales+
      f('M0-42L22-22L20 19L0 40L-20 19L-22-22Z',ink)+mirror(owlEye(12,-6)+s('M6 6L16 14L6 20'))+jewel(-37)+s('M-7 28H7',pale)
    default:throw Error('缺少条目标识 '+id)
  }
}
