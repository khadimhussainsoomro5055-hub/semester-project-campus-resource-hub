(async function(){
 const $=id=>document.getElementById(id);
 const sections=["Dashboard","Manage Resources","Manage Categories","Manage Students","Physical Books","Book Requests","Reports","Support Messages"];
 let current="Dashboard",cache={};
 const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text??"—";return n;};
 async function fetchSection(){
  const map={
   Dashboard:["/api/system/admin/overview","stats"],
   "Manage Resources":["/api/system/admin/resources","resources"],
   "Manage Students":["/api/system/admin/users","users"],
   "Manage Categories":["/api/system/admin/categories","categories"],
   "Physical Books":["/api/system/admin/books","books"],
   "Book Requests":["/api/system/admin/book-requests","requests"],
   Reports:["/api/system/admin/reports","reports"],
   "Support Messages":["/api/system/admin/support","messages"]
  };
  const [url,key]=map[current];const data=await apiRequest(url);cache[current]=data[key]??data.stats;render();
 }
 function actionButton(label,fn){const b=el("button",label);b.addEventListener("click",fn);return b;}
 async function act(url,method,body){try{const r=await apiRequest(url,{method,body:body?JSON.stringify(body):undefined});alert(r.message||"Updated.");await fetchSection();}catch(e){alert(e.message);}}
 function render(){
  $("heading").textContent=current==="Dashboard"?"Admin Dashboard":current;$("tableTitle").textContent=current==="Dashboard"?"Platform Overview":current;
  $("stats").replaceChildren();$("thead").replaceChildren();$("tbody").replaceChildren();
  if(current==="Dashboard"){
   const stats=cache[current]||{};Object.entries(stats).forEach(([k,v])=>{const card=el("div","");card.className="admin-stat";card.append(el("span",k.replace(/[A-Z]/g," $&")),el("strong",v||0));$("stats").append(card);});
   $("empty").hidden=false;$("empty").textContent="Choose a section from the left menu to manage platform records.";$("count").textContent="";return;
  }
  const rows=cache[current]||[];
  if(current==="Manage Categories"){
   let add=$("addCategory");
   if(!add){add=el("button","Add Category");add.id="addCategory";$("tableTitle").after(add);}
   add.hidden=false;add.onclick=async()=>{const name=prompt("Category name:");if(!name)return;const description=prompt("Category description (optional):")||"";await act("/api/system/admin/categories","POST",{name,description});};
  }else{const add=$("addCategory");if(add)add.hidden=true;}
  const columns={
   "Manage Resources":["title","uploader","category","status"],
   "Manage Students":["name","email","department","semester","status"],
   "Manage Categories":["name","description","is_active"],
   "Physical Books":["title","author","owner","availability"],
   "Book Requests":["bookTitle","owner","requester","status"],
   Reports:["title","reason","reporter","status"],
   "Support Messages":["subject","sender","status"]
  }[current];
  const head=el("tr","");columns.concat("Actions").forEach(c=>head.append(el("th",c)));$("thead").append(head);
  const query=$("search").value.toLowerCase(),filter=$("filter").value;let count=0;
  rows.filter(r=>columns.some(c=>String(r[c]??"").toLowerCase().includes(query))&&(!filter||String(r.status)===filter)).forEach(r=>{
   const tr=el("tr","");columns.forEach(c=>tr.append(el("td",r[c])));
   const td=el("td","");
   td.append(actionButton("View",()=>{const d=$("detailBody");d.replaceChildren();Object.entries(r).forEach(([k,v])=>{d.append(el("dt",k),el("dd",v));});$("details").showModal();}));
   if(current==="Manage Resources"&&r.status==="pending"){
    td.append(actionButton("Approve",()=>act("/api/resources/admin/"+r.id+"/review","PATCH",{status:"approved"})));
    td.append(actionButton("Reject",()=>act("/api/resources/admin/"+r.id+"/review","PATCH",{status:"rejected",reason:"Does not meet upload guidelines"})));
   }
   if(current==="Manage Resources")td.append(actionButton("Remove",()=>act("/api/system/admin/resources/"+r.id,"DELETE")));
   if(current==="Manage Categories")td.append(actionButton(r.is_active?"Deactivate":"Activate",()=>act("/api/system/admin/categories/"+r.id,"PUT",{name:r.name,description:r.description,is_active:!r.is_active})));
   if(current==="Manage Students")td.append(actionButton(r.status==="active"?"Suspend":"Activate",()=>act("/api/system/admin/users/"+r.id+"/status","PATCH",{status:r.status==="active"?"suspended":"active"})));
   if(current==="Physical Books")td.append(actionButton("Remove",()=>act("/api/system/admin/books/"+r.id,"DELETE")));
   if(current==="Reports"&&r.status==="open"){td.append(actionButton("Review",()=>act("/api/system/admin/reports/"+r.id+"/status","PATCH",{status:"reviewed"})),actionButton("Dismiss",()=>act("/api/system/admin/reports/"+r.id+"/status","PATCH",{status:"dismissed"})));}
   if(current==="Support Messages"&&r.status==="open")td.append(actionButton("Resolve",()=>act("/api/system/admin/support_messages/"+r.id+"/status","PATCH",{status:"resolved"})));
   tr.append(td);$("tbody").append(tr);count++;
  });
  $("empty").hidden=count!==0;$("count").textContent="Showing "+count+" records";
  const statuses=[...new Set(rows.map(r=>r.status).filter(Boolean))];const selected=filter;$("filter").replaceChildren(new Option("All statuses",""),...statuses.map(s=>new Option(s,s)));$("filter").value=selected;
 }
 sections.forEach(name=>{const b=el("button",name);b.className="menu-item";b.addEventListener("click",async()=>{current=name;$("search").value="";$("filter").value="";try{await fetchSection();}catch(e){alert(e.message);}});$("menu").append(b);});
 $("search").addEventListener("input",render);$("filter").addEventListener("change",render);$("closeDetails").addEventListener("click",()=>$("details").close());
 try{await loadCurrentUser();await fetchSection();}catch(e){alert(e.message);}
})();