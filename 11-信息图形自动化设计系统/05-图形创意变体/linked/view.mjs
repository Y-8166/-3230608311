import {panels} from './draw.mjs'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const style='font-family="Microsoft YaHei, SimSun, sans-serif" stroke-linecap="round" stroke-linejoin="round"'
const labels=['百回浮屠','同是九尾']
export function graphic(rows,p){
  const journey=p.kind==='tower',base=journey?'#14282c':'#fbf4e4',ink=journey?'#fff2cf':'#164c46',accent=journey?'#d9ad67':'#963921'
  const [left,right]=panels(rows,p)
  const title=labels[journey?0:1],question=journey?'哪些回次有两件选例？哪个十回段选例最多？':'九尾狐和猼訑都记有九尾，它们还记了什么？'
  const more=id=>rows.find(r=>r.id===id).features.filter(f=>f.label!=='9尾').map(f=>f.quote).join('、')
  const answer=journey?p.cells.flatMap((a,i)=>a.length===2?[i+1]:[]).join('、')+' 回各有两件。'+(1+p.peak*10)+'–'+(10+p.peak*10)+' 回共 '+p.bins[p.peak].length+' 件，为本组选例最多的回段。':
    '九尾狐另记“'+more(p.fox)+'”。猼訑另记“'+more(p.other)+'”。未采录不能推断为没有。'
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1560" height="1240" viewBox="0 0 1560 1240" role="img" aria-labelledby="heading description" '+style+'>'+
    '<title id="heading">'+title+'</title><desc id="description">'+question+' '+esc(answer)+'</desc>'+
    '<rect width="1560" height="1240" fill="'+base+'"/><path d="M48 42H1512M48 162H1512M48 1140H1512" stroke="'+accent+'" fill="none"/>'+
    '<text x="48" y="126" fill="'+ink+'" font-family="STSong,SimSun,serif" font-weight="bold" font-size="62">'+title+'</text>'+
    '<text x="1512" y="116" fill="'+ink+'" text-anchor="end" font-size="26">'+question+'</text>'+
    '<g transform="translate(42 168)">'+left+'</g><g transform="translate(820 168)">'+right+'</g>'+
    '<text x="48" y="1198" fill="'+accent+'" font-size="24">'+esc(answer)+'</text></svg>\n'
}
