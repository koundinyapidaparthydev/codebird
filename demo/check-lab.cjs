const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{const b=await chromium.launch();try{
await Promise.all([390,1360].map(async width=>{
const p=await b.newPage({viewport:{width,height:952},deviceScaleFactor:.5})
p.setDefaultTimeout(6000)
await p.goto(process.argv[2]||'https://kp-codebird-demo.web.app')
await p.waitForSelector('#scene g')
for(let i=0;i<3;i++){
 await p.locator('#domains button').nth(i).click()
 await p.screenshot({path:'/tmp/cb'+width+i+'.png'})
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 console.log(width,i,await p.innerText('#reading'))
 await p.click('#fix')
 await p.waitForFunction(()=>document.querySelector('#play').textContent==='Replay')
 const patched=await p.innerText('#reading')
 console.log(patched)
 assert.match(patched,[/^0.00 m/,/^ACC 5 /,/w 3.000/][i])
 await p.locator('#scrub').press('Home')
 assert.match(await p.innerText('#tick'),/ 0\//)
}
}))
}finally{await b.close()}})()
