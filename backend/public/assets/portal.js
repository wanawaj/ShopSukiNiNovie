 (async()=>{
 const form=document.querySelector('#portalLogin');if(!form)return;
 let csrf='';
 const endpoint=form.dataset.endpoint||'';
 const wanted=endpoint.includes('/superadmin-login.php')?'super_admin':endpoint.includes('/admin-login.php')?'admin':'customer';
 try{const response=await fetch('/api/me.php',{credentials:'same-origin'});const data=await response.json();csrf=data.csrfToken||'';if(data.user?.role===wanted&&!data.user.mustChangePassword)location.replace(form.dataset.destination)}catch{}
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const button=form.querySelector('button');const error=document.querySelector('#portalError');button.disabled=true;error.textContent='';
  try{
   const values=Object.fromEntries(new FormData(form));
   const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify(values)});
   const data=await response.json();if(!response.ok)throw new Error(data.error||'Unable to sign in.');
   location.href=data.redirect||form.dataset.destination;
  }catch(failure){error.textContent=failure.message;button.disabled=false}
 });
})();
