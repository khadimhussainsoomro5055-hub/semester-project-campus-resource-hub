(async function(){
 const grid=document.querySelector(".uploads-grid");if(!grid)return;
 const search=document.querySelector(".upload-search input"),filters=[...document.querySelectorAll(".uploads-filters select")];
 try{
  const {resources}=await apiRequest("/api/resources/mine");grid.replaceChildren();
  resources.forEach(r=>{
   const card=document.createElement("article");card.className="upload-card";
   const details=document.createElement("div");details.className="book-details";
   const status=document.createElement("span");status.className="status "+r.status;status.textContent=r.status;
   const title=document.createElement("h3");title.textContent=r.title;
   const meta=document.createElement("p");meta.textContent=r.original_file_name+" • "+new Date(r.created_at).toLocaleDateString();
   const category=document.createElement("p");category.className="resource-type";category.textContent=r.status+" • "+r.download_count+" downloads";
   details.append(status,title,meta,category);card.append(details);
   if(r.status==="approved"){const a=document.createElement("a");a.href="/api/resources/"+r.id+"/download";a.textContent="Download";card.append(a);}
   if(["pending","rejected"].includes(r.status)){const del=document.createElement("button");del.textContent="Remove";del.addEventListener("click",async()=>{if(!confirm("Remove this resource?"))return;try{const result=await apiRequest("/api/resources/"+r.id,{method:"DELETE"});alert(result.message);location.reload();}catch(e){alert(e.message);}});card.append(del);}
   grid.append(card);
  });
  const apply=()=>{let count=0;grid.querySelectorAll(".upload-card").forEach(card=>{const text=card.textContent.toLowerCase();const ok=text.includes((search?.value||"").toLowerCase())&&filters.every(f=>!f.value||f.value.startsWith("All")||f.value==="Newest First"||text.includes(f.value.toLowerCase()));card.hidden=!ok;if(ok)count++;});const result=document.querySelector(".results-text");if(result)result.textContent="Showing "+count+" uploads";const empty=document.querySelector(".uploads-empty");if(empty)empty.hidden=count>0;};
  search?.addEventListener("input",apply);filters.forEach(f=>f.addEventListener("change",apply));apply();
 }catch(e){alert(e.message);}
})();