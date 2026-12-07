const form=document.querySelector(".report-form-panel form")||document.querySelector(".report-content form");
const submit=document.querySelector(".report-form-panel .primary-btn");
async function submitReport(){
 const ref=document.querySelector("#resource-link").value.trim();
 const title=document.querySelector("#resource-title").value.trim();
 const reason=document.querySelector("#reason").value;
 const details=document.querySelector("#description").value.trim();
 const type=document.querySelector("#content-type").value;
 const id=Number(ref.match(/\d+/)?.[0]||new URLSearchParams(location.search).get("id"));
 if(type==="Physical Book Listing")return alert("Book listing reports are not enabled yet. Please contact support.");
 if(!id)return alert("Enter the numeric ID of the approved resource. You can open a resource and use its Report link to prefill the ID.");
 try{
  const r=await apiRequest("/api/system/reports",{method:"POST",body:JSON.stringify({resource_id:id,reason,details:"Reported item: "+title+"\n"+details})});
  alert(r.message);form.reset();
 }catch(e){alert(e.message);}
}
if(form)form.addEventListener("submit",e=>{e.preventDefault();submitReport();});
if(submit)submit.addEventListener("click",submitReport);
const idParam=new URLSearchParams(location.search).get("id");
if(idParam){const link=document.getElementById("resource-link");if(link)link.value=idParam;const type=document.getElementById("content-type");if(type)type.value="Academic Resource";}
