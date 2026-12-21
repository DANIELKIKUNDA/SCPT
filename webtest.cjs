const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
 try{await Promise.all([390,1280].map(async width=>{
 const page=await browser.newPage({viewport:{width,height:880}})
 page.setDefaultTimeout(4000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('file://'+process.cwd()+'/SCPT-Sciences-18-3.html')
 assert.deepEqual(errors,[])
 const results=['452,39','300','16','12','10100','400']
 for(const [i,value] of results.entries()){
 await page.selectOption('#choice',String(15+i))
 await page.click('#reset');await page.click('#next')
 await page.click('#flip');await page.click('#flip')
 assert.ok(await page.locator('svg text').count()>6)
 await page.evaluate(()=>scrollTo(0,0))
 if([1,4].includes(i))await page.screenshot({path:'lab-'+i+'-'+width+'.png',fullPage:true})
 await page.click('#mode')
 await page.fill('#answer','1');await page.click('form button.primary')
 assert.ok(await page.isHidden('#solution'))
 await page.fill('#answer',value);await page.click('form button.primary')
 assert.ok(await page.isVisible('#solution'))
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.locator('#settings input').first().press('ArrowLeft')
 assert.ok(await page.isHidden('#solution'))
 await page.click('#restore')
 await page.click('#mode')
 }
 await page.click('#play')
 await page.waitForTimeout(350)
 await page.click('#play')
 assert.ok(+await page.inputValue('#seek')>0)
 assert.deepEqual(errors,[])
 console.log('PASS FRAMES WEB',width)
 }))}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})