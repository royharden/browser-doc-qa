import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {createDesk} from './engine.mjs'
import {pathToFileURL} from 'node:url'

export function start(port) {
  const desk=createDesk()
  const host='127.0.0.1:'+port
  const assets=new Map([['/',['index.html','text/html']],['/app.js',['app.js','text/javascript']],['/style.css',['style.css','text/css']]])
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')
    res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'")
    const fail=code=>{res.writeHead(code);res.end()}
    if(req.headers.host!==host || (req.headers.origin && req.headers.origin!=='http://'+host)) return fail(403)
    const asset=assets.get(req.url)
    if(req.method==='GET' && asset) {
      res.setHeader('Content-Type',asset[1]+'; charset=utf-8')
      return res.end(readFileSync(new URL('./web/'+asset[0],import.meta.url)))
    }
    if(req.method!=='POST'||!['/ask','/revoke'].includes(req.url)) return fail(404)
    const token=/^Bearer (\S+)$/.exec(req.headers.authorization)?.[1]
    try {
      let body=''
      req.setEncoding('utf8')
      for await(const chunk of req) {
        body+=chunk
        if(body.length>2048) return fail(413)
      }
      const result=req.url==='/ask'?desk.ask(token,JSON.parse(body).question):desk.revoke(token)
      res.setHeader('Content-Type','application/json')
      res.end(JSON.stringify(result??{}))
    } catch(e) {fail(e.message==='unauthorized'?403:400)}
  })
  server.listen(port,'127.0.0.1')
  return {server,desk}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const port=Number(process.argv[2]||21700)
  const {server,desk}=start(port)
  server.once('listening',()=>{
    console.log('Synthetic sessions • keep each link with its user')
    for(const id of ['manager','hire']) console.log(id,'http://127.0.0.1:'+port+'/#'+desk[id])
  })
}
