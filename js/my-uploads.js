(async function(){
 const grid=document.querySelector(".uploads-grid");if(!grid)return;
 const search=document.querySelector(".upload-search input");
 const filters=[...document.querySelectorAll(".uploads-filters select")];
 try{
  const {resources}=await apiRequest("/api/resources/mine");
  grid.replaceChildren();
  resources.forEach(r=>{
   const card=document.createElement("article");card.className="upload-card";
   const details=document.createElement("div");details.className="book-details";
   const status=document.createElement("span");status.className="status "+r.status;status.textContent=r.status;
   const title=document.createElement("h3");title.textContent=r.title;
   const meta=document.createElement("p");meta.textContent=[r.original_file_name,r.status,new Date(r.created_at).toLocaleDateString()].join(" • ");
   const count=document.createElement("p");count.textContent=(r.download_count||0)+" downloads";
   details.append(status,title,meta,count);card.append(details);
   if(r.status==="approved"||r.status==="pending"){
    const dl=document.createElement("a");dl.href="/api/resources/"+r.id+"/download";dl.textContent="Download";dl.className="download-button";card.append(dl);
   }
   grid.append(card);
  });
  const apply=()=>{let count=0;grid.querySelectorAll(".upload-card").forEach(card=>{const ok=card.textContent.toLowerCase().includes((search?.value||"").toLowerCase())&&filters.every(f=>!f.value||f.value==="All Categories"||f.value==="All Status"||f.value==="Newest First"||card.textContent.toLowerCase().includes(f.value.toLowerCase()));card.hidden=!ok;if(ok)count++;});const result=document.querySelector(".results-text");if(result)result.textContent="Showing "+count+" uploads";const empty=document.querySelector(".uploads-empty");if(empty)empty.hidden=count>0;};
  search?.addEventListener("input",apply);filters.forEach(f=>f.addEventListener("change",apply));apply();
 }catch(e){alert(e.message);}
})();