(async function(){
 const grid=document.querySelector(".physical-books-grid");if(!grid)return;
 const search=document.querySelector(".physical-search-box input");
 const filters=[...document.querySelectorAll(".physical-filter-row select")];
 const heading=document.querySelector(".physical-heading");
 const form=document.createElement("form");form.className="add-book-form";
 form.innerHTML='<h2>Share a Physical Book</h2><input name="title" placeholder="Book title" required><input name="author" placeholder="Author"><input name="department" placeholder="Department"><input name="semester" placeholder="Semester (e.g. 5th Semester)"><select name="condition"><option value="good">Good</option><option value="like_new">Like new</option><option value="fair">Fair</option><option value="new">New</option></select><textarea name="description" placeholder="Pickup details and description"></textarea><button type="submit">List My Book</button>';
 heading?.after(form);
 form.addEventListener("submit",async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form));try{const r=await apiRequest("/api/books",{method:"POST",body:JSON.stringify(data)});alert(r.message);form.reset();await load();}catch(err){alert(err.message);}});
 let books=[];
 async function load(){try{const d=await apiRequest("/api/books");books=d.books;render();}catch(e){alert(e.message);}}
 function render(){
  const q=(search?.value||"").toLowerCase();const list=books.filter(b=>(!q||[b.title,b.author,b.owner].join(" ").toLowerCase().includes(q))&&(!filters[0]||filters[0].value==="All Departments"||b.department===filters[0].value)&&(!filters[1]||filters[1].value==="All Semesters"||b.semester===filters[1].value||("Semester "+String(b.semester||"").replace(/\D/g,""))===filters[1].value)&&(!filters[2]||filters[2].value==="All Conditions"||b.condition_label===filters[2].value.toLowerCase().replace(" condition","").replace(" ","_")));
  if(filters[3]?.value==="Title A-Z")list.sort((a,b)=>a.title.localeCompare(b.title));
  else if(filters[3]?.value==="Oldest First")list.reverse();
  grid.replaceChildren();
  list.forEach(b=>{
   const card=document.createElement("article");card.className="physical-book-card";
   const main=document.createElement("div");main.className="physical-book-main";
   const cover=document.createElement("div");cover.className="physical-cover cover-one";const coverTitle=document.createElement("h2");coverTitle.textContent=b.title;cover.append(coverTitle);
   const details=document.createElement("div");details.className="physical-book-details";
   const title=document.createElement("h3");title.textContent=b.title;
   const author=document.createElement("p");author.textContent="Author: "+(b.author||"Not specified");
   const owner=document.createElement("p");owner.textContent="Shared by "+b.owner;
   const department=document.createElement("p");department.textContent=b.department||"Department not specified";
   const semester=document.createElement("p");semester.textContent=b.semester||"Semester not specified";
   const condition=document.createElement("span");condition.className="book-condition";condition.textContent=b.condition_label.replace("_"," ");
   details.append(title,author,owner,department,semester,condition);main.append(cover,details);card.append(main);
   const actions=document.createElement("div");actions.className="physical-book-actions";
   const request=document.createElement("button");request.type="button";request.className="borrow-button";request.textContent="Request to Borrow";
   request.onclick=async()=>{try{const d=await apiRequest("/api/books/"+b.id+"/requests",{method:"POST",body:JSON.stringify({message:"I would like to arrange a time to borrow this book."})});alert(d.message);}catch(e){alert(e.message);}};
   const report=document.createElement("a");report.href="/report-resource.html?type=book&id="+b.id;report.textContent="Report";actions.append(request,report);card.append(actions);grid.append(card);
  });
  if(!list.length)grid.textContent="No physical books are currently available.";
 }
 search?.addEventListener("input",render);filters.forEach(f=>f.addEventListener("change",render));await load();
})();