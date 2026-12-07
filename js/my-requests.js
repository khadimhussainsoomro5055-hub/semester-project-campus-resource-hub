(async function(){
 const list=document.querySelector(".requests-list");if(!list)return;
 const user=await loadCurrentUser();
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
   if(r.status==="pending"&&r.owner_id===user.id){
    for(const state of ["accepted","rejected"]){const b=document.createElement("button");b.textContent=state[0].toUpperCase()+state.slice(1);b.onclick=async()=>{try{await apiRequest("/api/books/requests/"+r.id+"/respond",{method:"PATCH",body:JSON.stringify({status:state})});location.reload();}catch(e){alert(e.message);}};card.append(b);}
   }
   if(r.status==="pending"&&r.borrower_id===user.id){const cancel=document.createElement("button");cancel.textContent="Cancel";cancel.onclick=async()=>{try{await apiRequest("/api/books/requests/"+r.id+"/cancel",{method:"PATCH"});location.reload();}catch(e){alert(e.message);}};card.append(cancel);}
   if(r.status==="accepted"&&r.owner_id===user.id){const returned=document.createElement("button");returned.textContent="Mark Returned";returned.onclick=async()=>{try{await apiRequest("/api/books/requests/"+r.id+"/returned",{method:"PATCH"});location.reload();}catch(e){alert(e.message);}};card.append(returned);}
   list.append(card);
  });
  if(!requests.length)list.textContent="You have no borrowing requests yet.";
 }catch(e){alert(e.message);}
})();