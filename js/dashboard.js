(async function(){
 const user=await loadCurrentUser();
 if(!user)return;
 try{
  const data=await apiRequest("/api/system/dashboard");
  const welcome=document.querySelector(".welcome-text h1");
  if(welcome) welcome.textContent="Welcome, "+user.fullName;
  const list=document.querySelector(".resource-list");
  if(list){
   list.replaceChildren();
   for(const r of data.recentResources){
    const item=document.createElement("article");item.className="resource-item";
    const h=document.createElement("h3");h.textContent=r.title;
    const meta=document.createElement("p");meta.textContent=r.status+" • "+new Date(r.created_at).toLocaleDateString();
    const link=document.createElement("a");link.textContent="View my uploads";link.href="/my-uploads.html";
    item.append(h,meta,link);list.append(item);
   }
   if(!data.recentResources.length) list.textContent="You have not uploaded any resources yet.";
  }
  const activity=document.querySelector(".recent-activity");
  if(activity){
   activity.replaceChildren();
   const entries=[...data.recentRequests.map(r=>({label:"Book request: "+r.title,status:r.status,date:r.created_at})),...data.recentResources.map(r=>({label:"Resource uploaded: "+r.title,status:r.status,date:r.created_at}))];
   entries.sort((a,b)=>new Date(b.date)-new Date(a.date));
   for(const a of entries.slice(0,8)){const p=document.createElement("p");p.textContent=a.label+" — "+a.status+" ("+new Date(a.date).toLocaleDateString()+")";activity.append(p);}
   if(!entries.length)activity.textContent="Your recent activity will appear here.";
  }
 }catch(e){console.error(e);alert(e.message);}
})();