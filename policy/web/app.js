const $=selector=>document.querySelector(selector)
const token=location.hash.slice(1)
history.replaceState(null,'','/')
let busy=false
function clearAnswer() {
  $('#source').hidden=true
  $('#page').textContent=$('blockquote').textContent=$('#answer').textContent=$('#cache').textContent=''
}
async function ask(revoke=false) {
  if(busy)return
  busy=true
  clearAnswer()
  $('#state').textContent='Checking access…'
  document.querySelectorAll('button,input').forEach(b=>b.disabled=true)
  async function request(path) {
    const response=await fetch(path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({question:$('#question').value})})
    if(!response.ok) throw Error()
    return response.json()
  }
  try {
    if(revoke) await request('/revoke')
    const r=await request('/ask')
    $('#role').textContent=r.role
    $('#revoke').hidden=r.role!=='manager'
    $('#state').textContent=r.citation?'Answer':'Insufficient evidence'
    $('#cache').textContent=r.cached?'Cache hit':'Fresh search'
    $('#answer').textContent=r.answer
    if(r.citation) {
      $('#source').hidden=false
      $('#page').textContent='Handbook  /  Page '+r.citation.page
      $('blockquote').textContent=r.citation.quote
    }
  }catch{
    $('#state').textContent='Request unavailable'
    $('#answer').textContent='Check your session link and question, then try again.'
  }finally{
    busy=false
    document.querySelectorAll('button,input').forEach(b=>b.disabled=false)
  }
}
$('form').onsubmit=e=>{e.preventDefault();ask()}
$('#revoke').onclick=()=>ask(true)
document.querySelectorAll('.examples button').forEach(b=>b.onclick=()=>{$('#question').value=b.textContent;ask()})
$('#question').oninput=()=>{clearAnswer();$('#state').textContent='Ready'}
window.addEventListener('pagehide',clearAnswer)
if(token)ask()
else $('#answer').textContent='Open your session link from the local launcher.'
