// BidFlow Bid Pipeline
// Reads and updates the same localStorage records used by Opportunities.
const {STATUSES: statuses, load, save, isClosed, statusKey: key} = window.BidFlowStore;
let records = load();
const search = document.getElementById("pipelineSearch");
const priorityFilter = document.getElementById("priorityFilter");
let draggedId = null;

function persist(){ if(!save(records)) alert("Could not save changes to this browser's storage."); }
function safe(v){ return String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c])); }
function money(v){
  const n=Number(v)||0;
  if(n>=1000000) return "$"+(n/1000000).toFixed(2).replace(/\.00$/,"")+"M";
  return "$"+n.toLocaleString("en-US");
}
function dateLabel(v){
  if(!v) return "No deadline";
  const d=new Date(v+"T12:00:00");
  return d.toLocaleDateString("en-US",{month:"short",day:"2-digit"});
}
function cardMarkup(r){
  const options=statuses.map(s=>`<option value="${safe(s)}" ${s===r.status?"selected":""}>${safe(s)}</option>`).join("");
  return `<article class="pipeline-card" draggable="true" data-id="${r.id}">
    <h4>${safe(r.title)}</h4>
    <div class="pipeline-number">${safe(r.solicitation || "No solicitation number")}</div>
    <div class="pipeline-agency">${safe(r.agency)}</div>
    <div class="pipeline-card-meta"><span class="pipeline-value">${money(r.value)}</span><span class="pipeline-deadline">Due ${dateLabel(r.deadline)}</span></div>
    <div class="pipeline-card-bottom"><span class="priority-label ${safe(r.priority||"Medium")}">● ${safe(r.priority||"Medium")} priority</span></div>
    <select class="stage-select" aria-label="Move ${safe(r.title)} to another stage" data-id="${r.id}">${options}</select>
  </article>`;
}
function render(){
  const term=search.value.toLowerCase().trim();
  const priority=priorityFilter.value;
  const filtered=records.filter(r=>{
    const text=[r.title,r.solicitation,r.agency].join(" ").toLowerCase();
    return text.includes(term)&&(!priority||r.priority===priority);
  });
  statuses.forEach(status=>{
    const items=filtered.filter(r=>r.status===status);
    const allInStage=records.filter(r=>r.status===status);
    const cardContainer=document.getElementById("cards-"+key(status));
    cardContainer.innerHTML=items.length?items.map(cardMarkup).join(""):'<div class="drop-hint">Drop an opportunity here</div>';
    document.getElementById("count-"+key(status)).textContent=allInStage.length;
    document.getElementById("value-"+key(status)).textContent=money(allInStage.reduce((sum,r)=>sum+(Number(r.value)||0),0));
  });
  const active=records.filter(r=>!isClosed(r.status));
  document.getElementById("activeCount").textContent=active.length;
  document.getElementById("proposalCount").textContent=records.filter(r=>r.status==="In Proposal").length;
  document.getElementById("submittedCount").textContent=records.filter(r=>r.status==="Submitted").length;
  document.getElementById("pipelineValue").textContent=money(active.reduce((sum,r)=>sum+(Number(r.value)||0),0));
}
function moveRecord(id,status){
  const record=records.find(r=>Number(r.id)===Number(id));
  if(!record||!statuses.includes(status)) return;
  record.status=status;
  persist();
  render();
}
document.getElementById("pipelineBoard").addEventListener("change",event=>{
  if(event.target.matches(".stage-select")) moveRecord(event.target.dataset.id,event.target.value);
});
document.getElementById("pipelineBoard").addEventListener("dragstart",event=>{
  const card=event.target.closest(".pipeline-card");
  if(!card) return;
  draggedId=card.dataset.id;
  event.dataTransfer.effectAllowed="move";
  event.dataTransfer.setData("text/plain",draggedId);
  card.classList.add("dragging");
});
document.getElementById("pipelineBoard").addEventListener("dragend",event=>{
  const card=event.target.closest(".pipeline-card");
  if(card) card.classList.remove("dragging");
  document.querySelectorAll(".pipeline-column").forEach(c=>c.classList.remove("drag-over"));
});
document.querySelectorAll(".pipeline-column").forEach(column=>{
  column.addEventListener("dragover",event=>{event.preventDefault();column.classList.add("drag-over");});
  column.addEventListener("dragleave",event=>{if(!column.contains(event.relatedTarget))column.classList.remove("drag-over");});
  column.addEventListener("drop",event=>{
    event.preventDefault();
    column.classList.remove("drag-over");
    const id=event.dataTransfer.getData("text/plain")||draggedId;
    moveRecord(id,column.dataset.status);
  });
});
[search,priorityFilter].forEach(el=>el.addEventListener(el===search?"input":"change",render));
document.getElementById("mobileMenu").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
document.addEventListener("click",event=>{
  const sidebar=document.getElementById("sidebar");
  if(window.innerWidth<=650&&sidebar.classList.contains("open")&&!sidebar.contains(event.target)&&!event.target.closest("#mobileMenu")) sidebar.classList.remove("open");
});
render();
