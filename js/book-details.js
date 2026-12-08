(async function(){
 const id=new URLSearchParams(location.search).get("id");
 const button=document.querySelector(".primary-btn");
 if(!id){if(button)button.disabled=true;return;}
 try{
  const {books}=await apiRequest("/api/books");
  const book=books.find(b=>String(b.id)===id);
  if(!book)throw new Error("This book is no longer available.");
  const title=document.querySelector(".book-intro h1, .book-overview h1, .book-title");
  if(title)title.textContent=book.title;
  const subtitle=document.querySelector(".book-subtitle");if(subtitle)subtitle.textContent="By "+(book.author||"Not specified")+" • Shared by "+book.owner;
  if(button)button.addEventListener("click",async()=>{try{const r=await apiRequest("/api/books/"+id+"/requests",{method:"POST",body:JSON.stringify({message:"I would like to borrow this book."})});alert(r.message);}catch(e){alert(e.message);}});
 }catch(e){alert(e.message);}
})();