import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {derive} from './candidates.mjs'

const weights={准确性:25,契合度:20,识别效率:20,创新性:15,构图适配:10,制作可行性:10}
const gates=['数量与分母','关系与次序','证据边界','缺失处理','图例反查']
const blanks=list=>Object.fromEntries(list.map(k=>[k,null]))
const json=obj=>JSON.stringify(obj,null,2)+'\n'
const read=p=>readFileSync(p,'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
const parse=p=>JSON.parse(read(p))
const filled=s=>typeof s==='string'&&s.trim()!==''
export function build(rows,s){
  const {plan,images}=derive(rows,s)
  const files={'data.json':json(rows),'spec.json':json(s)}
  const options={}
  for(const [id,svg] of Object.entries(images)){
    files[id+'.svg']=svg
    options[id]={checks:blanks(gates),observations:[],scores:blanks(Object.keys(weights)),reason:''}
  }
  const revision=createHash('sha256').update(json(files)).digest('hex')
  const assessment={revision,answer:'',options}
  files['review.json']=json(assessment)
  files['plan.json']=json({...plan,weights})
  return files
}

function sameKeys(a,b){
  assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort(),'字段或候选版本不符')
}
export function compare(files,review){
  const expected=JSON.parse(files['review.json'])
  assert.equal(review.revision,expected.revision,'数据、题目或图形有变化，请重新测评')
  sameKeys(review.options,expected.options)
  const results={}
  for(const [id,item] of Object.entries(review.options)){
    const {checks,observations,scores,reason}=item
    sameKeys(checks,expected.options[id].checks)
    sameKeys(scores,weights)
    assert(Object.values(checks).every(v=>v===null||typeof v==='boolean'))
    assert(Object.values(scores).every(v=>v===null||Number.isFinite(v)&&v>=0&&v<=5),'评分范围 0–5')
    assert(Array.isArray(observations))
    for(const o of observations){
      assert(filled(o.answer)&&Number.isFinite(o.seconds)&&o.seconds>0&&typeof o.correct==='boolean'&&
        (o.correct||filled(o.error)),'需填写答复、正数秒数、正误及误读原因')
    }
    const failed=gates.filter(k=>checks[k]===false)
    const pending=!filled(review.answer)||!filled(reason)||!observations.length||
      [...Object.values(checks),...Object.values(scores)].includes(null)
    const status=failed.length?'退回':pending?'待测':'可比较'
    const total=status==='可比较'?Object.entries(weights).reduce((sum,[k,w])=>sum+scores[k]*w,0)/5:null
    results[id]={status,failed,total:total===null?null:+total.toFixed(2),readers:observations.length,
      correct:observations.filter(o=>o.correct).length,
      meanSeconds:observations.length?+(observations.reduce((n,o)=>n+o.seconds,0)/observations.length).toFixed(2):null}
  }
  const ids=Object.keys(results).filter(k=>results[k].status==='可比较')
  const warnings=[]
  if(ids.length<2)warnings.push('至少需要两个可比较的方案')
  if(Object.values(results).some(r=>r.status==='待测'))warnings.push('尚有未完成的记录')
  if(new Set(ids.map(k=>results[k].readers)).size>1)warnings.push('各方案测试人数不同，先核对样本')
  if(ids.some(k=>!results[k].correct))warnings.push('有方案无人答对，先复查题目和图形')
  const ready=!warnings.length
  const highest=ready?ids.filter(k=>results[k].total===Math.max(...ids.map(i=>results[i].total))):[]
  return {results,highest,warnings,manual:'只供内部比较。核对样本可比性、误读与原文，07 轮盘仍由人工决定。'}
}

export function save(files,out){
  mkdirSync(out)
  for(const [k,s] of Object.entries(files))writeFileSync(join(out,k),s,{flag:'wx'})
}
export function checkFolder(dir){
  const at=k=>join(dir,k)
  const files=build(parse(at('data.json')),parse(at('spec.json')))
  for(const [k,expected] of Object.entries(files))if(k!=='review.json'){
    assert(read(at(k))===expected,k+' 与当前生成结果不一致')
  }
  return compare(files,parse(at('review.json')))
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2)
  if(args[0]==='--rank'&&args.length===2){
    console.log(json(checkFolder(args[1])))
  }else{
    assert(args.length===3&&args[2].trim(),'study.mjs data.json spec.json 新目录 或 --rank 目录')
    const files=build(parse(args[0]),parse(args[1]))
    save(files,args[2])
    console.log(files['plan.json'])
  }
}
