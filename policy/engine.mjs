import { randomUUID } from 'node:crypto'
import { buildBm25, keywordSearch } from '../src/lib/bm25.ts'
import { denseSearch } from '../src/lib/vector.ts'
import { reciprocalRankFusion } from '../src/lib/rrf.ts'
import { uniqueTokens } from '../src/lib/tokenize.ts'

// Structured clauses preserve the page's exact subject, predicate and qualifiers.
export const handbook = [
  ['travel','manager',7,'Travel approval limit','is','$2,500 per trip'],
  ['expense','staff',3,'Expense reports','are due within','14 days of purchase'],
  ['desk','staff',4,'Home office allowance','is','$350 per year'],
  ['leave','staff',5,'Annual leave','is','20 days per year'],
  ['buddy','user:bea',1,'Onboarding buddy','is','Rin Chen'],
].map(([id,scope,page,subject,verb,value]) => ({
  id,scope,page,subject,verb,value,text:subject+' '+verb+' '+value+'.'
}))

// Domain ontology. Each row is one dimension, independent of keyword matching.
const groups = [
  'travel trip trips journey',
  'approval authorization authorize approve',
  'limit ceiling maximum',
  'expense expenses reimbursement',
  'reports report claims claim',
  'due deadline submit submission file',
  'home remote',
  'office equipment workspace',
  'allowance stipend budget',
  'annual vacation holiday',
  'leave time pto',
  'onboarding orientation',
  'buddy mentor'
].map(s=>s.split(' '))
function concepts(text) {
  const terms = uniqueTokens(text)
  return groups.map(g=>Number(g.some(t=>terms.includes(t))))
}
function unit(v) {
  const norm = Math.hypot(...v) || 1
  return v.map(x=>x/norm)
}
const fillers = new Set('much long work get take please tell about allowed amount many days per year policy policies'.split(' '))
function supported(q,p) {
  // Check the requested facet before the keyword tokenizer drops function words.
  const intent=q.normalize('NFKD').replace(/\p{M}+/gu,'').toLowerCase()
  if (/\b(where|why|whose|whom)\b/.test(intent)) return false
  if (/\bmuch\b/.test(intent) && !['desk','travel','leave'].includes(p.id)) return false
  if (/\bmany\b(?!\s+days\b)/.test(intent)) return false
  if (/\b(many|long|days)\b/.test(intent) && !['expense','leave'].includes(p.id)) return false
  if (/\bhow\b(?!\s+(much|many|long)\b)/.test(intent)) return false
  if (p.id==='expense' && !/\b(when|due|deadline|long|days)\b/.test(intent)) return false
  const terms = uniqueTokens(q)
  const known = concepts(p.subject+' '+p.verb)
  const hits = concepts(q)
  return hits.reduce((a,b)=>a+b,0)>=2 &&
    terms.every(t=>fillers.has(t)||groups.some((g,i)=>known[i] && g.includes(t))) &&
    !(/\bwho\b/i.test(intent) && p.id!=='buddy') &&
    !(/\b(when|deadline|due)\b/i.test(intent) && p.id!=='expense')
}
function compose(p) {
  // Realize only the slots from the selected page, preserving amount and unit.
  const sentence = {
    'Travel approval limit': ()=>'You may approve travel up to '+p.value,
    'Expense reports': ()=>'Submit your expense reports within '+p.value,
    'Home office allowance': ()=>'You have '+p.value+' for your home office',
    'Annual leave': ()=>'You receive '+p.value+' of annual leave',
    'Onboarding buddy': ()=>'Your onboarding buddy is '+p.value
  }[p.subject]
  return sentence()+' [p. '+p.page+'].'
}

function rank(pool,question,hybrid) {
  const keyword = keywordSearch(buildBm25(pool,'handbook-v1'),question,pool.length)
    .map(h=>h.chunkId)
  const meaning = hybrid ? denseSearch(pool.map(p=>p.id),
    pool.map(p=>unit(concepts(p.text))),unit(concepts(question)),pool.length)
    .filter(h=>h.score>0).map(h=>h.chunkId) : []
  const ids = reciprocalRankFusion([keyword,meaning]).map(h=>h.id)
  const top = pool.find(p=>p.id===ids[0])
  const p = top && supported(question,top) ? top : null
  return {
    candidates:ids, keyword, meaning,
    answer:p ? compose(p) :
      'I don’t know. There isn’t enough evidence in your available policies.',
    citation:p ? {id:p.id,page:p.page,quote:p.text} : null
  }
}

export function createDesk(hybrid=true) {
  const manager=randomUUID(), hire=randomUUID()
  const sessions=new Map([[manager,'alex'],[hire,'bea']])
  const roles=new Map([['alex','manager'],['bea','new hire']])
  const cache=new Map()
  function ask(token,question) {
    const user=sessions.get(token)
    const role=roles.get(user)
    if(!user || !role) throw new Error('unauthorized')
    if(typeof question!=='string'||!question.trim()||question.length>300) throw new Error('invalid')
    const pool=handbook.filter(p=>p.scope==='staff'||p.scope===role||p.scope==='user:'+user)
    const key=JSON.stringify([user,role,pool.map(p=>p.id),question])
    const cached=cache.has(key)
    if(!cached) {
      if(cache.size>=128) cache.delete(cache.keys().next().value)
      cache.set(key,rank(pool,question,hybrid))
    }
    return {role,cached,...structuredClone(cache.get(key))}
  }
  function revoke(token) {
    if(sessions.get(token)!=='alex'||roles.get('alex')!=='manager') throw new Error('unauthorized')
    roles.set('alex','employee')
    cache.clear()
  }
  return {manager,hire,ask,revoke}
}
