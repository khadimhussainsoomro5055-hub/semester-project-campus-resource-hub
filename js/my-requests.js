(async function(){
 const list=document.querySelector(".requests-list");if(!list)return;
 try{
  const {requests}=await apiRequest("/api/books/requests/mine");list.replaceChildren();
  requests.forEach(r=>{
   const card=document.createElement("article");card.className="request-card saved-request-card";
   const title=document.createElement("h3");title.textContent=r.title;
   const owner=document.createElement("p");owner.textContent="Owner: "+r.owner;
   const borrower=document.createElement("p");borrower.textContent="Borrower: "+r.borrower;
   const status=document.createElement("p");status.textContent="Status: "+r.status;
   const date=document.createElement("p");date.textContent=new Date(r.created_at).toLocaleDateString();
   card.append(title,owner,borrower,status,date);
   if(r.status==="pending" && r.owner===document.querySelector(".profile-info h4")?.textContent){
    for(const state of ["accepted","rejected"]){const b=document.createElement("button");b.textContent=state[0].toUpperCase()+state.slice(1);b.addEventListener("click",async()=>{try{await apiRequest("/api/books/requests/"+r.id+"/respond",{method:"PATCH",body:JSON.stringify({status:state})});location.reload();}catch(e){alert(e.message);}});card.append(b);}
   }
   list.append(card);
  });
  if(!requests.length)list.textContent="You have no borrowing requests yet.";
 }catch(e){alert(e.message);}
})();