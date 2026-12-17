import DOMPurify from 'dompurify';
import {useState} from 'react';
import {RichEditor} from './Editor';
import {moveAdjacentIntoGroup,moveGroupChildOut,ungroupQuestions,updateGroup} from './groupAuthoring';
import {slotsOf,type Group,type Section,createSlot} from './model';

export function GroupAuthoring({section,group,onEdit,open,onUngroup}:{
 section:Section;group:Group;onEdit:(fn:(section:Section)=>Section)=>void;
 open:(id:string)=>void;onUngroup:(dest:string)=>void;
}){
 const [destination,setDestination]=useState('');
 const [sharedSourceOpen,setSharedSourceOpen]=useState(false);
 const slots=slotsOf(section),number=(id:string)=>slots.findIndex(q=>q.id===id)+1;
 const index=section.items.findIndex(item=>item.id===group.id);
 const children=group.items;
 function move(from:number,to:number){
   onEdit(s=>updateGroup(s,group.id,g=>{
     const items=[...g.items];
     items.splice(to,0,items.splice(from,1)[0]);
     return {...g,items};
   }));
 }
 const range=children.map(item=>number(item.id));
 const hasShared=!!group.sharedHtml.trim();
 const validDestination=destination==='section'||children.some(item=>item.id===destination);
 return <section className="panel group-authoring">
  <h2>Question group {range.length===1?range[0]:range[0]+'–'+range.at(-1)}</h2>
  {group.rangeLabel&&<p className="help">Generated forms show the current question range automatically.</p>}
  {!/<(?:img|table|math)\b/i.test(group.sharedHtml)&&<button className="secondary" onClick={()=>setSharedSourceOpen(open=>!open)}>{sharedSourceOpen?'Close HTML entry':'Add or edit shared HTML source'}</button>}
  <RichEditor allowHtmlSource={sharedSourceOpen} value={group.sharedHtml} placeholder="Shared group material" onChange={sharedHtml=>onEdit(s=>updateGroup(s,group.id,item=>({...item,sharedHtml})))}/>
  <label className="check"><input type="checkbox" checked={group.shuffleWithinGroup}
   onChange={event=>onEdit(s=>updateGroup(s,group.id,item=>({...item,shuffleWithinGroup:event.target.checked})))}/> Shuffle questions within this group</label>
  <div className="panel-heading"><h3>Members</h3>
    <button className="secondary" onClick={()=>{
      const child=createSlot();
      onEdit(s=>updateGroup(s,group.id,g=>({...g,items:[...g.items,child]})));
    }}>Add member</button>
  </div>
  {children.map((q,i)=><div className="member" key={q.id}>
    <button className="secondary" onClick={()=>open(q.id)}>Question {number(q.id)}</button>
    <span className="member-preview">{DOMPurify.sanitize(q.variants[0]?.stem??'',{RETURN_DOM_FRAGMENT:true})?.textContent?.trim()||'Untitled question'}</span>
    <button className="secondary" disabled={!i} aria-label={'Move question '+number(q.id)+' up'} onClick={()=>move(i,i-1)}>↑</button>
    <button className="secondary" disabled={i===children.length-1} aria-label={'Move question '+number(q.id)+' down'} onClick={()=>move(i,i+1)}>↓</button>
    {children.length>1&&(i===0||i===children.length-1)&&<button className="secondary"
     aria-label={'Move question '+number(q.id)+' out of group'} onClick={()=>onEdit(s=>moveGroupChildOut(s,group.id,q.id))}>Move out</button>}
  </div>)}
  <div className="group-actions">
   {section.items[index-1]?.kind==='slot'&&<button className="secondary" onClick={()=>onEdit(s=>moveAdjacentIntoGroup(s,group.id,'before'))}>Include previous question</button>}
   {section.items[index+1]?.kind==='slot'&&<button className="secondary" onClick={()=>onEdit(s=>moveAdjacentIntoGroup(s,group.id,'after'))}>Include next question</button>}
  </div>
  {hasShared&&<label>Keep shared material in<select value={destination} onChange={event=>setDestination(event.target.value)}>
   <option value="">Select where to keep the shared material</option>
   <option value="section">Section instructions</option>
   {children.map(item=><option key={item.id} value={item.id}>Question {number(item.id)} (all alternatives)</option>)}
  </select></label>}
  <button className="secondary" disabled={hasShared&&!validDestination} onClick={()=>{onEdit(s=>ungroupQuestions(s,group.id,destination||undefined));onUngroup(destination);}}>Ungroup questions</button>
 </section>;
}
