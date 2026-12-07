const form=document.querySelector(".report-form-panel form")||document.querySelector(".report-content form");
const submit=document.querySelector(".report-form-panel .primary-btn");
async function submitReport(){
 const ref=document.querySelector("#resource-link").value.trim();
 const title=document.querySelector("#resource-title").value.trim();
 const reason=document.querySelector("#reason").value;
 const details=document.querySelector("#description").value.trim();
 const type=document.querySelector("#content-type").value;
 const id=Number(ref.match(/\d+/)?.[0]||new URLSearchParams(location.search).get("id"));
 if(!id)return alert("Enter the numeric ID of the resource or book listing.");
 try{
  const payload={content_type:type==="Physical Book Listing"?"book":"resource",reason,details:"Reported item: "+title+"\n"+details};
  if(payload.content_type==="book")payload.book_id=id;else payload.resource_id=id;
  const r=await apiRequest("/api/system/reports",{method:"POST",body:JSON.stringify(payload)});
  alert(r.message);form.reset();
 }catch(e){alert(e.message);}
}
if(form)form.addEventListener("submit",e=>{e.preventDefault();submitReport();});
if(submit)submit.addEventListener("click",submitReport);
const params=new URLSearchParams(location.search),id=params.get("id");
if(id){document.getElementById("resource-link").value=id;document.getElementById("content-type").value=params.get("type")==="book"?"Physical Book Listing":"Academic Resource";}
