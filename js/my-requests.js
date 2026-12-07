(async function(){
 const list=document.querySelector(".requests-list");if(!list)return;
 const user=await loadCurrentUser();let requests=[];
 const tabs=[...document.querySelectorAll(".request-tab")],search=document.querySelector(".request-search input");
 let current="All";
 function render(){
  list.replaceChildren();
  const query=(search?.value||"").toLowerCase();
  const filtered=requests.filter(r=>(current==="All"||r.status===current.toLowerCase())&&[r.title,r.owner,r.borrower,r.status].join(" ").toLowerCase().includes(query));
  filtered.forEach(r=>{
   const card=document.createElement("article");card.className="request-card saved-request-card";
   const title=document.createElement("h3");title.textContent=r.title;
   const owner=document.createElement("p");owner.textContent="Owner: "+r.owner;
   const borrower=document.createElement("p");borrower.textContent="Borrower: "+r.borrower;
   const status=document.createElement("p");status.textContent="Status: "+r.status;
   const date=document.createElement("p");date.textContent=new Date(r.created_at).toLocaleDateString();
   card.append(title,owner,borrower,status,date);
   if(r.status==="pending"&&r.owner_id===user.id){
    for(const state of ["accepted","rejected"]){const b=document.createElement("button");b.textContent=state[0].toUpperCase()+state.slice(1);b.onclick=async()=>{try{await apiRequest("/api/books/requests/"+r.id+"/respond",{method:"PATCH",body:JSON.stringify({status:state})});await load();}catch(e){alert(e.message);}};card.append(b);}
   }
   if(r.status==="pending"&&r.borrower_id===user.id){const cancel=document.createElement("button");cancel.textContent="Cancel Request";cancel.onclick=async()=>{try{await apiRequest("/api/books/requests/"+r.id+"/cancel",{method:"PATCH"});await load();}catch(e){alert(e.message);}};card.append(cancel);}
   if(r.status==="accepted"&&r.owner_id===user.id){const returned=document.createElement("button");returned.textContent="Mark Returned";returned.onclick=async()=>{try{await apiRequest("/api/books/requests/"+r.id+"/returned",{method:"PATCH"});await load();}catch(e){alert(e.message);}};card.append(returned);}
   list.append(card);
  });
  if(!filtered.length)list.textContent="No borrowing requests match this filter.";
  const summary=document.querySelectorAll(".summary-info h3");
  if(summary[0])summary[0].textContent=requests.length;
  if(summary[1])summary[1].textContent=requests.filter(r=>r.status==="pending").length;
  if(summary[2])summary[2].textContent=requests.filter(r=>r.status==="accepted").length;
  if(summary[3])summary[3].textContent=requests.filter(r=>r.status==="returned").length;
  const totalLabel=document.querySelector(".total-request-label");if(totalLabel)totalLabel.textContent="Total "+requests.length+" requests";
 }
 async function load(){
  try{const data=await apiRequest("/api/books/requests/mine");requests=data.requests;render();}
  catch(e){alert(e.message);}
 }
 tabs.forEach(tab=>tab.addEventListener("click",()=>{const label=tab.textContent.trim().toLowerCase();current=label.includes("all")?"All":label.includes("pending")?"pending":label.includes("approv")||label.includes("accept")?"accepted":label.includes("complete")||label.includes("return")?"returned":label.includes("reject")?"rejected":"All";tabs.forEach(t=>t.classList.toggle("active-tab",t===tab));render();}));
 search?.addEventListener("input",render);
 await load();
})();