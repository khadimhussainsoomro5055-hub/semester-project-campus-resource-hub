const faqSearch=document.querySelector(".faq-search input");
faqSearch?.addEventListener("input",()=>document.querySelectorAll(".faq-item").forEach(item=>item.hidden=!item.textContent.toLowerCase().includes(faqSearch.value.toLowerCase())));
const messageInput=document.getElementById("message"),subjectInput=document.getElementById("subject"),counter=document.querySelector(".message-count"),send=document.querySelector(".send-message-button");
messageInput?.addEventListener("input",()=>{if(counter)counter.textContent=messageInput.value.length+" / 500 characters";});
send?.addEventListener("click",async()=>{
 const message=messageInput.value.trim();if(message.length<5)return alert("Please enter a message of at least five characters.");
 try{const r=await apiRequest("/api/system/support",{method:"POST",body:JSON.stringify({subject:subjectInput.value,message})});alert(r.message+" Ticket #"+r.ticketId);messageInput.value="";if(counter)counter.textContent="Maximum 500 characters";}
 catch(e){alert(e.message);}
});