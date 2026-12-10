import {isChoiceType,type MasterTest,type Slot,type TestItem,type Section} from './model';

export type BulkToggle = 'keep'|'on'|'off';
export interface BulkShuffleSettings {
 sections:BulkToggle;
 positions:BulkToggle;
 choices:BulkToggle;
}
export const EMPTY_BULK_SHUFFLE:BulkShuffleSettings={sections:'keep',positions:'keep',choices:'keep'};

function setting(current:boolean,action:BulkToggle):boolean {
 return action==='keep'?current:action==='on';
}

/** Bulk editing, not a runtime override. Preserve the existing group rules:
 * group members move together, and their internal order has its own switch. */
export function applyBulkShuffle(master:MasterTest,scope:'all'|string,settings:BulkShuffleSettings):MasterTest {
 function editSlot(slot:Slot,grouped:boolean):Slot {
  const shufflePosition=grouped?slot.shufflePosition:setting(slot.shufflePosition,settings.positions);
  const variants=slot.variants.map(v=>{
   if(!isChoiceType(v.type))return v;
   const shuffleChoices=setting(v.shuffleChoices,settings.choices);
   return shuffleChoices===v.shuffleChoices?v:{...v,shuffleChoices};
  });
  return shufflePosition===slot.shufflePosition&&variants.every((v,i)=>v===slot.variants[i])
   ?slot:{...slot,shufflePosition,variants};
 }
 function editItem(item:TestItem):TestItem {
  if(item.kind==='slot')return editSlot(item,false);
  const items=item.items.map(s=>editSlot(s,true));
  return items.every((s,i)=>s===item.items[i])?item:{...item,items};
 }
 function editSection(section:Section):Section {
  if(scope!=='all'&&section.id!==scope)return section;
  const shuffleQuestions=setting(section.shuffleQuestions,settings.sections);
  const items=section.items.map(editItem);
  return shuffleQuestions===section.shuffleQuestions&&items.every((item,i)=>item===section.items[i])
   ?section:{...section,shuffleQuestions,items};
 }
 const sections=master.sections.map(editSection);
 return sections.every((s,i)=>s===master.sections[i])?master:{...master,sections};
}
