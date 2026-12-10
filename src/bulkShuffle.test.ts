import {describe,expect,it} from 'vitest';
import example from '../docs/examples/example.talus.json';
import {masterSchema,type MasterTest,type Group,type Slot} from './model';
import {applyBulkShuffle} from './bulkShuffle';
import {generateVersions} from './generate';

function fixture():MasterTest {
 const m=masterSchema.parse(example);
 const s=m.sections[0];
 const slot=s.items[0] as Slot;
 slot.shufflePosition=false;
 slot.variants[0].shuffleChoices=false;
 const group=s.items[1] as Group;
 group.shuffleWithinGroup=false;
 // A grouped choice alternative must be included in bulk choice edits,
 // without changing its group's internal sequence or its latent pin flag.
 const child=group.items[0];
 child.shufflePosition=false;
 child.variants.push({...slot.variants[0],id:'group-alt',choices:slot.variants[0].choices.map(c=>({...c,id:'group-'+c.id})),correctChoiceIds:slot.variants[0].correctChoiceIds.map(id=>'group-'+id)});
 m.sections.push({...s,id:'other-section',title:'Other',shuffleQuestions:false,items:[{...slot,id:'other-slot',variants:slot.variants.map(v=>({...v,id:'other-'+v.id,choices:v.choices.map(c=>({...c,id:'other-'+c.id})),correctChoiceIds:v.correctChoiceIds.map(id=>'other-'+id)}))}]});
 return m;
}

describe('bulk shuffle editing',()=>{
 it('enables all applicable controls without altering group settings or content',()=>{
  const m=fixture(),before=JSON.stringify(m);
  const next=applyBulkShuffle(m,null,{sections:'on',positions:'on',choices:'on'});
  expect(next.sections.every(s=>s.shuffleQuestions)).toBe(true);
  for(const s of next.sections)for(const item of s.items){
   if(item.kind==='slot')expect(item.shufflePosition).toBe(true);
   else{
    expect(item.shuffleWithinGroup).toBe(false);
    expect(item.items[0].shufflePosition).toBe(false);
    expect(item.sharedHtml).toBe((m.sections[0].items[1] as Group).sharedHtml);
   }
   for(const slot of item.kind==='slot'?[item]:item.items)
    for(const v of slot.variants)if(v.type==='singleChoice'||v.type==='multipleSelect')expect(v.shuffleChoices).toBe(true);
  }
  expect(JSON.stringify(m)).toBe(before);
 });
 it('applies only to the selected section, including all choice alternatives',()=>{
  const m=fixture();
  const next=applyBulkShuffle(m,m.sections[0].id,{sections:'off',positions:'off',choices:'off'});
  expect(next.sections[1]).toBe(m.sections[1]);
  const section=next.sections[0],slot=section.items[0] as Slot,group=section.items[1] as Group;
  expect(section.shuffleQuestions).toBe(false);
  expect(slot.shufflePosition).toBe(false);
  expect(slot.variants.every(v=>!v.shuffleChoices)).toBe(true);
  expect(group.items[0].variants[1].shuffleChoices).toBe(false);
  expect(group.items[0].variants[0]).toEqual((m.sections[0].items[1] as Group).items[0].variants[0]);
  expect(group.shuffleWithinGroup).toBe(false);
  const versions=generateVersions(next,6,'bulk-test');
  for(const v of versions){
   const entries=v.sections[0].questions;
   expect(entries.map(q=>q.slotId)).toEqual([slot.id,...group.items.map(q=>q.id)]);
   for(const q of entries){
    const source=[slot,...group.items].flatMap(x=>x.variants).find(x=>x.id===q.variantId)!;
    expect(q.choices.map(c=>c.id)).toEqual(source.choices.map(c=>c.id));
    expect(q.correctChoiceIds).toEqual(source.correctChoiceIds);
   }
  }
 });
 it('treats a literal section id of all as a section, not the entire assessment',()=>{
  const m=fixture();
  m.sections[0].id='all';
  const next=applyBulkShuffle(m,'all',{sections:'off',positions:'on',choices:'on'});
  expect(next.sections[0].shuffleQuestions).toBe(false);
  expect(next.sections[1]).toBe(m.sections[1]);
 });
 it('leaves unchanged options, non-applicable targets and no-op edits untouched',()=>{
  const m=fixture(),keep={sections:'keep',positions:'keep',choices:'keep'} as const;
  expect(applyBulkShuffle(m,null,keep)).toBe(m);
  expect(applyBulkShuffle(m,'missing',{...keep,choices:'off'})).toBe(m);
  const next=applyBulkShuffle(m,null,{...keep,choices:'off'});
  expect(applyBulkShuffle(next,null,{...keep,choices:'off'})).toBe(next);
  expect(next.sections.map(s=>s.shuffleQuestions)).toEqual(m.sections.map(s=>s.shuffleQuestions));
 });
});
