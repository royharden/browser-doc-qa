import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright-core'
import {start} from './server.mjs'

const port=Number(process.argv[2]||21700)
const base='http://127.0.0.1:'+port
const {server,desk}=start(port)
let browser
try {
  await once(server,'listening')
  const request=(path,token,body,origin=base)=>fetch(base+path,{
    method:'POST',headers:{authorization:'Bearer '+token,origin},body})
  const forged=JSON.stringify({role:'manager',question:'What is the travel approval limit?'})
  assert.equal((await request('/ask','unknown',forged)).status,403)
  assert.equal((await request('/revoke',desk.hire,'')).status,403)
  assert.equal((await request('/ask',desk.hire,forged)).status,200)
  assert.equal((await (await request('/ask',desk.hire,forged)).json()).citation,null)
  assert.equal((await request('/ask',desk.hire,forged,'https://example.invalid')).status,403)
  assert.equal((await request('/ask',desk.hire,'{')).status,400)
  assert.equal((await request('/ask',desk.hire,'x'.repeat(2049))).status,413)
  assert.equal((await fetch(base+'/engine.mjs')).status,404)
  const headers=(await fetch(base)).headers
  assert.equal(headers.get('cache-control'),'no-store')
  assert.match(headers.get('content-security-policy'),/frame-ancestors 'none'/)
  browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
  for(const user of ['manager','hire']){
    const page=await browser.newPage({viewport:{width:user==='hire'?375:1200,height:820}})
    await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort())
    await page.goto(base+'/#'+desk[user])
    await page.waitForSelector('#cache:not(:empty)')
    assert.equal(page.url(),base+'/')
    if(user==='manager'){
      assert.match(await page.innerText('blockquote'),/2,500/)
      await page.click('form button')
      await page.getByText('Cache hit').waitFor()
      await page.click('#revoke')
      await page.getByText('employee',{exact:true}).waitFor()
      await page.getByText('Fresh search').waitFor()
      await page.click('form button')
      await page.getByText('Cache hit').waitFor()
    }
    assert.doesNotMatch(await page.content(),/2,500/)
    assert.match(await page.innerText('#answer'),/don’t know/)
    await page.getByText('How much vacation time?').click()
    await page.getByText('Handbook  /  Page 5').waitFor()
    assert.match(await page.innerText('#answer'),/20 days/)
    await page.getByText('What is the pet insurance allowance?').click()
    await page.getByText('Insufficient evidence').waitFor()
    assert.equal(await page.innerText('blockquote'),'')
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  }
  console.log('HTTP denials, isolated sessions, hybrid, citations, warm revocation, weak evidence and widths passed')
}finally{
  await browser?.close()
  server.close()
}
