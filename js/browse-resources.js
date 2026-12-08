(async function(){
 const grid=document.querySelector(".resources-grid");if(!grid)return;
 const search=document.querySelector(".browse-search input"),topSearch=document.querySelector(".search-box input");
 const searchButton=document.querySelector(".search-button"),topCategory=document.querySelector(".search-category");
 const category=document.getElementById("category-filter"),department=document.getElementById("department-filter"),semester=document.getElementById("semester-filter"),sort=document.getElementById("sort-filter");
 const results=document.querySelector(".browse-results"),pagination=document.querySelector(".browse-pagination");
 let resources=[],page=1,perPage=8;
 try{
  const data=await apiRequest("/api/resources");resources=data.resources;
  if(category){const {categories}=await apiRequest("/api/resources/categories");const selected=category.value;category.replaceChildren(new Option("All Categories",""),...categories.map(c=>new Option(c.name,c.name)));category.value=selected;}
 }catch(e){alert(e.message);return;}
 function render(){
  const q=(search?.value||"").toLowerCase().trim();
  let semValue=String(semester?.value||"").replace(/\\D/g,"");
  let list=resources.filter(r=>(!q||[r.title,r.description,r.course,r.department,r.uploader,r.category].join(" ").toLowerCase().includes(q))&&(!category?.value||r.category===category.value)&&(!department?.value||r.department===department.value)&&(!semValue||String(r.semester||"").replace(/\\D/g,"")===semValue));
  if(sort?.value==="title")list.sort((a,b)=>a.title.localeCompare(b.title));
  else if(sort?.value==="downloads")list.sort((a,b)=>b.download_count-a.download_count);
  else list.sort((a,b)=>sort?.value==="oldest"?new Date(a.created_at)-new Date(b.created_at):new Date(b.created_at)-new Date(a.created_at));
  if(results)results.textContent=list.length?"Showing "+list.length+" results":"No resources found";
  grid.replaceChildren();const total=Math.ceil(list.length/perPage);if(page>total)page=1;
  list.slice((page-1)*perPage,page*perPage).forEach(r=>{
   const card=document.createElement("article");card.className="resource-card";
   const cover=document.createElement("div");cover.className="resource-cover cover-one";
   const h=document.createElement("h2");h.textContent=r.course||r.title;
   const label=document.createElement("span");label.className="file-label";label.textContent=(r.original_file_name.split(".").pop()||"FILE").toUpperCase();
   cover.append(h,label);
   const info=document.createElement("div");info.className="resource-info";
   const title=document.createElement("h3");title.textContent=r.title;
   const tags=document.createElement("div");tags.className="resource-tags";
   [r.department||"General",r.semester?("Semester "+r.semester):"All Semesters",r.category].forEach(t=>{const s=document.createElement("span");s.textContent=t;tags.append(s);});
   const meta=document.createElement("div");meta.className="resource-meta";
   const uploader=document.createElement("span");uploader.textContent=r.uploader;
   const date=document.createElement("span");date.textContent=new Date(r.created_at).toLocaleDateString();
   meta.append(uploader,date);
   const dl=document.createElement("a");dl.className="download-info";dl.href="/api/resources/"+r.id+"/download";dl.textContent="Download • "+r.download_count+" downloads";
   const report=document.createElement("a");report.href="/report-resource.html?id="+r.id;report.textContent="Report";
   info.append(title,tags,meta,dl,report);card.append(cover,info);grid.append(card);
  });
  if(!list.length)grid.textContent="No approved resources match your search.";
  if(pagination){pagination.replaceChildren();for(let i=1;i<=total;i++){const b=document.createElement("button");b.textContent=i;b.className=i===page?"selected":"";b.onclick=()=>{page=i;render();};pagination.append(b);}}
 }
 const apply=()=>{page=1;render();};
 [search,category,department,semester,sort].filter(Boolean).forEach(el=>el.addEventListener("input",apply));
 searchButton?.addEventListener("click",()=>{if(search&&topSearch)search.value=topSearch.value;apply();});
 topSearch?.addEventListener("keydown",e=>{if(e.key==="Enter"){if(search)search.value=topSearch.value;apply();}});
 topCategory?.addEventListener("change",()=>{if(category)category.value=topCategory.value==="All"?"":topCategory.value==="Notes"?"Lecture Notes":topCategory.value;apply();});
 render();
})();