/** Move keyboard focus as well as the viewport. Targets stay mounted for editing. */
export function PaneLinks({targets}:{targets:Record<string,string>}){
  return <nav className="pane-links" aria-label="Jump to pane">
    {Object.entries(targets).map(([label,id])=>
      <button key={id} type="button" aria-controls={id} onClick={()=>{
        const pane=document.getElementById(id);
        pane?.focus({preventScroll:true});
        pane?.scrollIntoView({block:'start'});
      }}>{label}</button>)}
  </nav>;
}
