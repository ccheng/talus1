import { PaneLinks } from './PaneLinks';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { slotsOf, type Section, type Slot } from './model';

function Divider({right=false}: {right?:boolean}) {
  const min=right?260:160, ceiling=right?440:340, initial=right?300:210;
  const [max,setMax]=useState(ceiling);
  const [requested,setWidth]=useState(initial);
  const width=Math.min(max,requested);
  const drag=useRef({x:0,width});
  const direction=right?-1:1;
  const limit=(n:number)=>setWidth(Math.max(min,Math.min(max,n)));
  const handle=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const parent=handle.current!.parentElement!;
    const observer=new ResizeObserver(([entry])=>{
      const available=Math.floor(entry.contentRect.width*(right?0.32:0.24));
      setMax(Math.max(min,Math.min(ceiling,available)));
    });
    observer.observe(parent);
    return ()=>observer.disconnect();
  },[right,ceiling,min]);
  useLayoutEffect(()=>{
    handle.current?.parentElement?.style.setProperty(right?'--inspector':'--outline',width+'px');
  },[right,width]);
  return <div ref={handle} className="divider" role="separator" tabIndex={0}
    aria-label={right?'Inspector width':'Outline width'} aria-orientation="vertical"
    aria-valuemin={min} aria-valuemax={max} aria-valuenow={width}
    title="Drag or use arrow keys. Double-click to reset."
    onDoubleClick={()=>setWidth(initial)}
    onPointerDown={e=>{
      if(e.button!==0)return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current={x:e.clientX,width};
    }}
    onPointerMove={e=>{
      if(e.currentTarget.hasPointerCapture(e.pointerId))
        limit(drag.current.width+direction*(e.clientX-drag.current.x));
    }}
    onKeyDown={e=>{
      if(e.key==='Home')limit(min);
      else if(e.key==='End')limit(max);
      else if(e.key==='ArrowLeft'||e.key==='ArrowRight')limit(width+direction*(e.key==='ArrowLeft'?-10:10));
      else return;
      e.preventDefault();
    }}/>;
}

type Props={
  sections:Section[]; index:number; slot?:Slot; errors:number; saved:string;
  select:(index:number,id:string)=>void; addSection:()=>void; view:'assessment'|'section'|'group'|'question'; groupId:string;
  selectGroup:(index:number,id:string)=>void;selectSection:(index:number)=>void;
  selectAssessment:()=>void;append:(index:number,grouped:boolean)=>void;
  combine:(first:string,last:string)=>void;
  children:ReactNode; assessment:ReactNode; section:ReactNode; shuffle:ReactNode;
  footer:ReactNode; generation:ReactNode; question:ReactNode;
};

export function Workspace(p:Props) {
  const outline=useRef<HTMLElement>(null);
  const editRequested=useRef(false);
  function navigate(event:React.KeyboardEvent<HTMLElement>){
    if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    const rows=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('.side-item'));
    const index=rows.indexOf(event.target as HTMLButtonElement);
    if(index<0)return;
    if(event.key==='F2'&&rows[index].classList.contains('question-row')){
      event.preventDefault();
      editRequested.current=true;
      rows[index].click();
      return;
    }
    const next={ArrowDown:index+1,ArrowUp:index-1,Home:0,End:rows.length-1}[event.key];
    if(next===undefined)return;
    event.preventDefault();
    rows[Math.max(0,Math.min(next,rows.length-1))].focus();
  }
  const editor=useRef<HTMLElement>(null);
  const [active,setActive]=useState(0);
  const panels=[
    ['generation','Versions',<>{p.question}{p.generation}</>],
    ['shuffle','Bulk Shuffle',p.shuffle]
  ] as const;
  const section=p.sections[p.index];
  const total=p.sections.reduce((n,s)=>n+slotsOf(s).length,0);
  const [closed,setClosed]=useState<Set<string>>(()=>new Set(p.sections.filter((_,i)=>i!==p.index).map(s=>s.id)));
  const [end,setEnd]=useState('');
  const [menu,setMenu]=useState<{x:number;y:number}|null>(null);
  const anchor=p.view==='question'?p.slot?.id:undefined;
  const start=section?.items.findIndex(q=>q.id===anchor)??-1;
  const stop=section?.items.findIndex(q=>q.id===end)??-1;
  const range=start>=0&&stop>=0&&start!==stop?
    section.items.slice(Math.min(start,stop),Math.max(start,stop)+1):[];
  const canGroup=range.length>1&&range.every(q=>q.kind==='slot');
  // The picker and Shift-click both stop at existing group boundaries.
  const candidates:Slot[]=[];
  if(start>=0){
    for(const item of section.items.slice(start+1)){
      if(item.kind!=='slot')break;
      candidates.push(item);
    }
  }
  const anchorNumber=section?slotsOf(section).findIndex(q=>q.id===anchor)+1:0;
  const selected=(id:string)=>anchor===id||(canGroup&&range.some(q=>q.id===id));
  function groupRange(){
    if(canGroup)p.combine(range[0].id,range[range.length-1].id);
    setMenu(null);setEnd('');
  }
  function toggle(id:string,label:string){
    return <button className="twisty" aria-label={'Toggle '+label} aria-expanded={!closed.has(id)}
      onClick={()=>setClosed(old=>{
        const next=new Set(old);
        if(!next.delete(id))next.add(id);
        return next;
      })}>{closed.has(id)?'▸':'▾'}</button>;
  }
  useLayoutEffect(()=>{
    setEnd('');setMenu(null);
    editor.current?.scrollTo(0,0);
    setClosed(old=>{
      const next=new Set(old);
      if(section)next.delete(section.id);
      if(p.view==='group')next.delete(p.groupId);
      if(anchor)for(const item of section.items)
        if(item.kind==='group'&&item.items.some(q=>q.id===anchor))next.delete(item.id);
      return next;
    });
  },[p.view,anchor,section?.id,p.groupId]);
  function selectQuestion(index:number,id:string,shift:boolean){
    if(shift&&index===p.index&&start>=0){
      const at=section.items.findIndex(q=>q.id===id);
      if(at>=0&&section.items.slice(Math.min(start,at),Math.max(start,at)+1).every(q=>q.kind==='slot')){
        setEnd(id);return;
      }
    }
    setEnd('');setMenu(null);p.select(index,id);
    const focus=editRequested.current;
    editRequested.current=false;
    requestAnimationFrame(()=>{
      if(focus)editor.current?.querySelector<HTMLElement>('[aria-label="Question stem"][role="textbox"]')?.focus();
      else if(window.matchMedia('(max-width:959px), (max-height:519px)').matches)
        editor.current?.scrollIntoView({block:'start'});
    });
  }
  return <div className="workspace">
    <PaneLinks targets={{Outline:'outline',Editor:'editor',Inspector:'inspector'}}/>
    <aside ref={outline} id="outline" tabIndex={-1} onKeyDown={navigate} className="sidebar" aria-label="Assessment outline">
      <div className="tree-line">
        <button className={'side-item root-row '+(p.view==='assessment'?'selected':'')}
          aria-current={p.view==='assessment'||undefined} onClick={p.selectAssessment}>Assessment</button>
        <button className="secondary" title="Add section" aria-label="Add section" onClick={p.addSection}>+</button>
      </div>
      {p.sections.map((s,i)=>{
        const current=i===p.index,slots=slotsOf(s);
        const sectionSelected=current&&p.view==='section';
        let groupNumber=0;
        const row=(q:Slot)=><button key={q.id}
          className={'side-item question-row '+(current&&selected(q.id)?'selected':'')}
          aria-current={current&&anchor===q.id||undefined}
          aria-pressed={current&&selected(q.id)}
          title="Shift-click to select a range · F2 to edit" aria-keyshortcuts="F2"
          onContextMenu={e=>{
            if(current&&canGroup&&selected(q.id)){
              e.preventDefault();setMenu({x:Math.min(e.clientX,window.innerWidth-160),y:Math.min(e.clientY,window.innerHeight-52)});
            }
          }}
          onClick={e=>selectQuestion(i,q.id,e.shiftKey)}>Question {slots.indexOf(q)+1} <small>{q.variants.length} alt.</small></button>;
        return <div key={s.id} role="group" aria-label={s.title||'Untitled section'}>
          <div className="tree-line">
            {toggle(s.id,'section '+(i+1))}
            <button className={'side-item section-row '+(sectionSelected?'selected':'')}
              aria-current={sectionSelected||undefined} onClick={()=>p.selectSection(i)}>
              <span>{s.title||'Untitled section'}</span><small>{slots.length}</small>
            </button>
          </div>
          {!closed.has(s.id)&&<div className="question-rows">
            {s.items.map(item=>{
              if(item.kind==='slot')return row(item);
              const label='Group '+(++groupNumber);
              const chosen=current&&p.view==='group'&&item.id===p.groupId;
              return <div className="group-nav" key={item.id}>
                <div className="tree-line">{toggle(item.id,label)}
                  <button className={'side-item group-row '+(chosen?'selected':'')}
                    aria-current={chosen||undefined} onClick={()=>p.selectGroup(i,item.id)}>
                    {label}<small>{item.items.length}</small>
                  </button>
                </div>
                {!closed.has(item.id)&&item.items.map(row)}
              </div>;
            })}
            <div className="tree-actions">
              <button className="secondary" title="Add question" onClick={()=>p.append(i,false)}>+ Question</button>
              <button className="secondary" onClick={()=>p.append(i,true)}>+ Group</button>
            </div>
          </div>}
        </div>;
      })}
      <button className="secondary full add-section" onClick={p.addSection}>+ Section</button>
      {menu&&canGroup&&<div className="context-menu" style={{left:menu.x,top:menu.y}} role="menu">
        <button autoFocus role="menuitem" onBlur={()=>setMenu(null)}
          onKeyDown={e=>{if(e.key==='Escape')setMenu(null);}}
          onClick={groupRange}>Group questions</button>
      </div>}
    </aside>
    <Divider/>
    <main id="editor" tabIndex={-1} className="editor-area" ref={editor} onKeyDown={event=>{
      if(event.key==='Escape'&&!event.nativeEvent.isComposing&&
         (event.target as HTMLElement).matches('[role="textbox"][aria-label="Question stem"]')){
        event.preventDefault();
        outline.current?.querySelector<HTMLButtonElement>('[aria-current="true"]')?.focus();
      }
    }}>
      {p.view==='assessment'?p.assessment:p.view==='section'?p.section:<>
        {candidates.length>0&&
          <div className="range-tool">
            <label>Group through question
              <select value={canGroup?end:''} onChange={e=>setEnd(e.target.value)}>
                <option value="">Choose last question…</option>
                {canGroup&&stop<start&&<option value={end}>Question {slotsOf(section).findIndex(q=>q.id===end)+1}</option>}
                {candidates.map((item,i)=><option key={item.id} value={item.id}>Question {anchorNumber+i+1}</option>)}
              </select>
            </label>
            <button className="secondary" disabled={!canGroup} onClick={groupRange}>Group questions</button>
          </div>}
        {canGroup&&!candidates.length&&<div className="range-tool">
          <button className="secondary" onClick={groupRange}>Group questions</button></div>}
        {p.children}
      </>}
    </main>
    <Divider right/>
    <aside id="inspector" tabIndex={-1} className="rightbar" aria-label="Inspector">
      <div role="tablist" aria-label="Inspector settings">
        {panels.map(([id,label],i)=><button key={id} id={'tab-'+id} role="tab"
          aria-controls={id} aria-selected={active===i} tabIndex={active===i?0:-1}
          onClick={()=>setActive(i)} onKeyDown={event=>{
            if(event.altKey||event.ctrlKey||event.metaKey)return;
            const n=panels.length;
            const next={Home:0,End:n-1,ArrowRight:(i+1)%n,ArrowLeft:(i+n-1)%n}[event.key];
            if(next===undefined)return;
            event.preventDefault();
            setActive(next);
            event.currentTarget.parentElement?.querySelectorAll('button')[next].focus();
          }}>{label}</button>)}
      </div>
      {panels.map(([id,,contents],i)=><div key={id} role="tabpanel" tabIndex={0}
        id={id} aria-labelledby={'tab-'+id} hidden={active!==i}>{contents}</div>)}
      <div className="inspector-footer">{p.footer}</div>
    </aside>
    <footer className="workspace-status">
      <span>{p.sections.length} section{p.sections.length===1?'':'s'} · {total} question{total===1?'':'s'}</span>
      <span>{p.errors?p.errors+' validation issue'+(p.errors===1?'':'s'):'Ready'}</span>
      <span>{p.saved}</span>
    </footer>
  </div>;
}
