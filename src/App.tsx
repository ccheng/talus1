import { PaneLinks } from './PaneLinks';
import { Workspace } from './Workspace';
import { useEffect,useRef,useState } from 'react';
import DOMPurify from 'dompurify';
import { RichEditor } from './Editor';
import { ImportWorkspace } from './ImportWorkspace';
import { GroupAuthoring } from './GroupAuthoring';
import { BulkShuffleSettings } from './BulkShuffleSettings';
import { applyBulkShuffle } from './bulkShuffle';
import { groupQuestions,removeQuestion } from './groupAuthoring';
import { createMaster,createSection,createSlot,slotsOf,isChoiceType,masterSchema,uid,validateMaster,markLabel,responseLineCount,sectionHeading,wordLayout,DEFAULT_WORD_LAYOUT,type WordLayoutSettings,type QuestionNumbering,type MasterTest,type Section,type Slot,type Variant } from './model';
import { generateVersions,generationRecord,restoreGenerated,type GeneratedVersion } from './generate';
import { download,downloadBytes,exportBackup,fileBase,loadLatest,saveDraftSync,saveMaster } from './storage';
import { exportFilename,versionMarkdown,bundleZip } from './export';
import {versionDocx,docxFilename,bundleDocx} from './docxExport';
import { ReceiptDownloads, ReceiptVerifier } from './ReceiptControls';
import { sha256, type ReceiptFile } from './wordReceiptFiles';

type WordExport = {
  version: string;
  role: ReceiptFile['role'];
  filename: string;
  bytes: Uint8Array;
};

const safe=(html:string)=>({__html:DOMPurify.sanitize(html)});
function savedVersions(master:MasterTest){
 try{return restoreGenerated(master);}
 catch{return [];}
}
export default function App(){
 const [master,setMaster]=useState<MasterTest|null>(null),[saved,setSaved]=useState('Loading…'),[tab,setTab]=useState<'author'|'preview'|'import'>('author');
 const [view,setView]=useState<'assessment'|'section'|'question'|'group'>('assessment');
 const [groupId,setGroupId]=useState('');
 const [sectionIndex,setSectionIndex]=useState(0),[selectedId,setSelectedId]=useState(''),[altIndex,setAltIndex]=useState(0);
 const [count,setCount]=useState(3),[seed,setSeed]=useState('talus-2026'),[versions,setVersions]=useState<GeneratedVersion[]>([]);
 const [importEpoch,setImportEpoch]=useState(0);
 const [exportingWord,setExportingWord]=useState(false);
 const [versionIndex,setVersionIndex]=useState(0),[showKey,setShowKey]=useState(false),[notice,setNotice]=useState('');
 const inputRef=useRef<HTMLInputElement>(null),masterRef=useRef<MasterTest|null>(null),unsavedRef=useRef(false);
 function commitMaster(m:MasterTest){
   masterRef.current=m;
   const durable=saveDraftSync(m);
   unsavedRef.current=!durable;
   setSaved(durable?'Saved locally':'Saving locally…');
   setMaster(m);
   // The fallback commits the assessment and its active selection together.
   // A completion for a prior draft cannot change the latest save indicator.
   void saveMaster(m).then(()=>{
    if(masterRef.current===m){unsavedRef.current=false;setSaved('Saved locally');}
   }).catch(()=>{
    if(masterRef.current===m&&!durable)setSaved('Unsaved — download a JSON backup');
   });
 }
 useEffect(()=>{const before=(event:BeforeUnloadEvent)=>{if(unsavedRef.current){event.preventDefault();event.returnValue='';}};
   window.addEventListener('beforeunload',before);
   return()=>window.removeEventListener('beforeunload',before);},[]);
 useEffect(()=>{loadLatest().then(m=>{
   const value=m??createMaster();setView(m?"question":"assessment");commitMaster(value);setSelectedId((value.sections[0]&&slotsOf(value.sections[0])[0]?.id)??'');
   setCount(value.generationSettings?.count??value.lastGeneration?.count??3);
   setSeed(value.generationSettings?.seed??value.lastGeneration?.seed??'talus-2026');
   setVersions(savedVersions(value));
 }).catch(()=>{const value=createMaster();commitMaster(value);setSelectedId(value.sections[0].items[0].id);});},[]);
 function update(fn:(m:MasterTest)=>MasterTest){
   const current=masterRef.current;if(!current)return;
   const next={...fn(current),updatedAt:new Date().toISOString(),lastGeneration:undefined,wordReceiptFiles:undefined};
   commitMaster(next);setVersions([]);setNotice('Assessment changed. Generate versions again.');
 }
 function setWordLayoutSetting<K extends keyof WordLayoutSettings>(key:K,value:WordLayoutSettings[K]){
   const current=masterRef.current;if(!current)return;
   // Formatting never changes the assessment, generation seed, manifests or run ID.
   commitMaster({...current,wordLayout:{...wordLayout(current.wordLayout),[key]:value}});
   setNotice('Word export settings saved. Download the DOCX files again to apply them.');
 }
 function saveGenerationSettings(nextCount:number,nextSeed:string,numbering?:QuestionNumbering){
   const current=masterRef.current;if(!current)return;
   const saved=current.generationSettings;
   commitMaster({...current,generationSettings:{
     count:Number.isInteger(nextCount)&&nextCount>=1&&nextCount<=30?nextCount:saved?.count??3,
     seed:nextSeed.trim()?nextSeed:saved?.seed??'talus-2026',
     numbering:numbering??saved?.numbering,
   }});
 }
 function acceptImported(m:MasterTest){
   commitMaster(m);setView("question");setImportEpoch(e=>e+1);setSectionIndex(0);setSelectedId((m.sections[0]&&slotsOf(m.sections[0])[0]?.id)??'');setAltIndex(0);
   setVersions([]);setTab('author');setNotice(validateMaster(m).length===0?'Reviewed assessment imported. Ready to generate versions.':'Reviewed assessment imported. Resolve the validation issues shown below before generating.');
 }
 const section=master?.sections[sectionIndex],slots=section?slotsOf(section):[];
 const slot=slots.find(s=>s.id===selectedId)??slots[0],variant=slot?.variants[altIndex]??slot?.variants[0];
 const group=section?.items.find(i=>i.kind==='group'&&i.items.some(q=>q.id===slot?.id));
 const selectedGroup=group?.kind==='group'?group:undefined;
 function editSection(fn:(s:Section)=>Section){update(m=>({...m,sections:m.sections.map((s,i)=>i===sectionIndex?fn(s):s)}));}
 function editSlot(fn:(s:Slot)=>Slot){editSection(s=>({...s,items:s.items.map(i=>i.kind==='slot'?(i.id===slot?.id?fn(i):i):({...i,items:i.items.map(q=>q.id===slot?.id?fn(q):q)}))}));}
 function editVariant(fn:(v:Variant)=>Variant){editSlot(s=>({...s,variants:s.variants.map((v,i)=>i===altIndex?fn(v):v)}));}
 const editingGroup=section?.items.find(item=>item.kind==='group'&&item.id===groupId);
 function selectQuestion(index:number,id:string){
   setSectionIndex(index);setSelectedId(id);setAltIndex(0);setView('question');
 }
 function selectGroup(index:number,id:string){
   setSectionIndex(index);setGroupId(id);setView('group');
 }
 function replaceSection(index:number,next:Section){
   update(m=>({...m,sections:m.sections.map((s,i)=>i===index?next:s)}));
 }
 function append(index:number,grouped:boolean){
   const sec=master!.sections[index],child=createSlot();
   const item=grouped?{kind:'group' as const,id:uid(),sharedHtml:'',shuffleWithinGroup:false,items:[child]}:child;
   replaceSection(index,{...sec,items:[...sec.items,item]});
   if(grouped)selectGroup(index,item.id);else selectQuestion(index,item.id);
 }
 function combine(first:string,last:string){
   if(!section)return;
   const next=groupQuestions(section,first,last);
   if(next===section)return;
   const item=next.items[section.items.findIndex(q=>q.id===first)];
   replaceSection(sectionIndex,next);selectGroup(sectionIndex,item.id);
 }
 function addSection(){setView("section");const s=createSection();update(m=>({...m,sections:[...m.sections,s]}));setSectionIndex(master!.sections.length);setSelectedId(s.items[0].id);setAltIndex(0);}
 function addAlternative(){if(!variant)return;const choices=variant.choices.map(c=>({...c,id:uid()}));const correctChoiceIds=choices.filter((_,i)=>variant.correctChoiceIds.includes(variant.choices[i].id)).map(c=>c.id);
 editSlot(s=>({...s,variants:[...s.variants,{...variant,id:uid(),choices,correctChoiceIds}]}));setAltIndex(slot!.variants.length);}
 async function importJson(file:File){try{const raw=JSON.parse(await file.text());const result=masterSchema.safeParse(raw);if(!result.success)throw Error('Invalid Talus JSON schema');if(!confirm('Replace the open test with this JSON backup?'))return;const m=result.data as MasterTest;const versions=savedVersions(m);setView("question");commitMaster(m);setCount(m.generationSettings?.count??m.lastGeneration?.count??3);setSeed(m.generationSettings?.seed??m.lastGeneration?.seed??'talus-2026');setSectionIndex(0);setSelectedId((m.sections[0]&&slotsOf(m.sections[0])[0]?.id)??'');setAltIndex(0);setVersions(versions);setVersionIndex(0);setTab('author');setNotice('Imported backup.');}catch(e){setNotice('Import failed: '+String(e));}}
 function generate(){if(!master)return;try{
   const source={...master,generationSettings:{count,seed,numbering:master.generationSettings?.numbering}};
   const generated=generateVersions(source,count,seed);
   const record=generationRecord(source,generated,count,seed);
   commitMaster({...source,lastGeneration:record});
   setVersions(generated);setVersionIndex(0);setTab('preview');
   setNotice('Generated '+generated.length+' versions · Run '+record.runId);
 }catch(e){setNotice(String(e));}}
 if(!master)return <div className="loading">Opening Talus…</div>;
 const errors=validateMaster(master),current=versions[versionIndex];
 function exportFile(v:GeneratedVersion,key:boolean){download(versionMarkdown(master!,v,key),exportFilename(master!,v,key),'text/markdown;charset=utf-8');}
 async function recordWordExports(source:MasterTest, exports:WordExport[]) {
   const run = source.lastGeneration;
   if (!run) return;
   const entries = await Promise.all(exports.map(async file => ({
     version:file.version,
     fingerprint:{filename:file.filename,role:file.role,sha256:await sha256(file.bytes)},
   })));
   const latest=masterRef.current;
   if (!latest || latest.id!==source.id || latest.updatedAt!==source.updatedAt
     || latest.lastGeneration?.runId!==run.runId) return;
   const previous = latest.wordReceiptFiles;
   const versions = previous?.runId===run.runId && previous.sourceUpdatedAt===source.updatedAt
     ? {...previous.versions} : {};
   for (const {version,fingerprint} of entries) {
     versions[version]=[...(versions[version]??[]).filter(file=>file.role!==fingerprint.role),fingerprint];
   }
   commitMaster({...latest,wordReceiptFiles:{runId:run.runId,sourceUpdatedAt:source.updatedAt,versions}});
 }
 async function exportWord(v:GeneratedVersion,key:boolean) {
   if(!master || exportingWord)return;
   setExportingWord(true);
   try {
     const filename=docxFilename(master,v,key);
     const bytes=versionDocx(master,v,key);
     await recordWordExports(master,[{version:v.label,role:key?'key':'student',filename,bytes}]);
     downloadBytes(bytes,filename,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
   } catch(e) {
     setNotice('Word export blocked: '+String(e));
   } finally {
     setExportingWord(false);
   }
 }
 async function exportWordBundle() {
   if(!master || exportingWord)return;
   setExportingWord(true);
   try {
     const exports:WordExport[]=[];
     const zip=bundleDocx(master,versions,(v,key,filename,bytes)=>{
       exports.push({version:v.label,role:key?'key':'student',filename,bytes});
     });
     await recordWordExports(master,exports);
     downloadBytes(zip,fileBase(master)+'-run-'+(master.lastGeneration?.runId??'export')+'-word.zip');
   } catch(e) {
     setNotice('Word export blocked: '+String(e));
   } finally {
     setExportingWord(false);
   }
 }
 return <div className={tab==='author'?'app authoring':'app'}>
 <header className="app-header"><div className="brand"><span className="brand-mark">T</span><strong>Talus</strong><span className="pill">{__TALUS_BUILD_LABEL__}</span></div><small className="save-state">{saved}</small><div className="header-actions"><input ref={inputRef} type="file" hidden accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)void importJson(f);e.target.value='';}}/><button className="secondary" onClick={()=>setTab('import')}>Import assessment</button><button className="secondary" onClick={()=>inputRef.current?.click()}>Import JSON</button><button className="secondary" onClick={()=>exportBackup(master)}>Backup JSON</button><button className="secondary" onClick={()=>{if(!confirm('Create a new test? Backup your current test first.'))return;const m=createMaster();setView("assessment");commitMaster(m);setCount(3);setSeed('talus-2026');setVersions([]);setNotice('');setSectionIndex(0);setSelectedId(m.sections[0].items[0].id);setAltIndex(0);setTab('author');}}>New test</button></div></header>
 <nav className="nav-tabs" aria-label="Workspaces"><button aria-pressed={tab==='import'} className={tab==='import'?'active':''} onClick={()=>setTab('import')}>Import existing test</button><button aria-pressed={tab==='author'} className={tab==='author'?'active':''} onClick={()=>setTab('author')}>1. Author</button><button aria-pressed={tab==='preview'} className={tab==='preview'?'active':''} onClick={()=>setTab('preview')}>2. Versions &amp; answer keys</button></nav>
 {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss">×</button></div>}
 <div style={{display:tab==='import'?'block':'none'}}><ImportWorkspace key={importEpoch} master={master} active={tab==='import'} onAccept={acceptImported} onClose={()=>setTab('author')}/></div>
 {tab==='author'?<Workspace key={master.id} view={view} groupId={groupId} sections={master.sections} index={sectionIndex} slot={slot}
   errors={errors.length} saved={saved} addSection={addSection} append={append} combine={combine} selectGroup={selectGroup}
   selectSection={i=>{setSectionIndex(i);setView('section');}} selectAssessment={()=>setView('assessment')}
   select={selectQuestion}
   question={view!=='question'||!slot||!variant?<fieldset disabled className="question-properties">
     <h2>Question settings</h2>
     <label className="check"><input type="checkbox"/> Question may move when section shuffles</label>
     <label className="check"><input type="checkbox"/> Shuffle answer choices</label>
   </fieldset>:<section className="question-properties">
     <h2>Settings for question {slots.indexOf(slot)+1}</h2>
{!selectedGroup&&<label className="check"><input type="checkbox" checked={slot.shufflePosition} onChange={e=>editSlot(s=>({...s,shufflePosition:e.target.checked}))}/> Question may move when section shuffles</label>}
{isChoiceType(variant.type)&&<label className="check"><input type="checkbox" checked={variant.shuffleChoices} onChange={e=>editVariant(v=>({...v,shuffleChoices:e.target.checked}))}/> Shuffle answer choices</label>}</section>}
generation={<> <h2>Generate versions</h2><label>Number of versions<input type="number" min="1" max="30" value={count} onChange={e=>{const next=Number(e.target.value);setCount(next);if(Number.isInteger(next)&&next>=1&&next<=30)saveGenerationSettings(next,seed);}}/></label><label>Reproducibility seed<input value={seed} onChange={e=>{setSeed(e.target.value);if(e.target.value.trim())saveGenerationSettings(count,e.target.value);}}/></label><label>Question numbering<select value={master.generationSettings?.numbering??'byType'} onChange={e=>saveGenerationSettings(count,seed,e.target.value as QuestionNumbering)}><option value="byType">By question type (1, NR1, WR1)</option><option value="continuous">Continuous (1, 2, 3)</option></select></label><p className="help">Fixed section order. Question layouts vary across versions within each section.</p><div className="storage-warning"><strong>Browser-local saving</strong><p>Your tests are not stored on a server. Download a JSON backup regularly; clearing browser data can erase your work.</p><button className="secondary full" onClick={()=>exportBackup(master)}>Download backup</button></div></>}
footer={<> <button className="primary full" disabled={errors.length>0} onClick={generate}>Generate</button><div className="validation"><strong>Validation: {errors.length?errors.length+' issue(s)':'Ready'}</strong>{errors.length?<ul>{errors.map((x,i)=><li key={i}>{x}</li>)}</ul>:<p>All questions are complete.</p>}</div></>}
assessment={<section className="panel"><h2>Assessment</h2>{master.importWarnings?.length?<div className="validation" role="alert"><strong>Unresolved source-level import warnings</strong><ul>{master.importWarnings.map((w,i)=><li key={i}>{w}</li>)}</ul><button className="secondary" onClick={()=>update(m=>({...m,importWarnings:[]}))}>I verified these document-level source warnings</button></div>:null}<label>Title<input className="test-title" value={master.title} onChange={e=>update(m=>({...m,title:e.target.value}))}/></label><label>General instructions<RichEditor key={master.id} compact placeholder="General instructions" value={master.instructions} onChange={html=>update(m=>({...m,instructions:html}))}/></label></section>}
section={section&&<section className="panel"><div className="panel-heading"><h2>Section settings</h2>{master.sections.length>1&&<button className="danger" onClick={()=>{if(!confirm('Delete section and its questions?'))return;update(m=>({...m,sections:m.sections.filter(s=>s.id!==section.id)}));const other=master.sections.find(s=>s.id!==section.id);setView("section");setSectionIndex(0);setSelectedId(other?slotsOf(other)[0]?.id??'':'');}}>Delete section</button>}</div><div className="columns"><label>Section name<input value={section.title} onChange={e=>editSection(s=>({...s,title:e.target.value}))}/></label><label>Proficiency level<input value={section.proficiency} placeholder="Knowledge, Proficient, Exemplary…" onChange={e=>editSection(s=>({...s,proficiency:e.target.value}))}/></label></div><label className="check"><input type="checkbox" checked={section.shuffleQuestions} onChange={e=>editSection(s=>({...s,shuffleQuestions:e.target.checked}))}/> Shuffle questions inside this section only</label><label>Section instructions<RichEditor key={section.id} compact placeholder="Section instructions" value={section.instructions} onChange={html=>editSection(s=>({...s,instructions:html}))}/></label></section>}
shuffle={
  <BulkShuffleSettings key={view==='assessment'?'all':section?.id} section={view==='assessment'?undefined:section} onApply={(scope,settings)=>{
   const latest=masterRef.current;if(!latest)return;
   const next=applyBulkShuffle(latest,scope,settings);
   if(next===latest){setNotice('Bulk shuffle settings already match. No changes made.');return;}
   update(()=>next);
  }}/>
}>
  {view==='group'&&section&&editingGroup?.kind==='group'?<GroupAuthoring key={editingGroup.id}
    section={section} group={editingGroup} onEdit={editSection}
    open={id=>selectQuestion(sectionIndex,id)} onUngroup={dest=>{
      if(dest==='section')setView('section');else selectQuestion(sectionIndex,dest||editingGroup.items[0].id);
    }}/>:<>
  {selectedGroup&&<section className="panel stimulus">
    <div className="panel-heading"><h3>Shared material</h3>
      <button className="secondary" onClick={()=>selectGroup(sectionIndex,selectedGroup.id)}>Edit group</button></div>
    <div className="rich-media-preview" dangerouslySetInnerHTML={safe(selectedGroup.sharedHtml)}/>
  </section>}
  {slot&&variant?<section className="panel"><div className="panel-heading"><h2>Question {slots.indexOf(slot)+1}</h2><button className="danger" onClick={()=>{if(selectedGroup?.items.length===1&&selectedGroup.sharedHtml.trim()){
   setNotice('Ungroup and choose where to keep the shared material before deleting the final question.');return;
  }if(!confirm('Delete this question and its alternatives?'))return;
  editSection(s=>removeQuestion(s,slot.id));if(slots.length===1)setView("section");setSelectedId(slots.find(q=>q.id!==slot.id)?.id??'');setAltIndex(0);}}>Delete question</button></div>
  <div className="alt-tabs"><strong>Alternatives</strong>{slot.variants.map((v,i)=><button key={v.id} aria-pressed={i===altIndex} className={i===altIndex?'active':''} onClick={()=>setAltIndex(i)}>{i+1}</button>)}<button className="secondary" onClick={addAlternative}>+ Copy alternative</button>{slot.variants.length>1&&<button className="danger" onClick={()=>{if(!confirm('Remove this alternative?'))return;editSlot(s=>({...s,variants:s.variants.filter(v=>v.id!==variant.id)}));setAltIndex(0);}}>Remove</button>}</div><p className="help">Each version contains exactly one alternative of this question. The alternatives rotate across versions.</p>
  <div className="columns"><label>Type<select value={variant.type} onChange={e=>{const type=e.target.value as Variant['type'];editVariant(v=>({...v,type,choices:isChoiceType(type)?v.choices.length>=2?v.choices:Array.from({length:4},()=>({id:uid(),html:''})):[],correctChoiceIds:[],referenceAnswer:isChoiceType(type)?'':v.referenceAnswer}));}}><option value="singleChoice">Multiple choice</option><option value="multipleSelect">Select all that apply</option><option value="numericalResponse">Numerical response</option><option value="shortAnswer">Short answer</option><option value="writtenResponse">Written response</option></select></label><label>Marks<input type="number" min="0" step="0.5" value={variant.points} onChange={e=>editVariant(v=>({...v,points:Number(e.target.value)}))}/></label></div>
  {!isChoiceType(variant.type)&&<label>Response lines<input type="number" min="1" max="30" value={responseLineCount(variant.type,variant.responseLines)} onChange={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=1&&n<=30)editVariant(v=>({...v,responseLines:n}));}}/></label>}
  {variant.importWarnings?.length? <div className="validation" role="alert"><strong>Imported question requires review</strong><ul>{variant.importWarnings.map((w,i)=><li key={i}>{w}</li>)}</ul><button className="secondary" onClick={()=>editVariant(v=>({...v,importWarnings:[]}))}>I have corrected and reviewed this question</button></div>:null}
  <label>Question prompt<RichEditor key={variant.id} placeholder="Question stem" value={variant.stem} onChange={html=>editVariant(v=>({...v,stem:html}))}/></label>
  {isChoiceType(variant.type)?<div className="choice-list"><div className="panel-heading"><h3>Answer choices</h3><button className="secondary" onClick={()=>editVariant(v=>({...v,choices:[...v.choices,{id:uid(),html:''}]}))}>+ Choice</button></div><p className="help">Select the correct answer(s). Correctness follows the choice ID when answers shuffle.</p>{variant.choices.map((c,i)=><div key={c.id} className="choice"><label className="choice-correct"><input name={'correct-'+variant.id} type={variant.type==='singleChoice'?'radio':'checkbox'} checked={variant.correctChoiceIds.includes(c.id)} onChange={e=>editVariant(v=>({...v,correctChoiceIds:variant.type==='singleChoice'?[c.id]:e.target.checked?[...v.correctChoiceIds,c.id]:v.correctChoiceIds.filter(id=>id!==c.id)}))}/>{String.fromCharCode(65+i)}</label><div className="choice-edit"><RichEditor compact placeholder={'Choice '+String.fromCharCode(65+i)} value={c.html} onChange={html=>editVariant(v=>({...v,choices:v.choices.map(x=>x.id===c.id?{...x,html}:x)}))}/></div><button className="danger" disabled={variant.choices.length<=2} onClick={()=>editVariant(v=>({...v,choices:v.choices.filter(x=>x.id!==c.id),correctChoiceIds:v.correctChoiceIds.filter(id=>id!==c.id)}))}>×</button></div>)}</div>:<label>Reference answer / marking key<RichEditor key={variant.id} placeholder="Reference answer" value={variant.referenceAnswer} onChange={html=>editVariant(v=>({...v,referenceAnswer:html}))}/></label>}
  </section>:<section className="panel"><h2>No question selected</h2><button onClick={()=>append(sectionIndex,false)}>Add question</button></section>}
  </>}
 </Workspace>:tab==='preview'?<div className="versions">
 {current&&<PaneLinks targets={{Version:'version-options',Layout:'layout',Exports:'exports',Preview:'preview-page'}}/>}
 <div id="version-options" tabIndex={-1} className="versions-top"><div><h1>Versions &amp; answer keys</h1><p>Deterministic variants, question ordering, and answer choices.</p></div><div className="versions-choice"><label>Version<select value={versionIndex} onChange={e=>setVersionIndex(Number(e.target.value))}>{versions.map((v,i)=><option key={v.label} value={i}>Version {v.label}</option>)}</select></label><label className="check"><input type="checkbox" checked={showKey} onChange={e=>setShowKey(e.target.checked)}/> Answer key</label>{current&&<label className="check"><input type="checkbox" checked={master.showQuestionMarks??false} onChange={event=>{
 const latest=masterRef.current;
 if(latest)commitMaster({...latest,showQuestionMarks:event.target.checked});
 }}/> Show marks beside questions</label>}</div></div>{current?<><section id="layout" tabIndex={-1} className="panel word-layout-settings"><h2>Word layout &amp; pagination</h2><p className="help">Applies to all Word student tests and answer keys, not Markdown. Changing these settings does not change your generated questions, seed or run ID.</p>
 <div className="columns">
  <label>Paper size<select aria-label="Word paper size" value={wordLayout(master.wordLayout).paper} onChange={e=>setWordLayoutSetting('paper',e.target.value as WordLayoutSettings['paper'])}><option value="letter">US Letter</option><option value="a4">A4</option></select></label>
  <label>Margins (inches)<select aria-label="Word margins" value={wordLayout(master.wordLayout).marginInches} onChange={e=>setWordLayoutSetting('marginInches',Number(e.target.value))}>{[0.5,0.75,1,1.25,1.5].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
  <label>Body font size (pt)<select aria-label="Word font size" value={wordLayout(master.wordLayout).fontSizePt} onChange={e=>setWordLayoutSetting('fontSizePt',Number(e.target.value))}>{[9,10,11,12,14].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
  <label>Line spacing<select aria-label="Word line spacing" value={wordLayout(master.wordLayout).lineSpacing} onChange={e=>setWordLayoutSetting('lineSpacing',Number(e.target.value) as WordLayoutSettings['lineSpacing'])}><option value={1}>Single</option><option value={1.15}>1.15</option><option value={1.5}>1.5</option></select></label>
  <label>Response lines per kept group<select aria-label="Word response group size" value={wordLayout(master.wordLayout).responseLinesPerGroup} onChange={e=>setWordLayoutSetting('responseLinesPerGroup',Number(e.target.value) as WordLayoutSettings['responseLinesPerGroup'])}>{[2,4,6].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
 </div>
 <label className="check"><input aria-label="Word new page for each section" type="checkbox" checked={wordLayout(master.wordLayout).sectionPageBreaks} onChange={e=>setWordLayoutSetting('sectionPageBreaks',e.target.checked)}/> Start each section on a new page</label>
 <label className="check"><input aria-label="Word running header" type="checkbox" checked={wordLayout(master.wordLayout).showHeader} onChange={e=>setWordLayoutSetting('showHeader',e.target.checked)}/> Running assessment/version header</label>
 <label className="check"><input aria-label="Word page numbers" type="checkbox" checked={wordLayout(master.wordLayout).showPageNumbers} onChange={e=>setWordLayoutSetting('showPageNumbers',e.target.checked)}/> Page-number footer</label>
 <button className="secondary" onClick={()=>{const current=masterRef.current;if(current){commitMaster({...current,wordLayout:{...DEFAULT_WORD_LAYOUT}});setNotice('Word layout restored to the 3B.1 professional defaults.');}}}>Restore professional defaults</button>
 </section><div id="exports" tabIndex={-1} className="export-actions"><button onClick={()=>exportFile(current,false)}>Student Markdown</button><button onClick={()=>exportFile(current,true)}>Answer key Markdown</button><button className="secondary" onClick={()=>downloadBytes(bundleZip(master,versions),fileBase(master)+'-run-'+(master.lastGeneration?.runId??'export')+'.zip')}>Download all versions &amp; keys (ZIP)</button><button className="secondary" disabled={exportingWord} onClick={()=>void exportWord(current,false)}>Student Word (.docx)</button><button className="secondary" disabled={exportingWord} onClick={()=>void exportWord(current,true)}>Answer key Word (.docx)</button><button className="primary" disabled={exportingWord} onClick={()=>void exportWordBundle()}>Word/DOCX (ZIP) — all versions &amp; keys</button><button className="secondary" onClick={()=>window.print()}>Print</button></div>
 <ReceiptDownloads key={current.label} master={master} version={current} exporting={exportingWord}/>
 <div id="preview-page" tabIndex={-1} className="print-page"><h1>{master.title} — {showKey?'Answer Key':'Version'} {current.label}</h1>{master.lastGeneration&&<p className="run-id">Run ID: {master.lastGeneration.runId}</p>}<div dangerouslySetInnerHTML={safe(master.instructions)}/>{current.sections.map(s=><section key={s.id}><h2>{sectionHeading(s.title,s.proficiency)}</h2><div dangerouslySetInnerHTML={safe(s.instructions)}/>{s.questions.map(q=><article key={q.slotId} className="print-question">{q.groupHtml&&<div dangerouslySetInnerHTML={safe(q.groupHtml)}/>}<div className="question-stem"><strong>{q.label}.</strong><div dangerouslySetInnerHTML={safe(q.stem)}/>{master.showQuestionMarks&&<small>({markLabel(q.points)})</small>}</div>{q.choices.map((c,i)=><div className="print-choice" key={c.id}><strong>{String.fromCharCode(65+i)}.</strong><div dangerouslySetInnerHTML={safe(c.html)}/></div>)}{showKey?<div className="key"><strong>Answer: </strong>{q.choices.length?q.choices.map((c,i)=>q.correctChoiceIds.includes(c.id)?String.fromCharCode(65+i):'').filter(Boolean).join(', '):<span dangerouslySetInnerHTML={safe(q.referenceAnswer)}/>}</div>:q.choices.length===0?<div className="response-lines">{Array.from({length:responseLineCount(q.type,q.responseLines)},(_,i)=><div key={i} className="response-line">________________________________________________________________</div>)}</div>:null}</article>)}</section>)}</div></>:<div className="panel"><h2>No current versions</h2><p>{errors.length?'Complete the assessment, then generate versions.':'Assessment changed or no saved generation found. Generate versions again.'}</p><button onClick={()=>setTab('author')}>Return to authoring</button></div>}<ReceiptVerifier/></div>:null}
 </div>;
}
