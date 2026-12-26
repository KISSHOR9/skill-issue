import {test} from 'node:test'
import assert from 'node:assert/strict'
import worker from './worker.mjs'
const site='https://game.example'
function call(path,b={},headers={},e={DB:{}}){
 return worker.fetch(new Request(site+'/api/'+path,{method:'POST',headers:{origin:site,'content-type':'application/json',cookie:'__Host-si=stub',...headers},body:JSON.stringify(b)}),e)
}
test('unconfigured deployment is closed',async()=>{
 assert.deepEqual(await (await call('config',{}, {},{})).json(),{accounts:false,payments:false,ads:false})
 assert.equal((await call('create-order',{}, {},{})).status,503)
 assert.equal((await call('wallet',{}, {origin:'https://other.example'})).status,403)
})
