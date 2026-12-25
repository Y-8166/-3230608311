import assert from 'node:assert/strict'
import {controlledBoard} from './controlled-board.mjs'
import {weaveMatrix} from './art-matrix-weave.mjs'
import {sealMatrix} from './art-matrix-seals.mjs'
import {threadMatrix} from './art-matrix-thread.mjs'

export const modes=[
  {file:'A1-山系织谱.svg',type:'weave',role:'A-prime matrix substitution'},
  {file:'A2-六征环章.svg',type:'seal',role:'A-prime matrix substitution'},
  {file:'A3-同征织线.svg',type:'thread',role:'A-prime matrix substitution'},
  {file:'C-数据主视觉.svg',type:'data',role:'data graphic as hero; no portrait'}
]
const renderers={weave:weaveMatrix,seal:sealMatrix,thread:threadMatrix,data:sealMatrix}
function modulePattern(key){
  return new RegExp('<g id="'+key+'" data-trial-module="1" transform="translate\\([^)]*\\)">[\\s\\S]*?<!-- /trial-module -->')
}
export function getBoardBlock(svg,key){
  return svg.match(modulePattern(key))?.[0]
}
export function artisticBoard(rows,type){
  assert(Object.hasOwn(renderers,type),'未知矩阵表达类型')
  const baseline=controlledBoard(rows,'A-prime')
  const matrix=baseline.blocks.find(b=>b.key==='matrix')
  const hero=baseline.blocks.find(b=>b.key==='hero')
  const graph=type==='data'?{key:'matrix',x:hero.x,y:hero.y,w:matrix.w,h:matrix.y+matrix.h-hero.y}:matrix
  assert.equal(graph.w,1632)
  assert.equal(graph.h,type==='data'?1448:700)
  const fragment=renderers[type](rows,graph.w,graph.h)
  assert(typeof fragment==='string'&&fragment.length>100&&!fragment.includes('<svg'),'变体必须返回局部SVG片段')
  const module='<g id="matrix" data-trial-module="1" transform="translate('+graph.x+' '+graph.y+')">'+fragment+'</g><!-- /trial-module -->'
  let svg=baseline.svg
  assert(getBoardBlock(svg,'matrix')&&getBoardBlock(svg,'hero'))
  if(type==='data'){
    svg=svg.replace(modulePattern('matrix'),'').replace(modulePattern('hero'),()=>module)
    // The pure-data version uses no portrait; retain the statistical scope and remove only the portrait-specific note.
    svg=svg.replace('插画姿态与纹路数量为示意。','环章方位只表示六类部位，不表示数值或强弱。')
  }else{
    svg=svg.replace(modulePattern('matrix'),()=>module)
  }
  const blocks=type==='data'?[graph,...baseline.blocks.filter(b=>b.key==='counts'||b.key==='links')]:baseline.blocks
  return {svg,blocks}
}
