(()=>{
 const root=document.querySelector('#adminApp');if(!root)return;
 const nav=document.querySelector('#adminNav');let customerStatsRequested=false;
 function clean(){
  root.querySelectorAll('p').forEach(node=>{const text=node.textContent.trim();if(text.startsWith('Loading')&&/[Ãâ]/.test(text))node.textContent='Loading...'});
  if(root.dataset.role==='super_admin')nav?.querySelectorAll('[data-tab="activity"]').forEach(node=>node.remove());
  const customerRing=root.querySelector('.sa-customer-ring');
  if(root.dataset.role==='super_admin'&&customerRing&&!customerStatsRequested){customerStatsRequested=true;fetch('/api/admin/summary.php',{credentials:'same-origin'}).then(r=>r.json()).then(data=>{const dashboard=data.dashboard||{},active=Number(dashboard.activeCustomers||0),inactive=Number(dashboard.inactiveCustomers||0),total=active+inactive,activePercent=total?active/total*100:0;customerRing.style.background=`conic-gradient(#27b45d 0 ${activePercent}%,#e9c94a ${activePercent}% 100%)`;const legend=document.createElement('div');legend.className='sa-legend';legend.innerHTML=`<span><i style="background:#27b45d"></i>Active <b>${active}</b></span><span><i style="background:#e9c94a"></i>Inactive <b>${inactive}</b></span>`;customerRing.closest('.sa-activity-card')?.append(legend)}).catch(()=>{customerStatsRequested=false})}
  root.querySelectorAll('table tbody td').forEach(cell=>{
   const table=cell.closest('table'),heading=table?.querySelectorAll('thead th')[cell.cellIndex]?.textContent.trim().toLowerCase()||'';
   if(!['price','total'].includes(heading)||!/[Ãâ]/.test(cell.textContent))return;
   const amount=cell.textContent.trim().match(/\d[\d,]*\.\d{2}$/);if(amount)cell.textContent=`₱${amount[0]}`;
  });
 }
 clean();new MutationObserver(clean).observe(root,{childList:true,subtree:true,characterData:true});if(nav)new MutationObserver(clean).observe(nav,{childList:true,subtree:true});
})();
