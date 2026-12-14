const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const [input, output] = process.argv.slice(2)
const size = fs.statSync(input).size
const block = 50 * 1024 * 1024
const count = Math.ceil(size/block)
if (count < 1 || count > 12) throw new Error('Unexpected encrypted artifact size')
fs.mkdirSync(output,{recursive:true})
const fd = fs.openSync(input,'r')
const hash = crypto.createHash('sha256')
try {
  for(let i=0;i<count;i++){
    const bytes = Buffer.alloc(Math.min(block,size-i*block))
    let offset=0
    while(offset<bytes.length){const n=fs.readSync(fd,bytes,offset,bytes.length-offset,i*block+offset);if(!n)throw new Error('Unexpected EOF');offset+=n}
    const name='part-'+String(i).padStart(2,'0')
    fs.writeFileSync(path.join(output,name),bytes,{flag:'wx'})
    hash.update(bytes)
    console.log(name,bytes.length,crypto.createHash('sha256').update(bytes).digest('hex'))
  }
  console.log('ENCRYPTED_SHA256',hash.digest('hex'),'PARTS',count)
} finally {fs.closeSync(fd)}
