import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {readFileSync} from 'node:fs'
const p=spawn(process.execPath,[process.env.LOCALAPPDATA+'/npm-cache/_npx/86170c4cd1c5da32/node_modules/@playwright/mcp/cli.js','--headless','--isolated','--viewport-size','1120x630','--output-dir','tmp'])
let id=0; const lines=createInterface({input:p.stdout})[Symbol.asyncIterator]()
p.stderr.pipe(process.stderr)
async function req(method,params) {
 p.stdin.write(JSON.stringify({jsonrpc:'2.0',id:++id,method,params})+'\n')
 for(;;){let x=JSON.parse((await lines.next()).value);if(x.id===id)return x.result??x.error}
}
await req('initialize',{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'review',version:'1'}})
p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n')
const code=readFileSync('tmp/routes.txt','utf8')
const result=await req('tools/call',{name:'browser_run_code_unsafe',arguments:{code}})
console.log(result.content?.[0]?.text?.slice(0,600)??result)
p.stdin.end()
