import assert from 'node:assert/strict';
import {test} from 'node:test';
import {splitDays,resolveDays,shiftDay,readScore,validateBatch,importedScore,withBatchScore} from '../lib/batch-diary';
import {emptyContent,type Entry} from '../shared/diary';
test('bulk diary: sequential weeks, year boundaries, exact text, explicit mood and safe limits',()=>{

const text=['周一 整理需求 6','周二 和设计过稿 7.5','周三 做访谈 7.5','周四 讨论方案 7.5','周五 写周报 7','周六 看书 7','周日 散步 7','周一 定了计划 7','周二 约了老师','周三 完成复盘'].join('\n\n');
const sections=splitDays(text);assert.equal(sections.length,10);
assert.deepEqual(sections.map(s=>s.score),[6,7.5,7.5,7.5,7,7,7,7,null,null]);
assert.deepEqual(resolveDays(sections,'2026-11-16'),Array.from({length:10},(_,i)=>shiftDay('2026-11-16',i)));
assert.throws(()=>resolveDays(sections,''),/第一天/);assert.throws(()=>resolveDays(sections,'2026-11-17'),/星期/);
assert.equal(resolveDays(splitDays('周五 散步\n周一 看书'),'2026-12-25')[1],'2026-12-28');
assert.equal(resolveDays(splitDays('周一 散步\n周一 看书'),'2026-12-28')[1],'2027-01-04');
assert.deepEqual(resolveDays(splitDays('12月31日 散步\n1月1日 看书'),'2026-12-31'),['2026-12-31','2027-01-01']);
assert.deepEqual(resolveDays(splitDays('2026-11-16 散步\n2026-11-18 看书'),'2026-11-16'),['2026-11-16','2026-11-18']);
assert.throws(()=>resolveDays(splitDays('2026-11-16 散步\n2026-11-15 看书'),'2026-11-16'),/顺序/);
assert.throws(()=>resolveDays(splitDays('2026-02-30 散步\n2026-03-01 看书'),'2026-02-30'));
assert.equal(splitDays('开头不能丢\n周一 散步\n周二 看书').length,0);
const multiline=splitDays('周一 散步\n补充一段话\n\n周二 看书');assert.equal(multiline[0].text,'周一 散步\n补充一段话');
for(const t of ['工资30-40w','生成3min','买了7个苹果','评分11','晚上18:30','用时 30'])assert.equal(readScore(t),null,t);
assert.equal(readScore('心情 7.5 分'),7.5);assert.equal(readScore('很累 0'),0);assert.equal(readScore('心情10'),10);
const rows=sections.map((s,i)=>({id:String(i),date:shiftDay('2026-11-16',i),text:s.text,score:s.score}));validateBatch(rows);
assert.throws(()=>validateBatch([{...rows[0]}, {...rows[1],date:rows[0].date}]),/同一天/);
assert.throws(()=>validateBatch(rows.map(r=>({...r,score:11}))),/0—10/);
assert.throws(()=>validateBatch(rows.map(r=>({...r,text:'a'.repeat(2001)})),2000),/2000/);
const empty=emptyContent(),guess={...empty,mood:'放松',moodScore:8,moodSource:'ai' as const};
assert.equal(importedScore(guess,empty,[{batchScore:null}]).moodScore,null);
assert.equal(importedScore(guess,empty,[{batchScore:7.5}]).moodScore,7.5);
assert.equal(importedScore(guess,{...empty,moodScore:6,moodSource:'self'},[{batchScore:null}]).moodScore,6);
assert.equal(importedScore(guess,empty,[{}]).moodScore,8);
const base:Entry={...empty,date:'2026-11-16',version:1,messages:[],updatedAt:'now',aiState:'pending' as const,syncState:'synced' as const};
const scored=withBatchScore(base,7.5);assert.equal(scored.moodScore,7.5);assert.equal(scored.aiSnapshot?.moodScore,7.5);assert.equal(withBatchScore(scored,null).moodScore,7.5);

});
