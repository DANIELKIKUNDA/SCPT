const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']})
 try{
 await Promise.all([390,1250].map(async width=>{
 const page=await b.newPage({viewport:{width,height:860}})
 page.setDefaultTimeout(3500)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('file://'+process.cwd()+'/livraison18/SCPT-Ateliers-18.html')
 assert.equal(await page.locator('option').count(),15,errors.join(','))
 for(let i=0;i<15;i++){
 await page.selectOption('#topics',String(i))
 if(i<3){
 const code=page.locator('#code')
 await code.fill((await code.inputValue()).replace('20','30'))
 await page.click('#exec')
 assert.ok((await page.locator('svg').textContent()).includes('450'))
 }
 if([0,3,4].includes(i))await page.screenshot({path:'screen-'+width+'-'+i+'.png'})
 await page.click('#start')
 await page.click('#step')
 await page.click('#orientation')
 await page.click('#orientation')
 assert.equal(await page.locator('svg text').count()>6,true)
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 await page.selectOption('#topics','0')
 await page.fill('#code','int a = System.exit(0);')
 assert.ok(await page.isDisabled('#exec'))
 await page.click('#reset')
 await page.click('#play')
 await page.waitForTimeout(400)
 await page.click('#play')
 assert.ok(+await page.inputValue('#time')>0)
 assert.deepEqual(errors,[])
 console.log('OK',width)
 }))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
