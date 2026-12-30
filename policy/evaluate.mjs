import cases from './cases.json' with {type:'json'}
import {createDesk,handbook} from './engine.mjs'
import assert from 'node:assert/strict'

for(const hybrid of [false,true]) {
  const desk=createDesk(hybrid)
  const times=[], failures=[]
  let eligible=0, correct=0, refused=0, trueRefusal=0, supported=0
  const unauthorized={manager:[0,0],hire:[0,0],revoked:[0,0]}
  const counts={manager:0,hire:0,revoked:0}
  for(const role of Object.keys(counts)) {
    if(role==='revoked') desk.revoke(desk.manager)
    for(const [actor,q,id,value] of cases.filter(row=>row[0]===role)) {
      counts[actor]++
      for(const warm of [0,1]) {
        const start=performance.now()
        const r=desk.ask(role==='hire'?desk.hire:desk.manager,q)
        times.push(performance.now()-start)
        assert.equal(r.cached,Boolean(warm))
        const denied=['travel','buddy'].filter(x=>x==='travel'?role!=='manager':role!=='hire')
        if(denied.some(x=>[...r.candidates,...r.keyword,...r.meaning,r.citation?.id].includes(x)||
          JSON.stringify(r).includes(x==='travel'?'$2,500':'Rin Chen'))) unauthorized[role][warm]++
        if(id) eligible++
        if(!r.citation) {
          refused++
          if(!id) trueRefusal++
          else failures.push([actor,q,warm])
        } else {
          const c=r.citation
          const page=handbook.find(p=>p.page===c.page && p.id===c.id)
          if(page?.text===c.quote && r.answer.includes('[p. '+c.page+']') &&
             r.answer.includes(page.value) && c.id===id && r.answer.includes(value)) supported++
          if(c.id===id && r.answer.includes(value)) correct++
          else failures.push([actor,q,warm])
        }
      }
    }
  }
  const n=times.length
  console.log({hybrid,n,counts,unauthorized,support:[supported,n-refused],recall:[correct,eligible],
    refusalPrecision:[trueRefusal,refused],refusalRecall:[trueRefusal,n-eligible],
    meanMs:times.reduce((a,b)=>a+b)/n,p95Ms:times.sort((a,b)=>a-b)[Math.ceil(n*.95)-1],failures})
  assert.equal(supported,n-refused)
  assert.equal(Object.values(unauthorized).flat().reduce((a,b)=>a+b),0)
  if(hybrid) assert.ok(Math.min(correct/eligible,trueRefusal/refused,trueRefusal/(n-eligible))>=.8)
}
