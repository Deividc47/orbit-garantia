import test from 'node:test'
import assert from 'node:assert/strict'
import {indexFor,extract,parsePage} from '../src/documents.mjs'
test('la fuente pertenece a su instalación',async()=>{
 const docs=['norte','sur'].flatMap(indexFor)
 assert.equal(docs.length,10)
 for(const d of docs) {
   const result=await extract(d)
   assert.deepEqual(result.pages.map(p=>p.page),[2,3,4])
   await assert.rejects(extract({...d,hash:'0'.repeat(64)}))
 }
 const doc=docs[0]
 assert.throws(()=>parsePage(doc,2,['otra empresa','Título','Texto.']))
 assert.throws(()=>parsePage(doc,3,[]))
 await assert.rejects(extract(doc,Buffer.alloc(10485761)))
})
