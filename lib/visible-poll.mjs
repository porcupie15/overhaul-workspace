// No polling while hidden/offline; one immediate revalidation on return.
// Recursive timeouts prevent overlapping requests on slow connections.
export function visiblePoll(work,{interval=30000,onError=()=>{},immediate=false,document:doc=globalThis.document,window:win=globalThis.window,navigator:nav=globalThis.navigator,setTimeout:later=globalThis.setTimeout,clearTimeout:cancel=globalThis.clearTimeout}={}){
 let stopped=false,timer,running=false,again=false;
 const visible=()=>!doc.hidden&&nav.onLine!==false;
 const schedule=()=>{cancel(timer);if(!stopped&&visible())timer=later(tick,interval);};
 async function tick(){
  cancel(timer);if(stopped||!visible())return;
  if(running){again=true;return;}running=true;
  try{await work();}catch(e){if(!stopped)onError(e);}finally{running=false;if(again){again=false;if(!stopped&&visible()){void tick();return;}}schedule();}
 }
 const wake=()=>{cancel(timer);if(visible())void tick();};
 doc.addEventListener('visibilitychange',wake);win.addEventListener('online',wake);win.addEventListener('offline',wake);
 if(immediate)void tick();else schedule();
 return()=>{stopped=true;cancel(timer);doc.removeEventListener('visibilitychange',wake);win.removeEventListener('online',wake);win.removeEventListener('offline',wake);};
}
