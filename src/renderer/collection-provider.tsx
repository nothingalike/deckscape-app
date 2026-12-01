import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
const Context=createContext<{entries:Record<string,number>;ready:boolean;error:string;status:string;conflict:boolean;setQuantity:(id:string,n:number)=>void;retry:()=>void;reload:()=>void}|null>(null);
export const useCollection=()=>useContext(Context);
export function CollectionProvider({children}:{children:ReactNode}){
  const [entries,setEntries]=useState<Record<string,number>>({}),[ready,setReady]=useState(false),[error,setError]=useState(''),[status,setStatus]=useState('Opening collection...'),[conflict,setConflict]=useState(false);
  const mounted=useRef(false),state=useRef({entries:{} as Record<string,number>,revision:0,saved:'{}',saving:false,failed:false});
  async function load(){
    const current=state.current;
    if(current.saving)return;
    if(JSON.stringify(current.entries)!==current.saved&&!window.confirm('Reload the saved collection? This replaces your unsaved quantity edits.'))return;
    setReady(false);setStatus('Opening collection...');
    try{const result=await window.neuroscape.readCollection();if(!mounted.current)return;if(!result.ok)throw new Error(result.error.message);
      state.current={entries:result.data.entries,revision:result.data.revision,saved:JSON.stringify(result.data.entries),saving:false,failed:false};setEntries(result.data.entries);setReady(true);setError('');setConflict(false);setStatus('Collection saved on this computer');
    }catch(e){if(mounted.current){setError(e instanceof Error?e.message:'Collection could not be loaded. Reload to retry.');setStatus('Collection unavailable');}}
  }
  useEffect(()=>{mounted.current=true;void load();return()=>{mounted.current=false};},[]);
  async function save(){
    const current=state.current;if(!ready||current.saving||current.failed)return;
    current.saving=true;
    try{while(JSON.stringify(current.entries)!==current.saved){const snapshot={...current.entries};setStatus('Saving collection...');const result=await window.neuroscape.saveCollection(snapshot,current.revision);if(!result.ok){setConflict(result.error.code==='REVISION_CONFLICT');throw new Error(result.error.message);}current.revision=result.data.revision;current.saved=JSON.stringify(snapshot);}setError('');setStatus('Collection saved on this computer');}
    catch(e){current.failed=true;setStatus('Unsaved collection changes');setError(e instanceof Error?e.message:'Collection could not be saved. Retry before closing the app.');}
    finally{current.saving=false;}
  }
  function setQuantity(id:string,n:number){if(!ready||!Number.isInteger(n)||n<0||n>99999)return;state.current.entries={...state.current.entries,[id]:n};setEntries(state.current.entries);void save();}
  return <Context.Provider value={{entries,ready,error,status,conflict,setQuantity,retry:()=>{state.current.failed=false;void save();},reload:()=>{void load();}}}>{children}</Context.Provider>;
}
