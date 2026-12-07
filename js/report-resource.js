const form=document.querySelector(".report-form-panel form")||document.querySelector(".report-content form");
if(form)form.addEventListener("submit",async e=>{
 e.preventDefault();
 const resourceRef=document.querySelector("#resource-link").value.trim();
 const title=document.querySelector("#resource-title").value.trim();
 const reason=document.querySelector("#reason").value;
 const details=document.querySelector("#description").value.trim();
 const id=Number(resourceRef.match(/\d+/)?.[0]);
 if(!id)return alert("Enter the numeric ID of the approved resource you are reporting.");
 try{const r=await apiRequest("/api/system/reports",{method:"POST",body:JSON.stringify({resource_id:id,reason,details:"Reported item: "+title+"\n"+details})});alert(r.message);form.reset();}
 catch(err){alert(err.message);}
});