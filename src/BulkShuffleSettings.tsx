import {useState} from 'react';
import {EMPTY_BULK_SHUFFLE,type BulkShuffleSettings as Settings,type BulkToggle} from './bulkShuffle';

export function BulkShuffleSettings({section,onApply}:{
 section?:{id:string;title:string};
 onApply:(scope:'all'|string,settings:Settings)=>void;
}){
 const [scope,setScope]=useState<'all'|'section'>('all');
 const [settings,setSettings]=useState<Settings>(EMPTY_BULK_SHUFFLE);
 const actualScope=scope==='section'&&section?section.id:'all';
 const field=(key:keyof Settings,label:string)=><label>{label}
  <select value={settings[key]} onChange={event=>setSettings(prev=>({...prev,[key]:event.target.value as BulkToggle}))}>
   <option value="keep">Unchanged</option>
   <option value="on">Enable all</option>
   <option value="off">Disable all</option>
  </select>
 </label>;
 return <section className="panel bulk-shuffle" aria-label="Bulk shuffle settings">
  <h2>Bulk shuffle settings</h2>
  <label>Apply to<select value={scope==='section'&&section?'section':'all'} onChange={event=>setScope(event.target.value as 'all'|'section')}>
   <option value="all">Entire assessment</option>
   {section&&<option value="section">Current section — {section.title||'Untitled section'}</option>}
  </select></label>
  {field('sections','Shuffle questions within sections')}
  {field('positions','Allow ungrouped questions to move')}
  {field('choices','Shuffle answer choices for all alternatives')}
  <p className="help">Changes only the chosen settings. Shared question groups stay intact; their internal shuffle setting is unchanged. Answer-choice edits include grouped questions. Individual settings remain editable afterward.</p>
  <button type="button" className="secondary full" disabled={Object.values(settings).every(value=>value==='keep')} onClick={()=>{
   onApply(actualScope,settings);
   setSettings(EMPTY_BULK_SHUFFLE);
  }}>Apply bulk settings</button>
 </section>;
}
