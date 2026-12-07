(async function(){
 const grid=document.querySelector(".physical-books-grid");if(!grid)return;
 try{
  const {books}=await apiRequest("/api/books");grid.replaceChildren();
  books.forEach(book=>{
   const card=document.createElement("article");card.className="physical-book-card";
   const main=document.createElement("div");main.className="physical-book-main";
   const details=document.createElement("div");details.className="physical-book-details";
   const title=document.createElement("h3");title.textContent=book.title;
   const author=document.createElement("p");author.textContent="By "+(book.author||"Not specified");
   const owner=document.createElement("p");owner.textContent="Shared by "+book.owner;
   const condition=document.createElement("span");condition.className="book-condition";condition.textContent=book.condition_label.replace("_"," ");
   details.append(title,author,owner,condition);main.append(details);card.append(main);
   const actions=document.createElement("div");actions.className="physical-book-actions";
   const link=document.createElement("a");link.href="/book-details.html?id="+book.id;link.textContent="View Details";link.className="secondary-btn";
   const btn=document.createElement("button");btn.type="button";btn.textContent="Request to Borrow";btn.addEventListener("click",async()=>{try{const r=await apiRequest("/api/books/"+book.id+"/requests",{method:"POST",body:JSON.stringify({message:"I would like to borrow this book."})});alert(r.message);}catch(e){alert(e.message);}});
   actions.append(link,btn);card.append(actions);grid.append(card);
  });
  if(!books.length)grid.textContent="No physical books are currently available.";
 }catch(e){alert(e.message);}
})();