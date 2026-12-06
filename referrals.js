'use strict';
(async()=>{
 const root=document.getElementById('loan-pilot');if(!root)return;
 const $=s=>root.querySelector(s),role=root.dataset.role;
 root.querySelector(`[data-role-panel="${role}"]`).hidden=false;
 const API='https://elder-guide-reminders.elder-guide-notifications.workers.dev';
 const storeKey='dingge-loan-pilot-'+role;
 const allowed=['customer','broker','owner'];if(!allowed.includes(role))return;
 const stamp=v=>new Date(v).toLocaleString('zh-CN',{timeZone:'Australia/Sydney',hour12:false});
 let auth=null,busy=false,polling=false,publicKey=null,subscription=null;
 const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch{return null;}};
 const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{status('浏览器未允许本机保存；请保留原专属链接，以便再次打开。');}};
 const status=(message,error=false)=>{const el=$('#referral-status');el.textContent=message;el.classList.toggle('error',error);};
 const fragment=new URLSearchParams(location.hash.slice(1));
 if(fragment.has('key')){
  if(/^[a-f0-9-]{36}$/.test(fragment.get('room')||'')&&/^[a-f0-9]{64}$/.test(fragment.get('key')||'')){auth={room:fragment.get('room'),key:fragment.get('key')};save(storeKey,auth);}
  history.replaceState(null,'',location.pathname+location.search);
 }
 auth=auth||read(storeKey);
 const link=(page,credential)=>new URL(page,location.href).href+'#'+new URLSearchParams(credential).toString();
 async function post(path,body={},credential=auth){
  const response=await fetch(API+'/referrals/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...credential,...body}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
  let value;try{value=await response.json();}catch{throw Error('后台返回异常，请稍后重试');}
  if(!response.ok)throw Error(value.error||'操作失败，请重试');return value;
 }
 function creatorLinks(){const bundle=read('dingge-loan-pilot-links');if(!bundle||bundle.room!==auth?.room)return;$('#pilot-share').hidden=false;$('#broker-link').value=bundle.broker;$('#owner-link').href=bundle.owner;}
 function showAuth(){
  if(role==='customer'){$('#pilot-start').hidden=!!auth;$('#loan-form').hidden=!auth;if(auth)creatorLinks();}
  $('#records-panel').hidden=!auth;
  if(!auth&&role!=='customer')status('请使用创建者发给您的专属链接。普通页面地址不能查询或确认接收。',true);
 }
 async function refresh(manual=false){
  if(!auth||polling)return;polling=true;
  try{
   const result=await post('list');if(result.role!==role)throw Error('入口角色不匹配，请使用对应专属链接');
   publicKey=result.publicKey;renderRecords(result);$('#referral-sync').textContent='已同步：'+stamp(Date.now())+' · 试用截止：'+stamp(result.expiresAt);
   if(manual)status('已从后台读取最新状态。');
  }catch(e){status(e.name==='TimeoutError'?'连接超时，请重试；没有显示新状态。':e.message,true);}
  finally{polling=false;}
 }
 function renderRecords({records,logs}){
  const list=$('#referral-records');list.replaceChildren();
  if(!records.length){const p=document.createElement('p');p.textContent=role==='broker'?'还没有咨询，请让对方在客户页提交示例。':'尚无咨询；填写并提交示例后，这里会显示后台记录。';list.append(p);return;}
  for(const record of records){
   const section=document.createElement('article');section.className='referral-record';
   const h=document.createElement('h3');h.textContent=record.id;section.append(h);
   const fields=[['状态',record.state==='accepted'?'经纪已确认接收':'等待经纪确认'],['示例客户','王女士（固定示例，无真实联系方式）'],['事项',record.purpose==='purchase'?'买房贷款咨询':'现有房贷转贷咨询'],['登记来源','生活指南内 · 跨手机试用'],['同意版本','主动提交 · demo-v1'],['提交时间',stamp(record.created_at)]];
   if(record.accepted_at)fields.push(['接收时间',stamp(record.accepted_at)]);
   const dl=document.createElement('dl');for(const [k,v] of fields){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.append(dt,dd);}section.append(dl);
   if(role==='broker'&&record.state==='pending'){
    const button=document.createElement('button');button.type='button';button.className='primary';button.textContent='确认接收这位示例客户';
    button.addEventListener('click',async()=>{button.disabled=true;try{await post('accept',{id:record.id});status('接收已保存，对方刷新后可见。');await refresh();}catch(e){status(e.message,true);button.disabled=false;}});section.append(button);
   }
   if(role==='owner'){const ol=document.createElement('ol');for(const event of logs.filter(l=>l.record_id===record.id).reverse()){const li=document.createElement('li');li.textContent=stamp(event.at)+' · '+(event.actor==='broker'?'指定经纪确认接收':'客户主动同意并提交，后台生成编号');ol.append(li);}section.append(ol);}
   list.append(section);
  }
 }
 $('#create-room').addEventListener('click',async()=>{
  const button=$('#create-room');button.disabled=true;status('正在创建私有试用记录…');
  try{
   const result=await post('rooms',{},null);auth={room:result.room,key:result.keys.customer};
   const broker={room:result.room,key:result.keys.broker},owner={room:result.room,key:result.keys.owner};
   save(storeKey,auth);save('dingge-loan-pilot-owner',owner);
   const bundle={room:result.room,broker:link('loan-inbox.html',broker),owner:link('loan-records.html',owner)};save('dingge-loan-pilot-links',bundle);
   showAuth();status('试用已创建。先把经纪链接发给朋友，再提交示例咨询。');await refresh();
  }catch(e){status(e.message,true);}finally{button.disabled=false;}
 });
 $('#copy-broker').addEventListener('click',async()=>{const input=$('#broker-link');try{await navigator.clipboard.writeText(input.value);status('经纪链接已复制，只发给参与试用的朋友。');}catch{input.focus();input.select();status('请长按或手动复制已选中的经纪链接。');}});
 $('#loan-form').addEventListener('submit',async event=>{
  event.preventDefault();if(busy||!auth||!$('#loan-consent').checked)return;
  busy=true;$('#submit-loan').disabled=true;status('正在保存示例咨询…');
  const pendingKey='dingge-loan-pending-'+auth.room;
  let pending=read(pendingKey);if(!pending){pending={requestId:crypto.randomUUID(),purpose:$('#loan-purpose').value};save(pendingKey,pending);}
  try{const result=await post('submit',{...pending,consent:'demo-v1'});try{localStorage.removeItem(pendingKey);}catch{}
   $('#loan-receipt').hidden=false;$('#loan-receipt').textContent='后台已保存。咨询编号：'+result.id+'。经纪可以在另一台手机查看并确认；是否弹出提醒取决于对方通知授权。';
   $('#loan-consent').checked=false;status('提交成功；下方状态会随经纪确认自动更新。');await refresh();
  }catch(e){status('未确认保存成功：'+e.message+'。可重试，系统会核对同一笔编号。',true);}
  finally{busy=false;$('#submit-loan').disabled=false;}
 });
 $('#reload-records').addEventListener('click',()=>refresh(true));
 async function registration(){
  if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))throw Error('当前浏览器不支持网页提醒。可在系统浏览器打开并保持收件箱查看。');
  await navigator.serviceWorker.register('sw.js');
  return Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('网页提醒尚未就绪，请刷新重试')),12000))]);
 }
 function vapid(value){const text=atob(value.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-value.length%4)%4));return Uint8Array.from(text,c=>c.charCodeAt(0));}
 async function pushAction(kind){
  const button=$('#push-'+kind);button.disabled=true;
  try{
   if(!auth)throw Error('请先用经纪专属链接打开。');
   if(!('Notification' in window))throw Error('当前浏览器不支持网页提醒，请在系统浏览器打开；也可保持收件箱查看。');
   if(kind==='on'&&Notification.permission==='default'){const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('没有获得通知权限。仍可打开收件箱查看。');}
   const reg=await registration();subscription=await reg.pushManager.getSubscription();
   if(kind==='on'){
    if(Notification.permission!=='granted')throw Error('请在系统设置允许通知；iPhone需先加到主屏幕。');
    if(!publicKey){await refresh();if(!publicKey)throw Error('未能读取提醒配置，请重试。');}
    const created=!subscription;subscription=subscription||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:vapid(publicKey)});
    try{await post('push',{subscription:subscription.toJSON()});}catch(e){if(created){await subscription.unsubscribe();subscription=null;}throw e;}
    $('#push-note').textContent='本机提醒已登记。请发送测试，再回到手机桌面检查是否真的收到。';
   }else if(kind==='test'){
    if(!subscription)throw Error('请先开启新咨询提醒。');await post('test-push',{subscription:subscription.toJSON()});$('#push-note').textContent='推送服务已接受测试；请到手机桌面检查，不能据此保证已送达。';
   }else{
    if(subscription)await post('unpush',{subscription:subscription.toJSON()});$('#push-note').textContent='本组的本机提醒已关闭。不会取消您已有的活动提醒。';
   }
  }catch(e){status(e.message||'通知操作失败，请重试',true);}finally{button.disabled=false;}
 }
 for(const kind of ['on','test','off'])$('#push-'+kind).addEventListener('click',()=>pushAction(kind));
 showAuth();if(auth)await refresh();
 setInterval(()=>{if(!document.hidden)refresh();},10000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
})();
