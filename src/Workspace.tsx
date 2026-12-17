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
  select:(index:number,id:string)=>void; addSection:()=>void; addQuestion:()=>void;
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
    if(event.key==='F2'&&!rows[index].classList.contains('section-row')){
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
    ['assessment','Test',p.assessment],
    ['section','Section',p.section],
    ['shuffle','Bulk Shuffle',p.shuffle]
  ] as const;
  const section=p.sections[p.index];
  const total=p.sections.reduce((n,s)=>n+slotsOf(s).length,0);
  useLayoutEffect(()=>{editor.current?.scrollTo(0,0);},[p.slot?.id,section?.id]);
  function selectQuestion(id:string){
    p.select(p.index,id);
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
      <div className="side-title">Assessment<button title="Add section" aria-label="Add section" onClick={p.addSection}>+</button></div>
      {p.sections.map((s,i)=>{
        const active=i===p.index, slots=slotsOf(s);
        const row=(q:Slot)=><button key={q.id} className={'side-item '+(p.slot?.id===q.id?'selected':'')}
          aria-current={p.slot?.id===q.id?'true':undefined}
          title="F2 to edit · Escape from prompt to return" aria-keyshortcuts="F2" onClick={()=>selectQuestion(q.id)}>Question {slots.indexOf(q)+1} <small>{q.variants.length} alt.</small></button>;
        return <div key={s.id}>
          <button className={'side-item section-row '+(active?'selected':'')} aria-expanded={active}
            onClick={()=>p.select(i,slots[0]?.id??'')}>
            <span aria-hidden="true">{active?'▾':'▸'}</span><span>{s.title||'Untitled section'}</span><small>{slots.length}</small>
          </button>
          {active&&<div className="question-rows">
            {s.items.map(item=>item.kind==='group'?<div className="group-nav" key={item.id}>
              <div>Shared question group</div>{item.items.map(row)}</div>:row(item))}
            <button className="secondary full" title="Add question" onClick={p.addQuestion}>+ Question</button>
          </div>}
        </div>;
      })}
      <button className="secondary full add-section" onClick={p.addSection}>+ Section</button>
    </aside>
    <Divider/>
    <main id="editor" tabIndex={-1} className="editor-area" ref={editor} onKeyDown={event=>{
      if(event.key==='Escape'&&!event.nativeEvent.isComposing&&
         (event.target as HTMLElement).matches('[role="textbox"][aria-label="Question stem"]')){
        event.preventDefault();
        outline.current?.querySelector<HTMLButtonElement>('[aria-current="true"]')?.focus();
      }
    }}>{p.children}</main>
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
