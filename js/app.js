// UI connector. Integrate with the engine by exposing window.SDES.encrypt/decrypt.
// Expected result: { output: string, binary?: string, hex?: string, k1?: string, k2?: string, trace: [{title, detail}] }
const $=id=>document.getElementById(id);
const mode=$("mode"), msg=$("message"), key=$("key"), traceList=$("trace-list");
let lastTrace=[];
mode.addEventListener("change",()=>{ $("message-label").textContent=mode.value==="binary"?"8-bit block":"Plaintext";msg.placeholder=mode.value==="binary"?"Enter an 8-bit block…":"Enter plaintext…";});
function valid(){
 const k=key.value.trim();
 if(!/^([01]){10}$/.test(k)){showStatus("Key must be exactly 10 bits");return false}
 if(!msg.value.trim()){showStatus("Input cannot be empty");return false}
 if(mode.value==="binary"&&!/^([01]){8}$/.test(msg.value.trim())){showStatus("Binary input must be exactly 8 bits");return false}
 return true;
}
function showStatus(t){$("status").textContent=t}
function render(result,operation){
 if(!result||typeof result!=="object"){throw new Error("Engine result must be an object")}
 $("output-label").textContent=operation==="encrypt"?"Ciphertext":"Plaintext";
 $("output").textContent=result.output??"—"; $("binary-result").textContent=result.binary??"—"; $("hex-result").textContent=result.hex??"—";
 $("k1").textContent=result.k1??"—"; $("k2").textContent=result.k2??"—"; $("notice").textContent="Calculation returned by the S-DES engine.";
 lastTrace=result.trace||[]; renderTrace(lastTrace);showStatus("Completed");
}
function renderTrace(items){
 if(!items.length){traceList.innerHTML='<div class="empty"><b>Trace unavailable</b><p>The engine did not return trace entries.</p></div>';$("trace-summary").textContent="No trace returned";return}
 $("trace-summary").textContent=`${items.length} trace stages`;
 traceList.innerHTML=items.map((step,i)=>`<article class="trace-item"><button class="trace-toggle" aria-expanded="false"><span>${String(i+1).padStart(2,"0")} · ${escapeHtml(step.title||"Step "+(i+1))}</span><span>＋</span></button><div class="trace-detail">${typeof step.detail==="string"?`<pre>${escapeHtml(step.detail)}</pre>`:escapeHtml(JSON.stringify(step.detail,null,2))}</div></article>`).join("");
 traceList.querySelectorAll(".trace-toggle").forEach(b=>b.addEventListener("click",()=>{const item=b.parentElement;item.classList.toggle("open");b.setAttribute("aria-expanded",item.classList.contains("open"));b.lastElementChild.textContent=item.classList.contains("open")?"−":"＋"}));
}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function run(operation){
 if(!valid())return;
 const engine=window.SDES;
 if(!engine||typeof engine[operation]!=="function"){showStatus("Engine not connected");$("notice").textContent="UI ready, but the S-DES engine is not connected yet. Add the engine module and connect its encrypt/decrypt functions.";return}
 try{const result=engine[operation](msg.value.trim(),key.value.trim(),mode.value);render(result,operation)}
 catch(e){showStatus("Error");$("notice").textContent=e.message||"Something went wrong";}
}
$("encrypt").addEventListener("click",()=>run("encrypt"));$("decrypt").addEventListener("click",()=>run("decrypt"));
$("clear").addEventListener("click",()=>{msg.value="";key.value="";$("output").textContent="—";$("binary-result").textContent="—";$("hex-result").textContent="—";$("k1").textContent="—";$("k2").textContent="—";lastTrace=[];renderTrace([]);showStatus("Waiting for input");$("notice").textContent="Connect the engine module to activate the calculation and trace display."});
$("copy").addEventListener("click",async()=>{const v=$("output").textContent;if(v==="—")return;try{await navigator.clipboard.writeText(v);$("copy").textContent="Copied";setTimeout(()=>$("copy").textContent="Copy",1000)}catch{$("copy").textContent="Copy failed"}});
$("expand").addEventListener("click",()=>{const items=traceList.querySelectorAll(".trace-item");const expand=[...items].some(x=>!x.classList.contains("open"));items.forEach(x=>{x.classList.toggle("open",expand);x.querySelector("button").setAttribute("aria-expanded",expand);x.querySelector("button").lastElementChild.textContent=expand?"−":"＋"});$("expand").textContent=expand?"Collapse all":"Expand all"});
$("burger").addEventListener("click",()=> $("drawer").classList.toggle("open"));$("drawer").querySelectorAll("a").forEach(a=>a.addEventListener("click",()=> $("drawer").classList.remove("open")));
renderTrace([]);

