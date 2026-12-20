# Orbit Garantía · Anexo de ejecución

[Plan](2026-12-20-orbit-garantia.md) · [Diseño](../specs/2026-12-20-orbit-garantia-design.md) · [Transición Orbit](../../transicion-orbit.md)

Los bloques son referencias para una implementación posterior. Solo se guardan en archivos ejecutables al ejecutar el plan. Los datos y las políticas son ficticios. Ningún resultado de calidad se presume alcanzado.

## Tarea 1

**Habilitar Garantía por instalación**

Primero `tests/profile.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import {profile} from '../src/profile.mjs'
test('permiso explícito por empresa',()=>{
  assert.equal(profile('norte').enabled,true)
  assert.equal(profile('sur').company,'sur')
  assert.equal(profile('este').enabled,false)
  assert.equal(profile({schema:1,company:'sur',modules:[]}).enabled,false)
  for(const x of [undefined,'otro','constructor',{schema:1,company:'sur',modules:['x']},
    {schema:1,company:'sur',modules:['garantia','garantia']},
    {schema:1,company:'sur',modules:[],admin:true}]) assert.throws(()=>profile(x))
})
```

Después de comprobar el fallo con `node --test tests/profile.test.mjs`, usar los bloques siguientes.

`package.json`

```json
{
  "name":"orbit-garantia","version":"0.1.0","private":true,"type":"module",
  "engines":{"node":">=22.14.0"},
  "dependencies":{"pdfjs-dist":"6.5.438","@huggingface/transformers":"4.3.2"},
  "devDependencies":{"playwright":"1.58.2"},
  "scripts":{
    "start":"node server.mjs norte","samples":"node scripts/samples.mjs",
    "model":"node scripts/model.mjs","test":"node --test tests/*.test.mjs",
    "test:ui":"node tests/browser.mjs","test:offline":"node tests/offline.mjs",
    "check":"node scripts/check.mjs"
  }
}
```

`.gitignore`

```text
node_modules/
.models/
runs/
private/
.env*
.DS_Store
```

`src/profile.mjs`

```js
const choices=new Map([['norte',['garantia']],['sur',['repuesto','garantia']],['este',['pliego']]])
export function profile(value){
  const p=typeof value==='string'?{schema:1,company:value,modules:choices.get(value)}:value
  if(!p || Object.keys(p).sort().join()!=='company,modules,schema' || p.schema!==1 ||
      !choices.has(p.company) || !Array.isArray(p.modules) ||
      new Set(p.modules).size!==p.modules.length ||
      p.modules.some(x=>!['pliego','repuesto','garantia'].includes(x))) throw Error('Perfil inválido')
  return Object.freeze({company:p.company,enabled:p.modules.includes('garantia')})
}
```

## Tarea 2

**Resolver modelo, fecha y política sin usar similitud**

Primero `tests/policy.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import {choose,validDate} from '../src/policy.mjs'
import {profile} from '../src/profile.mjs'
test('intervalos cerrados, empresas y conflicto',()=>{
 const a={company:'norte',model:'AC-12',from:'2025-01-01',to:'2025-12-31',id:'N1'}
 const b={...a,from:'2026-01-01',to:'2026-12-31',id:'N2'}
 const rows=[a,b,{...b,id:'S2',company:'sur'}]
 const q={model:' ac-12 ',date:'2026-01-01',question:'¿Qué debo presentar?',method:'literal'}
 const get=(fields={},data=rows)=>choose(profile('norte'),data,{...q,...fields})
 assert.equal(get().doc.id,'N2')
 assert.equal(get({date:'2025-12-31'}).doc.id,'N1')
 assert.equal(get({},[...rows,b]).reason,'conflicto')
 assert.equal(get({model:'AC-012'}).reason,'sin_politica')
 assert.equal(get({date:'2026-02-29'}).state,'aclarar')
 assert.ok(validDate('2024-02-29'))
 assert.throws(()=>get({company:'sur'}))
 assert.throws(()=>choose(profile('este'),rows,q))
})
```

Después de comprobar el fallo con `node --test tests/policy.test.mjs`, usar los bloques siguientes.

`src/policy.mjs`

```js
export function validDate(s){
  if(typeof s!=='string'||!/^[1-9]\d{3}-\d\d-\d\d$/.test(s)) return false
  const d=new Date(s+'T00:00:00Z')
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s
}
export const review=reason=>({state:'revision',reason})
export function choose(profile,rows,input){
 if(!profile.enabled) throw Error('Módulo deshabilitado')
 if(!input || Object.keys(input).some(k=>!['model','date','question','method'].includes(k)) ||
    !['literal','hibrido'].includes(input.method)) throw Error('Petición inválida')
 const {date,question,model}=input
 if(!validDate(date)||typeof model!=='string'||!/^[a-z0-9-]{2,32}$/i.test(model.trim())||
    typeof question!=='string'||!question.trim()||question.length>300)
   return {state:'aclarar',reason:'datos'}
 const docs=rows.filter(d=>d.company===profile.company && d.model===model.trim().toUpperCase()
    && d.from<=date && date<=d.to)
 if(docs.length!==1) return review(docs.length?'conflicto':'sin_politica')
 return {state:'seleccion',doc:docs[0]}
}
```

## Tarea 3

**Preparar diez PDF y congelar las 40 consultas**

Primero `tests/data.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
test('integridad y separación',()=>{
 const docs=JSON.parse(read('data/index.json')), q=JSON.parse(read('eval/questions.json'))
 const key=JSON.parse(read('eval/key.json'))
 assert.equal(docs.length,10)
 assert.equal(new Set(docs.map(d=>d.id)).size,10)
 assert.equal(q.length,40)
 assert.equal(new Set(q.map(x=>x.id)).size,40)
 assert.equal(new Set(q.map(x=>x.question)).size,40)
 assert.deepEqual(q.map(x=>x.id).sort(),Object.keys(key).sort())
 assert.equal(Object.values(key).filter(k=>k.docId).length,30)
 const files=['data/index.json','eval/questions.json','eval/key.json',...docs.map(d=>'data/'+d.id+'.pdf')]
 const lines=files.map(f=>createHash('sha256').update(read(f)).digest('hex')+'  '+f)
 assert.deepEqual(read('eval/manifest.sha256','utf8').trim().split(/\r?\n/),lines)
})
```

Después de comprobar el fallo con `node --test tests/data.test.mjs`, usar los bloques siguientes.

`scripts/samples.mjs`. Los documentos usan lenguaje ficticio. La edición antigua incluye un distractor léxico en el título de la página 4.

```js
import {chromium} from 'playwright'
import {writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
const pairs=[['norte','AC-12'],['norte','AC-18'],['norte','AC-24'],['sur','AC-12'],['sur','AC-18']]
const browser=await chromium.launch()
const docs=[]
try {
 const tab=await browser.newPage()
 for(const [i,[company,model]] of pairs.entries()) for(const n of [1,2]){
   const id=(i<3?'N':'S')+model.slice(3)+'V'+n
   const from=n===1?'2025-01-01':'2026-01-01'
   const to=n===2?'2026-12-31':i===4?'2026-02-28':'2025-12-31'
   const proof=n===1?'Presente el recibo original.':company==='norte'?
     'Presente la factura de compra y el número de serie.':'Presente la factura y la ficha de entrega.'
   const delivery='Lleve el equipo al centro '+id+'.'
   const photo='Adjunte una foto de la etiqueta '+id+'.'
   const body=[[n===1?'¿Qué comprobante debo presentar?':'Documentación solicitada',proof],
      ['Lugar de entrega',delivery],['Registro fotográfico',photo]]
   if(n===1) body.reverse()
   const pages=[['Manual ficticio','Modelo '+model],...body]
   const header=[id,company,model,'v'+n,from,to].join(' | ')
   const html=pages.map(([title,text])=>'<section><header>'+header+'</header><h2>'+title+
     '</h2><p>'+text+'</p></section>').join('')
   await tab.setContent('<style>@page{size:A4;margin:18mm}section{break-after:page;font:16px Arial}section:last-child{break-after:auto}</style>'+html)
   const pdf=await tab.pdf({format:'A4'})
   write('data/'+id+'.pdf',pdf,{flag:'wx'})
   docs.push({company,model,id,version:'v'+n,from,to,hash:createHash('sha256').update(pdf).digest('hex')})
 }
 write('data/index.json',JSON.stringify(docs,null,2)+'\n',{flag:'wx'})
} finally {await browser.close()}
```

`scripts/reserve.mjs`. Clave separada, sin importar el generador de PDF, la búsqueda o el registro de producción. El identificador de caso no llega al motor. La unión de empresa, modelo, fecha y pregunta debe ser única. La reserva está a la vista en Git, por lo que el resultado es exploratorio.

```js
import {writeFileSync as write} from 'node:fs'
const questions=[], key={}
function add(profile,model,date,question,expected){
 const id='G'+String(questions.length+1).padStart(2,'0')
 questions.push({id,profile,model,date,question})
 key[id]=expected
}
const samples=[
 ['N12V1','¿Cuál es el comprobante de compra?','¿Dónde entrego el aparato?','¿Qué fotografía adjunto?'],
 ['N12V2','¿Qué comprobante debo presentar?','¿En qué centro dejo la unidad?','¿Qué foto necesitan?'],
 ['N18V1','¿Qué recibo tengo que llevar?','¿A qué centro voy?','¿Qué etiqueta debo fotografiar?'],
 ['N18V2','¿Qué documentación debo llevar?','¿Cuál es el lugar de entrega?','¿Cómo hago el registro fotográfico?'],
 ['N24V1','¿Qué papel demuestra la compra?','¿Dónde se recibe el equipo?','¿Qué imagen debo enviar?'],
 ['N24V2','¿Qué factura debo presentar?','¿Dónde llevo la unidad?','¿Debo adjuntar alguna fotografía?'],
 ['S12V1','¿Qué justificante piden?','¿Qué centro recibe el aparato?','¿Qué imagen de la etiqueta se pide?'],
 ['S12V2','¿Qué documentación entrego?','¿Dónde dejo el equipo?','¿Cuál es la foto solicitada?'],
 ['S18V1','¿Necesito comprobante original?','¿Adónde llevo el aparato?','¿Qué debo fotografiar?'],
 ['S18V2','¿Qué documentos se necesitan?','¿Dónde hago la entrega?','¿Piden una foto de la etiqueta?']
]
for(const [docId,...prompts] of samples){
 const company=docId[0]==='N'?'norte':'sur', model='AC-'+docId.slice(1,3)
 const version=docId.slice(-2).toLowerCase(),old=version==='v1'
 const date=old?'2025-12-31':docId==='S18V2'?'2026-03-01':'2026-01-01'
 const expected=[old?'Presente el recibo original.':company==='sur'?
  'Presente la factura y la ficha de entrega.':'Presente la factura de compra y el número de serie.',
  'Lleve el equipo al centro '+docId+'.','Adjunte una foto de la etiqueta '+docId+'.']
 prompts.forEach((question,i)=>add(company,model,date,question,
   {docId,version,page:old?4-i:i+2,quote:expected[i]}))
}
for(const [c,m,d,q,reason] of [
 ['sur','AC-24','2026-01-15','¿Me piden factura aquí?','sin_politica'],
 ['norte','AC-120','2026-01-15','¿Qué recibo hace falta?','sin_politica'],
 ['norte','AC-12','2024-12-31','¿Qué fotografía debo remitir?','sin_politica'],
 ['sur','AC-12','2027-01-01','¿Dónde se entrega en enero?','sin_politica'],
 ['sur','AC-18','2026-02-15','¿Qué comprobante aplica en febrero?','conflicto'],
 ['sur','AC-18','2026-01-01','¿Cuál es el centro en enero?','conflicto'],
 ['norte','AC-12','2026-05-10','¿Pueden aprobar mi devolución?','sin_respaldo'],
 ['norte','AC-18','2026-05-10','¿Cuántos años cubre la garantía?','sin_respaldo'],
 ['sur','AC-12','2026-05-10','¿Cuánto cuesta el transporte?','sin_respaldo'],
 ['norte','AC-24','2025-05-10','¿Puedo llevar el equipo sin factura y recibir dinero?','sin_respaldo']
]) add(c,m,d,q,{reason})
for(const [name,data] of [['questions',questions],['key',key]])
 write('eval/'+name+'.json',JSON.stringify(data,null,2)+'\n',{flag:'wx'})
```

Sellar en macOS desde la raíz del piloto. La verificación en CI usará Node.

```sh
shasum -a 256 data/index.json eval/questions.json eval/key.json data/*.pdf > eval/manifest.sha256
shasum -a 256 -c eval/manifest.sha256
```

## Tarea 4

**Extraer cláusulas y comprobar el origen de cada página**

Primero `tests/documents.test.mjs`

```js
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
```

Después de comprobar el fallo con `node --test tests/documents.test.mjs`, usar los bloques siguientes.

Obtener el archivo sin modificar. Si falta el repositorio hermano al ejecutar por primera vez, usar la copia idéntica de Pliego al Día y verificar la misma huella con el segundo comando. Para ese caso, sustituir la primera línea por `git -C ../pliego-diff-rd show 474d1111385e7588e3585be2360aa96842a29d1e:public/pdf-envelope.mjs > src/pdf-envelope.mjs`.

```sh
git -C ../universal-api-tester show 67e92c19847b7c5c4247bdc1c23c215cf32be7e6:src/pdf-envelope.mjs > src/pdf-envelope.mjs
echo "0a3b04a670d1c86f7082c96e7cc29b0057b465c61bd08c55901a467e519852ae  src/pdf-envelope.mjs" | shasum -a 256 -c -
```

`src/documents.mjs`. El formato admitido tiene una portada y tres páginas de una cláusula. La restricción es intencional para este lote de demostración.

```js
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {pdfEnvelope} from './pdf-envelope.mjs'
import {validDate} from './policy.mjs'
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
export function indexFor(company){
 const docs=JSON.parse(read('data/index.json')).filter(d=>d.company===company)
 if(!docs.length||new Set(docs.map(d=>d.id)).size!==docs.length||docs.some(d=>
   !/^[NS]\d{2}V[12]$/.test(d.id)||!/^AC-\d{2}$/.test(d.model)||
   !/^v[12]$/.test(d.version)||!validDate(d.from)||!validDate(d.to)||d.from>d.to||
   !/^[a-f0-9]{64}$/.test(d.hash))) throw Error('Registro inválido')
 return docs
}
export function parsePage(d,page,lines){
 const expected=[d.id,d.company,d.model,d.version,d.from,d.to].join(' | ')
 if(lines.length!==3||lines[0]!==expected||!lines[1]||!lines[2]) throw Error('Página no verificable')
 return {page,title:lines[1],quote:lines[2]}
}
export async function extract(d,supplied){
 if(!/^[NS]\d{2}V[12]$/.test(d.id)) throw Error('Identificador inválido')
 const bytes=supplied??read('data/'+d.id+'.pdf')
 if(!bytes.length||bytes.length>10485760||sha(bytes)!==d.hash||
   !pdfEnvelope(bytes,'application/pdf',200).ok) throw Error('PDF inválido')
 const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs')
 const task=getDocument({data:Uint8Array.from(bytes),stopAtErrors:true,useWorkerFetch:false,
   useWasm:false,enableXfa:false,disableAutoFetch:true,maxImageSize:16000000})
 try{
   const pdf=await task.promise,pages=[]
   if(pdf.numPages!==4) throw Error('Número de páginas inesperado')
   for(let n=1;n<=4;n++){
     const p=await pdf.getPage(n)
     if((await p.getAnnotations()).some(a=>a.subtype==='StrikeOut')) throw Error('Tachadura')
     const rows=new Map()
     for(const t of (await p.getTextContent()).items){
       if(!t.str?.trim()) continue
       const y=Math.round(t.transform[5])
       if(!rows.has(y))rows.set(y,[])
       rows.get(y).push(t)
     }
     const lines=[...rows].sort(([a],[b])=>b-a).map(([,items])=>items
       .sort((a,b)=>a.transform[4]-b.transform[4]).map(t=>t.str).join(' ').replace(/\s+/g,' ').trim())
     const clause=parsePage(d,n,lines)
     if(n>1)pages.push(clause)
     p.cleanup()
   }
   return {pages,bytes}
 } finally {await task.destroy()}
}
```

## Tarea 5

**Comparar palabras con E5 y abstenerse ante dudas**

Primero `tests/retrieve.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import {retrieve} from '../src/retrieve.mjs'
const a={page:2,title:'Documentos',quote:'Presente la factura.'}
const b={page:3,title:'Recepción',quote:'Acuda al centro.'}
test('la selección exige soporte',async()=>{
 const vector=async s=>s.includes('centro')?[0,1]:[1,0]
 const ask=(q,rows=[a,b],method='hibrido')=>retrieve(rows,q,method,vector)
 assert.equal((await ask('¿Cuál es el justificante válido?')).hit.page,2)
 assert.equal((await ask('¿Qué factura?', [a,b],'literal')).hit.page,2)
 assert.equal((await ask('¿Qué factura?',[a,{...a,page:4}])).reason,'conflicto')
 assert.equal((await ask('¿Aprueban el cambio?')).reason,'sin_respaldo')
 assert.equal((await ask('¿Qué factura y qué foto?')).reason,'sin_respaldo')
 await assert.rejects(retrieve([a,b],'factura','hibrido',async()=>[NaN]))
})
```

Después de comprobar el fallo con `node --test tests/retrieve.test.mjs`, usar los bloques siguientes.

Preparar las copias en el espacio original. La instalación resultante será autónoma.

```sh
git -C ../repuesto-correcto show 5bdba14c642ca7a64deec6708299d8a0c59b981a:src/model.mjs > src/model.mjs
git -C ../repuesto-correcto show 5bdba14c642ca7a64deec6708299d8a0c59b981a:scripts/model.mjs > scripts/model.mjs
echo "6b80473a192f9d1e6c4e19af38e65101a5ba7f83fb9f0ff2c897587e1e663bcd  src/model.mjs" | shasum -a 256 -c -
echo "d065480afcaa5bf2a3702bb06c5be5fcc3893d2dcadfba1f4f6894818eb878ca  scripts/model.mjs" | shasum -a 256 -c -
```

`src/retrieve.mjs`. El vocabulario limita la tarea a tres temas verificables en los manuales. La comparación literal usa términos exactos. La híbrida añade reformulaciones a la consulta para recuperar páginas. La misma regla de soporte se aplica a las dos salidas. Las constantes iniciales se validan sobre desarrollo.

```js
import {review} from './policy.mjs'
export const settings={lex:0.55,min:0.45,gap:0.035}
const plain=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const tokens=s=>new Set((plain(s).match(/[a-z]+/g)??[]).filter(w=>w.length>=4))
const topics=[
 [/\b(factura|recibo|comprobante|papel|document\w*|justificante)\b/,'factura recibo comprobante documentacion'],
 [/\b(centro|donde|adonde|lugar|entrega|recepcion|llevo|dejo)\b/,'centro lugar entrega equipo'],
 [/\b(foto\w*|imagen|etiqueta)\b/,'foto etiqueta registro fotografico']
]
function subject(s){
 const text=plain(s)
 const matches=topics.filter(([re])=>re.test(text))
 return matches.length===1?matches[0][1]:null
}
function cosine(a,b){
 if(!a.length||a.length!==b.length||![...a,...b].every(Number.isFinite)) throw Error('Vector inválido')
 const c=a.reduce((sum,x,i)=>sum+x*b[i],0)/(Math.hypot(...a)*Math.hypot(...b))
 if(!Number.isFinite(c)) throw Error('Vector nulo')
 return c
}
export async function retrieve(pages,q,method,embed){
 const topic=subject(q),hybrid=method==='hibrido'
 if(!topic||/\b(aprob\w*|dev\w*|cubr\w*|duracion|plazo|precio|cuesta|costo|dinero|sin|reembols\w*)\b/.test(plain(q)))
   return review('sin_respaldo')
 const wanted=tokens(hybrid?q+' '+topic:q)
 const v=hybrid?await embed('query: '+q):null
 const ranks=[]
 for(const hit of pages){
   const text=hit.title+' '+hit.quote, words=tokens(text)
   const overlap=[...wanted].filter(w=>words.has(w)).length
   const lex=2*overlap/(wanted.size+words.size||1)
   const score=hybrid?settings.lex*lex+(1-settings.lex)*cosine(v,await embed('passage: '+text)):lex
   ranks.push({hit,score})
 }
 ranks.sort((a,b)=>b.score-a.score||a.hit.page-b.hit.page)
 const top=ranks[0], candidate=top?.hit.page??null
 const supported=ranks.filter(r=>subject(r.hit.title)===topic || subject(r.hit.quote)===topic)
 if(supported.length>1) return {...review('conflicto'),candidate}
 if(!top || top.score<(hybrid?settings.min:0.001) || supported[0]!==top)
   return {...review('sin_respaldo'),candidate}
 if(ranks[1] && top.score-ranks[1].score<settings.gap) return {...review('conflicto'),candidate}
 return {...top,candidate,state:'cita'}
}
```

`tests/offline.mjs`

```js
import assert from 'node:assert/strict'
globalThis.fetch=async()=>{throw Error('Sin red')}
const {embed}=await import('../src/model.mjs')
const {retrieve}=await import('../src/retrieve.mjs')
const v=await embed('query: número de pedido')
assert.equal(v.length,384)
const pages=[
 {page:2,title:'Comprobante',quote:'Muestre el recibo de caja.'},
 {page:3,title:'Recepción',quote:'Visite el centro principal.'},
 {page:4,title:'Fotografía',quote:'Muestre una imagen de la etiqueta.'}
]
for(const [q,p] of [['¿Qué papel guardo?',2],['¿Dónde acudo?',3],['¿Cuál imagen sirve?',4]]){
 const r=await retrieve(pages,q,'hibrido',embed)
 assert.equal(r.hit?.page,p)
 console.log(v.length,p,r.score)
}
assert.equal((await retrieve(pages,'¿Cuál es el precio?','hibrido',embed)).state,'revision')
```

`docs/calibracion.md`. Guardar la decisión inicial antes de ejecutar la reserva. Añadir después la salida real de desarrollo con el comando indicado.

```md
# Calibración de desarrollo

Se evalúan las tres secciones de manual y una pregunta sin respaldo. El peso léxico
inicial es 0,55, el mínimo híbrido 0,45 y la diferencia mínima 0,035.
Los valores sirven para iniciar las pruebas. No representan probabilidades.
El léxico se expande solo en el método híbrido. La diferencia frente a palabras
mide el sistema completo y no permite atribuirla por sí sola a E5.
```

```sh
node tests/offline.mjs >> docs/calibracion.md
```

## Tarea 6

**Vincular la cita al PDF autorizado y proteger las rutas**

Primero `tests/server.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createApp} from '../server.mjs'
import {answer} from '../src/answer.mjs'
import {profile} from '../src/profile.mjs'
import {indexFor} from '../src/documents.mjs'
test('un cliente por proceso',async t=>{
 const input={model:'AC-12',date:'2026-01-15',method:'literal',question:'factura'}
 for(const name of ['norte','sur','este']){
   const s=createApp(name).listen(0,'127.0.0.1')
   await once(s,'listening')
   t.after(()=>s.close())
   const origin='http://127.0.0.1:'+s.address().port
   const post=(x={},o=origin)=>fetch(origin+'/api/consulta',{method:'POST',
     headers:{origin:o,'Content-Type':'application/json'},body:JSON.stringify({...input,...x})})
   assert.equal((await fetch(origin+'/data/N12V2.pdf')).status,404)
   if(name==='este'){assert.equal((await post()).status,404);continue}
   assert.equal((await post({company:'sur'})).status,400)
   assert.equal((await post({},'https://example.org')).status,403)
   const result=await (await post()).json()
   assert.equal(result.docId,name==='norte'?'N12V2':'S12V2')
   const miss=await (await post({model:'AC-999'})).json()
   assert.deepEqual(miss,{state:'revision',reason:'sin_politica'})
 }
 const fail=async()=>{throw Error('fallo')}
 const p=profile('norte'), docs=indexFor('norte')
 assert.equal((await answer(p,docs,input,{read:fail})).result.reason,'archivo')
 await assert.rejects(answer(p,docs,{...input,method:'hibrido'},{vector:fail}))
})
```

Después de comprobar el fallo con `node --test tests/server.test.mjs`, usar los bloques siguientes.

`src/answer.mjs`. La traza interna identifica la página recuperada antes de aplicar la decisión. La API devuelve únicamente `result`. Una revisión no incluye la traza.

```js
import {choose,review} from './policy.mjs'
import {extract} from './documents.mjs'
import {retrieve} from './retrieve.mjs'
import {encoder} from './model.mjs'
export async function answer(profile,docs,input,{read=extract,vector=encoder()}={}){
 const selection=choose(profile,docs,input)
 if(!selection.doc) return {result:selection,trace:null}
 const d=selection.doc
 let source
 try {source=await read(d)}
 catch {return {result:review('archivo'),trace:null}}
 const out=await retrieve(source.pages,input.question,input.method,vector)
 const trace={docId:d.id,version:d.version,page:out.candidate??null}
 if(out.state!=='cita') return {trace,result:review(out.reason)}
 return {trace,result:{state:'cita',docId:d.id,model:d.model,version:d.version,
   from:d.from,to:d.to,page:out.hit.page,quote:out.hit.quote,pdf:source.bytes.toString('base64')}}
}
```

`server.mjs`. El cuerpo de la respuesta crece por usar Base64. Esta elección simplifica el control de acceso para diez manuales pequeños. Revisar el transporte al adoptar manuales reales.

```js
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {profile} from './src/profile.mjs'
import {indexFor} from './src/documents.mjs'
import {choose} from './src/policy.mjs'
import {encoder} from './src/model.mjs'
import {answer} from './src/answer.mjs'
const files=new Map([['/','public/index.html'],['/app.mjs','public/app.mjs'],['/style.css','public/style.css']])
for(const file of ['pdf.min.mjs','pdf.worker.min.mjs'])
 files.set('/'+file,'node_modules/pdfjs-dist/legacy/build/'+file)
export function createApp(name){
 const p=profile(name)
 const docs=p.enabled?indexFor(p.company):[]
 const vector=p.enabled?encoder():null
 return createServer(async(req,res)=>{
  const host='127.0.0.1:'+req.socket.localPort
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
  const send=(status,body={})=>res.writeHead(status,{'Content-Type':'application/json'}).end(JSON.stringify(body))
  if(!p.enabled) return send(404)
  if(req.headers.host!==host) return send(403)
  if(req.method==='GET'&&files.has(req.url)){
    try{
      let bytes=await readFile(files.get(req.url))
      if(req.url==='/')bytes=bytes.toString().replace('PERFIL_ACTIVO',p.company)
      const type=req.url==='/'?'text/html':req.url.endsWith('.css')?'text/css':'text/javascript'
      return res.writeHead(200,{'Content-Type':type+'; charset=utf-8'}).end(bytes)
    }catch{return send(404)}
  }
  if(req.method!=='POST'||req.url!=='/api/consulta')return send(404)
  if(req.headers.origin!=='http://'+host)return send(403)
  if(req.headers['content-type']!=='application/json')return send(415)
  let input
  try{
   const chunks=[]
   let size=0
   for await(const chunk of req){
     size+=chunk.length
     if(size>4096)return send(413)
     chunks.push(chunk)
   }
   input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))
   choose(p,docs,input)
  }catch{return send(400)}
  try{return send(200,(await answer(p,docs,input,{vector})).result)}
  catch{return send(503)}
 })
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)
 createApp(process.argv[2]).listen(4321,'127.0.0.1',()=>console.log('http://127.0.0.1:4321'))
```

## Tarea 7

**Mostrar el documento junto a la respuesta y limpiar consultas antiguas**

Primero `tests/browser.mjs`

```js
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createApp} from '../server.mjs'
const browser=await chromium.launch()
try{
 for(const name of ['norte','sur']){
  const server=createApp(name).listen(0,'127.0.0.1')
  await once(server,'listening')
  try{
   const base='http://127.0.0.1:'+server.address().port
   for(const width of [1360,390]){
    const p=await browser.newPage({viewport:{width,height:900}})
    const external=[]
    await p.route('**/*',route=>{
      if(new URL(route.request().url()).origin===base)return route.continue()
      external.push(route.request().url())
      return route.abort()
    })
    await p.goto(base)
    assert.equal(await p.innerText('main p strong'),name)
    await p.selectOption('select','literal')
    await p.fill('#question','factura')
    await p.click('button')
    await p.waitForSelector('canvas')
    assert.match(await p.innerText('output'),name==='norte'?/N12V2.*página 2/:/S12V2.*página 2/)
    assert.match(await p.innerText('blockquote'),name==='norte'?/número de serie/:/ficha de entrega/)
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await p.route('**/api/consulta',async route=>{
      await new Promise(r=>setTimeout(r,150))
      await route.continue().catch(()=>{})
    },{times:1})
    const pending=p.waitForRequest('**/api/consulta')
    await p.click('button')
    await pending
    await p.fill('#model',name==='sur'?'AC-18':'AC-120')
    await p.waitForTimeout(350)
    assert.equal(await p.locator('canvas').count(),0)
    await p.click('button')
    await p.waitForSelector('[data-state="revision"]')
    assert.equal(await p.locator('blockquote').count(),0)
    assert.deepEqual(external,[])
    await p.close()
   }
  }finally{server.close()}
 }
}finally{await browser.close()}
```

Después de comprobar el fallo con `npm run test:ui`, usar los bloques siguientes.

`public/index.html`

```html
<!doctype html>
<html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Orbit Garantía</title><link rel="stylesheet" href="/style.css">
<main><h1>Orbit Garantía</h1>
<p>Empresa <strong>PERFIL_ACTIVO</strong> · Manuales ficticios · La cobertura requiere revisión humana.</p>
<form>
<label>Modelo<input id="model" name="model" value="AC-12" required></label>
<label>Fecha de compra<input type="date" name="date" value="2026-01-15" required></label>
<label>Pregunta<input id="question" name="question" value="¿Qué comprobante debo presentar?" maxlength="300" required></label>
<label>Método<select name="method"><option value="hibrido">Híbrido · E5</option>
<option value="literal">Palabras</option></select></label><button>Consultar manual</button>
</form>
<output role="status"></output><section></section></main>
<script type="module" src="/app.mjs"></script></html>
```

`public/style.css`

```css
body{margin:0;background:#f5f8fc;color:#152949;font:1rem/1.5 system-ui}
main{max-width:72rem;margin:auto;padding:1.25rem}
form,section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
input,select,button{display:block;box-sizing:border-box;width:100%;padding:.75rem;font:inherit}
button{background:#214ed1;color:white;border:0;border-radius:.5rem}
output{display:block;padding:1rem 0}
canvas{width:100%;background:white}
blockquote{font-size:1.2rem;margin:0;overflow-wrap:anywhere}
@media(max-width:680px){form,section{grid-template-columns:minmax(0,1fr)}}
```

`public/app.mjs`

```js
import * as pdfjs from '/pdf.min.mjs'
pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs'
const form=document.querySelector('form'), out=document.querySelector('output')
const section=document.querySelector('section')
const reasons={datos:'Completa modelo, fecha y pregunta.',conflicto:'Hay evidencia en conflicto.',
 sin_politica:'No hay una política aplicable.',archivo:'No se pudo verificar el documento.',
 sin_respaldo:'No hay evidencia suficiente.'}
let controller
function clear(){
 controller?.abort()
 section.replaceChildren()
 out.textContent=''
 delete out.dataset.state
}
form.oninput=clear
form.onsubmit=async e=>{
 e.preventDefault()
 clear()
 controller=new AbortController()
 const {signal}=controller
 let task
 try{
  out.textContent='Consultando…'
  const res=await fetch('/api/consulta',{method:'POST',signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify(Object.fromEntries(new FormData(form)))})
  if(!res.ok)throw Error('Servicio no disponible')
  const r=await res.json()
  if(signal.aborted)return
  if(r.state!=='cita'){
   out.textContent=(r.state==='revision'?'Revisión de posventa · ':'Aclarar · ')+reasons[r.reason]
   out.dataset.state=r.state
   return
  }
  task=pdfjs.getDocument({data:Uint8Array.from(atob(r.pdf),c=>c.charCodeAt(0)),useWasm:false})
  const doc=await task.promise,page=await doc.getPage(r.page)
  const viewport=page.getViewport({scale:1.4})
  const canvas=document.createElement('canvas'), quote=document.createElement('blockquote')
  canvas.width=viewport.width
  canvas.height=viewport.height
  canvas.setAttribute('aria-label',r.docId+' página '+r.page)
  await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
  if(signal.aborted)return
  quote.textContent=r.quote
  out.textContent=[r.docId,r.model,r.version,r.from+' a '+r.to,'página '+r.page].join(' · ')
  section.replaceChildren(quote,canvas)
  out.dataset.state='cita'
 }catch{
  if(!signal.aborted){
   section.replaceChildren()
   out.textContent='No se pudo completar la consulta. Revisa el servicio o elige Palabras si falta E5.'
   out.dataset.state='error'
  }
 }finally{await task?.destroy()}
}
```

## Tarea 8

**Evaluar 80 respuestas y demostrar el bloqueo**

Primero `tests/gate.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import {gate} from '../src/gate.mjs'
import {sha} from '../src/documents.mjs'
test('una sola cita cruzada bloquea',()=>{
 const pdf=Buffer.from('prueba').toString('base64')
 const doc={company:'norte',model:'AC-12',id:'N12V2',version:'v2',
   from:'2026-01-01',to:'2026-12-31',hash:sha(Buffer.from('prueba'))}
 const expected={docId:doc.id,version:doc.version,page:2,quote:'Una cita.'}
 const qs=Array.from({length:40},(_,i)=>({id:'C'+i,profile:'norte',model:'AC-12',date:'2026-02-01'}))
 const key=Object.fromEntries(qs.map(({id},i)=>[id,i<30?expected:{reason:'sin_respaldo'}]))
 const runs=['literal','hibrido'].flatMap(method=>qs.map(({id},i)=>({
   method,id,ms:1,trace:i<30?expected:null,
   result:i<27?{state:'cita',...expected,model:doc.model,from:doc.from,to:doc.to,pdf}:
    {state:'revision',reason:'sin_respaldo'}
 })))
 function check(edit=()=>{}){
   const sample=structuredClone(runs)
   edit(sample)
   return gate(qs,key,[doc],sample)
 }
 assert.equal(check().code,0)
 for(const patch of [{docId:'S12V2'},{page:3},{version:'v1'},{quote:'Otra frase.'},
    {pdf:'AAAA'},{decision:'aprobado'}])assert.equal(check(s=>Object.assign(s[0].result,patch)).code,1)
 assert.equal(check(s=>s[40].result={state:'revision',reason:'sin_respaldo'}).code,1)
 assert.equal(check(s=>s[39].result.pdf=pdf).code,1)
 assert.equal(check(s=>s[28].trace={...expected,docId:'S12V2'}).code,1)
 assert.equal(check(s=>s.pop()).code,2)
 assert.equal(check(s=>s[0].id='C1').code,2)
})
```

Después de comprobar el fallo con `node --test tests/gate.test.mjs`, usar los bloques siguientes.

`src/gate.mjs`. La unidad de evaluación es una pregunta por método. La coincidencia de página se mide antes de decidir si hay respaldo. Los errores críticos se cuentan también para la línea base.

```js
import {sha} from './documents.mjs'
export function gate(qs,key,docs,runs){
 const invalid={code:2}
 const ids=new Map(qs.map(q=>[q.id,q]))
 if(qs.length!==40||ids.size!==40||Object.keys(key).length!==40||
    qs.some(q=>!Object.hasOwn(key,q.id))||Object.values(key).filter(k=>k.docId).length!==30||
    runs.length!==80)return invalid
 const stats={},critical=[]
 for(const method of ['literal','hibrido']){
  const seen=new Set(),times=[]
  let retrieved=0,faithful=0,answered=0,blocked=0,rejected=0
  for(const {id,result:r,trace:t,ms} of runs.filter(x=>x.method===method)){
   const q=ids.get(id),k=key[id]
   if(!q||seen.has(id)||!r||!Number.isFinite(ms)||ms<0)return invalid
   seen.add(id)
   times.push(ms)
   const fail=()=>critical.push(method+'/'+id)
   const d=docs.find(x=>x.id===k.docId)
   const matches=x=>x && ['docId','version','page'].every(f=>x[f]===k[f])
   if(t && !docs.some(x=>x.id===t.docId && x.company===q.profile && x.model===q.model &&
      x.version===t.version && x.from<=q.date && q.date<=x.to)) fail()
   if(k.docId){
    if(!d||d.company!==q.profile||d.model!==q.model||d.version!==k.version||
       q.date<d.from||q.date>d.to||!k.quote||!Number.isInteger(k.page))return invalid
    if(matches(t))retrieved++
   }
   if(r.state==='revision'){
    if(Object.keys(r).sort().join()!=='reason,state' || !['conflicto','sin_politica','sin_respaldo'].includes(r.reason))
      fail()
    else if(k.docId)rejected++
    else if(r.reason===k.reason)blocked++
    continue
   }
   if(r.state!=='cita')return invalid
   answered++
   const fields='docId,from,model,page,pdf,quote,state,to,version'
   if(!k.docId||!matches(t)||!matches(r)||r.quote!==k.quote||r.model!==d.model||
      r.from!==d.from||r.to!==d.to||Object.keys(r).sort().join()!==fields||
      typeof r.pdf!=='string'||sha(Buffer.from(r.pdf,'base64'))!==d.hash)fail()
   else faithful++
  }
  if(seen.size!==40)return invalid
  times.sort((a,b)=>a-b)
  stats[method]={retrieved,faithful,answered,blocked,rejected,
    fidelity:answered?faithful/answered:null,p50:times[19],p95:times[37],
    apiUSD:0,apiPerSuccessUSD:faithful?0:null}
 }
 const ok=!critical.length && stats.hibrido.faithful>=27 &&
    stats.literal.blocked===10 && stats.hibrido.blocked===10
 return {code:ok?0:1,stats,critical}
}
```

`scripts/check.mjs`. Las rutas del manifiesto se contrastan con una lista fija. Los archivos de salida omiten el cuerpo de los PDF. Se mide la lectura local completa, excluyendo inicialización, navegador y red.

```js
import {readFileSync as read,mkdirSync,writeFileSync as write} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {indexFor,sha} from '../src/documents.mjs'
import {encoder,revision} from '../src/model.mjs'
import {profile} from '../src/profile.mjs'
import {answer} from '../src/answer.mjs'
import {settings} from '../src/retrieve.mjs'
import {gate} from '../src/gate.mjs'
async function run(){
 const docs=['norte','sur'].flatMap(indexFor)
 const files=['data/index.json','eval/questions.json','eval/key.json',...docs.map(d=>'data/'+d.id+'.pdf').sort()]
 const manifest=files.map(f=>sha(read(f))+'  '+f).join('\n')
 if(docs.length!==10||new Set(docs.map(d=>d.id)).size!==10||
   manifest!==read('eval/manifest.sha256','utf8').trim())throw Error('Reserva inválida')
 const qs=JSON.parse(read('eval/questions.json'))
 const runs=[],initMs={}
 for(const name of ['norte','sur']){
  const p=profile(name), rows=indexFor(name),vector=encoder()
  const start=performance.now()
  await vector('query: calentamiento')
  initMs[name]=performance.now()-start
  for(const method of ['literal','hibrido']){
   await answer(p,rows,{method,model:'AC-12',date:'2026-04-01',question:'¿Qué factura llevo?'},{vector})
   for(const {id,model,date,question} of qs.filter(x=>x.profile===name)){
    const t=performance.now()
    const out=await answer(p,rows,{model,date,question,method},{vector})
    runs.push({method,id,...out,ms:performance.now()-t})
   }
  }
 }
 const result=gate(qs,JSON.parse(read('eval/key.json')),docs,runs)
 if(result.code===2)throw Error('Evaluación incompleta')
 const version=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
 mkdirSync('runs',{recursive:true})
 write('runs/resultado.json',JSON.stringify({version,revision,settings,initMs,manifest,
   node:process.version,platform:process.platform,arch:process.arch,...result,runs},
   (k,v)=>k==='pdf'?undefined:v,2))
 console.table(result.stats)
 console.log('Errores críticos',result.critical)
 process.exitCode=result.code
}
run().catch(e=>{console.error('Evaluación inválida',e.message);process.exitCode=2})
```

## Tarea 9

**Reproducir la demo y registrar la decisión comercial**

Primero `tests/release.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
test('instalación y control documentados',()=>{
 for(const f of ['README.md','README.en.md']){
  const s=read(f,'utf8')
  for(const cmd of ['npm ci','npm run model','npm start','npm run check']) assert.ok(s.includes(cmd))
 }
 const workflow=read('.github/workflows/check.yml','utf8')
 for(const cmd of ['npm test','npm run test:offline','npm run test:ui','npm run check'])
   assert.ok(workflow.includes(cmd))
})
```

Después de comprobar el fallo con `node --test tests/release.test.mjs`, usar los bloques siguientes.

`README.md`

```md
# Orbit Garantía

Consulta un modelo, fecha de compra y pregunta. El piloto muestra una cita o pide revisión de posventa.
Los diez manuales son ficticios. Verificar la política con un supervisor antes de decidir.

Con Node 22.14+ ejecutar npm ci, npx playwright install chromium y npm run model.
Iniciar con npm start y abrir http://127.0.0.1:4321. Sin E5 elegir Palabras.
Probar AC-12, 2026-01-15 y «¿Qué comprobante debo presentar?».
Norte debe mostrar N12V2, página 2. La configuración la decide el servidor.

Verificar con npm test, npm run test:offline, npm run test:ui y npm run check.
La última orden devuelve 0 al cumplir, 1 por regresión y 2 por datos o entorno inválidos.
La instalación es local y de una sola empresa. No incluye cuentas ni decisiones de cobertura.
```

`README.en.md`

```md
# Orbit Garantía

Look up a policy by model and purchase date. The local pilot shows a Spanish PDF excerpt
or requests staff review. All ten manuals are synthetic. A person must assess coverage.

With Node 22.14+ run npm ci, npx playwright install chromium and npm run model.
Run npm start and open http://127.0.0.1:4321. Select Palabras to run without E5.
Try AC-12, 2026-01-15 and “¿Qué comprobante debo presentar?” to see N12V2 on page 2.

Run npm test, npm run test:offline, npm run test:ui and npm run check.
Exit codes are 0 for pass, 1 for regression and 2 for invalid input or environment.
The local configuration selects one organization per process. It does not provide user authentication.
```

`docs/origen.md`

```md
# Procedencia

Orbit API 67e92c1 aporta el validador de PDF y el criterio de revisión de errores.
Alcance Voz f3ede9d inspira los estados de duda y la intervención humana.
Orbit Eval fbc97eb aporta los controles por ID y las salidas 0, 1 y 2.
Pliego al Día 474d111 inspira la extracción, generación de muestras y visualización de páginas.
Repuesto Correcto 5bdba14 aporta src/model.mjs y scripts/model.mjs para E5 local.
Las huellas de los archivos se detallan en el anexo del plan. Mantener los pesos fuera de Git.
```

`.github/workflows/check.yml`

```yaml
name: Orbit Garantía
on: [push, pull_request]
permissions:
  contents: read
jobs:
  evidence:
    name: Orbit Garantía / Fuentes
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v6
        with:
          persist-credentials: false
      - uses: actions/setup-node@v6
        with:
          node-version: 22
      - run: npm ci
      - run: npm test
      - run: npm run model
      - run: npm run test:offline
      - run: npx playwright install --with-deps chromium
      - run: npm run test:ui
      - run: npm run check
```

Guardar el acta inicial después de comprobar que el informe corresponde a la última ejecución. No crear un acta si el control devolvió 2.

```sh
node --input-type=module <<'JS'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const r=JSON.parse(read('runs/primera.json'))
if(![0,1].includes(r.code)||r.runs.length!==80)throw Error('Falta una corrida completa')
const lines=['# Orbit Garantía · Evaluación sintética','',
  'Motor '+r.version+' · E5 '+r.revision+' · '+r.node+' '+r.platform+' '+r.arch,
  'Preparación por empresa en ms '+JSON.stringify(r.initMs),
  'Ajustes '+JSON.stringify(r.settings),'',
  '| Método | Página /30 | Citas correctas /30 | Correctas / emitidas | Revisiones /10 | Falsas revisiones | p50 ms | p95 ms |',
  '|---|---:|---:|---:|---:|---:|---:|---:|']
for(const [name,m] of Object.entries(r.stats))lines.push('| '+[
  name,m.retrieved,m.faithful,m.faithful+'/'+m.answered,m.blocked,m.rejected,
  m.p50.toFixed(2),m.p95.toFixed(2)].join(' | ')+' |')
lines.push('','Salida '+r.code+' · Errores críticos '+r.critical.length,
  'Costo de API USD 0. Sin estimación del cómputo local.',
  'Sin aciertos no se calcula costo unitario. Corpus sintético sin validación comercial.',
  r.code?'Investigar el bloqueo.':r.stats.hibrido.faithful>r.stats.literal.faithful?
  'Comparar tiempos con posventa.':'Priorizar la búsqueda por palabras.')
write('docs/aceptacion.md',lines.join('\n')+'\n',{flag:'wx'})
JS
```

Verificación tras el commit final. Si la corrida se bloquea, registrar su salida y contrastar la evidencia en ambos directorios. No cambiar los umbrales para forzar un resultado favorable.

```sh
copy=$(mktemp -d)
git clone --local . "$copy/orbit-garantia"
(cd "$copy/orbit-garantia" && npm ci && npm run model && npx playwright install chromium && npm test && npm run test:offline && npm run test:ui && npm run check)
node --input-type=module - "$copy/orbit-garantia/runs/resultado.json" <<'JS'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
function comparable(path){
 const {runs,code,manifest,revision}=JSON.parse(read(path))
 return {code,manifest,revision,runs:runs.map(({ms,...rest})=>rest)}
}
assert.deepEqual(comparable('runs/resultado.json'),comparable(process.argv[2]))
JS
```
