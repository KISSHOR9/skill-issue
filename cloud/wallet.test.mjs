import {PGlite} from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const db=new PGlite()
await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key);")
await db.exec(fs.readFileSync('wallet.sql','utf8'))
const id='11111111-1111-1111-1111-111111111111'
await db.exec("insert into auth.users values ('"+id+"'); insert into si_orders values ('o','"+id+"',2000,null,now())")
const capture="select si_capture('o','p',2000,null)"
await assert.rejects(db.exec("select si_capture('o','p',80000,null)"))
await db.exec(capture+';'+capture)
await assert.rejects(db.exec("select si_capture('o','other',2000,null)"))
const unlock="select si_unlock('"+id+"','skip:1')"
await db.exec(unlock+';'+unlock)
await assert.rejects(db.exec("select si_unlock('"+id+"','robot')"))
assert.equal((await db.query('select balance from si_wallet')).rows[0].balance,12)
await db.exec('set role authenticated')
await assert.rejects(db.exec(capture))
await assert.rejects(db.exec('select * from si_wallet'))
await db.close()
console.log('Postgres replay, spend and permission tests passed')
