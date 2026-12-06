'use strict';
(async()=>{
 const root=document.getElementById('business-app');if(!root)return;
 const $=s=>root.querySelector(s),API='https://elder-guide-reminders.elder-guide-notifications.workers.dev/business/';
 const stamp=v=>new Date(v).toLocaleString('zh-CN',{timeZone:'Australia/Sydney',hour12:false});
 const status=(s,error=false)=>{$('#biz-status').textContent=s;$('#biz-status').classList.toggle('error',error);};
 const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch{return null;}};
 const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{status('本机无法保存入口，请保留原邀请链接。',true);}};
 const qs=new URLSearchParams(location.search),fragment=new URLSearchParams(location.hash.slice(1));
 let role=qs.get('r')||read('dingge-business-last-role')||'owner',auth=null,session=null,applications=[],profiles=[],cases=[],events=[],currentPanel='',syncing=false;
 const roles=['owner','provider','viewer'];if(!roles.includes(role))role='owner';
 if(fragment.has('key')){
  if(/^[a-f0-9-]{36}$/.test(fragment.get('access')||'')&&/^[a-f0-9]{64}$/.test(fragment.get('key')||'')){auth={access:fragment.get('access'),key:fragment.get('key')};save('dingge-business-'+role,auth);save('dingge-business-last-role',role);}
  history.replaceState(null,'',location.pathname+location.search);
 }
 auth=auth||read('dingge-business-'+role);
 const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
 const button=(label,fn,cls='')=>{const node=el('button',label,cls);node.type='button';node.addEventListener('click',async()=>{node.disabled=true;try{await fn();}catch(e){status(e.message,true);}finally{node.disabled=false;}});return node;};
 const field=(label,type='text',value='')=>{const wrap=el('label',label),input=el(type==='textarea'?'textarea':type==='select'?'select':'input');if(input.tagName==='INPUT')input.type=type;input.value=value;wrap.append(input);return {wrap,input};};
 const option=(value,label)=>{const o=el('option',label);o.value=value;return o;};
 function list(parent,rows){const dl=el('dl');for(const[k,v]of rows)dl.append(el('dt',k),el('dd',String(v)));parent.append(dl);}
 async function post(path,data={}){
  const response=await fetch(API+path,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',body:JSON.stringify({...auth,...data}),signal:AbortSignal.timeout(15000)});
  const value=await response.json();if(!response.ok)throw Error(value.error||'操作失败，请稍后重试');return value;
 }
 function pickPanel(name){currentPanel=name;root.querySelectorAll('[data-biz-panel]').forEach(n=>n.hidden=n.dataset.bizPanel!==name);$('#biz-tabs').querySelectorAll('button').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.panel===name)));}
 function setupTabs(){
  const tabs=role==='owner'?[['owner','邀请与审核'],['directory','内部名录'],['funnel','客户与跟进'],['inbox','消息与提醒']]:role==='provider'?[['application','我的申请'],['directory','我的介绍页'],['funnel','我的客户跟进'],['inbox','消息与提醒']]:[['directory','查看专业人士'],['funnel','我的示例咨询']];
  const nav=$('#biz-tabs');nav.replaceChildren();for(const[name,label]of tabs){const b=button(label,()=>pickPanel(name));b.dataset.panel=name;nav.append(b);}pickPanel(currentPanel||tabs[0][0]);
  $('#biz-push-controls').hidden=role==='viewer';
 }
 function renderProfiles(){
  const target=$('#biz-profiles');target.replaceChildren();
  if(!profiles.length){target.append(el('p',role==='provider'?'申请通过后，您的介绍页会自动在这里出现。':'暂无通过审核的内部介绍页。申请未经审核不会显示。'));return;}
  for(const p of profiles){
   const card=el('article',undefined,'biz-profile');const d=p.profile,r=p.review;
   card.append(el('h3',d.name),el('p',d.service,'lead'));
   const labels={reviewed:'已通过内部收录审核',identity:'已核对身份资料',licence:'已核对执业资格资料'};
   card.append(el('span',labels[r.trust]||'已通过内部收录审核','biz-badge'));
   list(card,[['实际服务主体',d.company],['服务地区',d.area],['服务语言',d.languages],['服务介绍',d.intro],['本人提供的资格说明',d.qualification],['网站核对说明',r.reason],['核对日期',stamp(r.checkedAt)]]);
   const source=el('a','查看核对依据');source.href=r.evidence;source.target='_blank';source.rel='noreferrer noopener';card.append(source,el('p','收录及资料核对不等于政府认证、服务担保或贷款审批保证。费用与合同由您和服务商确认。','biz-meta'));
   if(p.revisionPending)card.append(el('p','新资料正在复审，当前展示上次通过的版本。','biz-meta'));
   if(role==='viewer'){
    card.append(button('查看业务联系方式',async()=>{const result=await post('contact-click',{provider:p.id});status('已记录一次联系方式查看，尚不算咨询或成交。');const pnode=el('p','业务联系方式：'+result.contact);card.append(pnode);}));
    const form=el('form'),h=el('h4','通过生活指南联系（内部示例）');
    const purpose=field('咨询事项','select');purpose.input.append(option('purchase','买房贷款咨询（示例）'),option('refinance','现有房贷转贷咨询（示例）'));
    const consent=el('label',undefined,'biz-check'),check=el('input');check.type='checkbox';check.required=true;
    consent.append(check,el('span','我同意把固定示例“王女士”的咨询交给此专业人士，指南记录来源、接收与跟进。本次不填真实联系方式，不产生商业费用。'));
    const submit=el('button','提交示例咨询','primary');submit.type='submit';
    form.append(h,el('p','客户：王女士（固定示例，无真实电话／微信）'),purpose.wrap,consent,submit);
    let requestId=read('business-pending-'+auth.access+'-'+p.id)||null;
    form.addEventListener('submit',async e=>{e.preventDefault();if(!check.checked)return;submit.disabled=true;
     if(!requestId){requestId=crypto.randomUUID();save('business-pending-'+auth.access+'-'+p.id,requestId);}
     try{const result=await post('inquire',{provider:p.id,purpose:purpose.input.value,consent:'case-demo-v1',requestId});try{localStorage.removeItem('business-pending-'+auth.access+'-'+p.id);}catch{}requestId=null;check.checked=false;status('咨询已保存：'+result.id+'。专业人士与Justin的消息中都能看到。');await sync(true);pickPanel('funnel');}catch(err){status(err.message+'；重试不会重复新增同一笔。',true);}finally{submit.disabled=false;}
    });card.append(form);
   }
   target.append(card);
  }
 }
 const appState={invited:'受邀，尚未提交',pending:'已提交，等待Justin审核',approved:'已通过，内部可见',returned:'已退回，请补充',suspended:'已暂停展示'};
 function renderApplications(){
  if(role==='provider'){
   const p=applications[0];if(!p)return;
   $('#biz-application-state').textContent=(appState[p.status]||p.status)+(p.review?.reason?' · '+p.review.reason:'');
   const form=$('#biz-application-form');if(!form.contains(document.activeElement))for(const input of form.querySelectorAll('[name]'))input.value=p.draft[input.name]||'';
   return;
  }
  const target=$('#biz-reviews');target.replaceChildren();
  if(!applications.length)target.append(el('p','先邀请一位专业人士填写申请。'));
  for(const p of applications){
   const article=el('article',undefined,'biz-review');article.append(el('h3',p.draft.name||'受邀尚未填写'),el('p',appState[p.status]||p.status));
   if(p.submitted_at)article.append(el('p','提交：'+stamp(p.submitted_at)+' · 资料版本 '+p.revision,'biz-meta'));
   list(article,Object.entries(p.draft).filter(([k])=>k!=='consent').map(([k,v])=>[{name:'展示名',company:'服务公司',service:'服务内容',area:'地区',languages:'语言',contact:'业务联系',intro:'介绍',qualification:'资格说明',evidence:'本人提供的依据'}[k]||k,v]));
   if(p.status!=='invited'){
    const details=el('details'),summary=el('summary','核对资料并决定');details.append(summary);
    const form=el('form'),decision=field('审核决定','select');decision.input.append(option('approve','通过：自动进入内部名录'),option('return','退回补充'),option('suspend','暂停展示'));
    const trust=field('展示哪一种核对标识','select');trust.input.append(option('reviewed','只作内部收录审核'),option('identity','已实际核对身份资料'),option('licence','已实际核对执业资格资料'));
    const source=field('实际核对的HTTPS原页','url',p.draft.evidence||'');const reason=field('审核说明／退回或暂停原因','textarea',p.review?.reason||'');reason.input.maxLength=300;reason.input.required=true;
    const consent=el('label',undefined,'biz-check'),check=el('input');check.type='checkbox';consent.append(check,el('span','我已核对本次资料及原页；所选标识与实际核对范围一致。通过仅内部上线，未承诺服务或贷款结果。'));
    const submit=el('button','保存审核决定','primary');submit.type='submit';form.append(decision.wrap,trust.wrap,source.wrap,reason.wrap,consent,submit);
    form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;try{await post('review',{id:p.id,revision:p.revision,decision:decision.input.value,trust:trust.input.value,evidence:source.input.value,reason:reason.input.value,reviewConsent:check.checked});status('审核已保存。通过的介绍页已自动进入内部名录，公众仍不能读取。');await sync(true);}catch(err){status(err.message,true);}finally{submit.disabled=false;}});details.append(form);article.append(details);
   }target.append(article);
  }
 }
 const reasonLabels={normal:'正常推进',waiting_client:'等待客户',waiting_provider:'等待受理／贷款方',not_applicable:'不适用，跳过此步',correction:'更正进度',no_change:'本次无变化，定期回报'};
 const statuses={open:'处理中',paused:'暂停',lost:'未成交结束',withdrawn:'客户撤回',completed:'结算完成（示例）'};
 function phase(step){return step<=9?'接洽与需求':step<=14?'材料准备':step<=19?'方案与申请准备':step<=24?'递交与受理':step<=27?'结果与交付':'报酬与对账';}
 function renderCases(){
  const target=$('#biz-cases');target.replaceChildren();const filter=$('#biz-case-filter').value;
  const shown=cases.filter(c=>filter==='all'||filter==='overdue'&&c.overdue||filter==='pending'&&c.step===1||filter==='active'&&c.status==='open');
  if(!shown.length)target.append(el('p','当前没有符合条件的咨询。'));
  for(const c of shown){
   const article=el('article',undefined,'biz-case');article.append(el('h3',c.providerName+' · 王女士（示例）'),el('p','咨询编号：'+c.id,'biz-meta'));
   article.append(el('p',phase(c.step)+' · 第'+c.step+'/30步：'+session.milestones[c.step-1],'biz-badge'));
   list(article,[['业务状态',statuses[c.status]],['首次登记',stamp(c.created_at)],['最近回报',stamp(c.updated_at)],['下次须更新',stamp(c.next_due)]]);
   if(c.overdue)article.append(el('p','已逾期未回报，需专业人士更新。','biz-overdue'));
   const details=el('details'),summary=el('summary','查看跟进历史');details.append(summary);const ol=el('ol',undefined,'biz-history');
   for(const h of events.filter(h=>h.case_id===c.id).reverse())ol.append(el('li',stamp(h.at)+' · '+({owner:'平台',provider:'专业人士',viewer:'客户'}[h.actor_role])+' · 第'+h.step+'步 '+session.milestones[h.step-1]+' · '+(reasonLabels[h.reason]||'主动同意并提交')));details.append(ol);article.append(details);
   if(role!=='viewer'&&(role==='owner'||c.step<29)){
    const form=el('form'),grid=el('div',undefined,'biz-grid');
    const step=field('本次实际进度','select');session.milestones.forEach((name,i)=>{if(i>=1&&(role==='owner'||i<28))step.input.append(option(String(i+1),'第'+(i+1)+'步 · '+name));});step.input.value=String(Math.max(2,c.step));
    const reason=field('回报原因','select');Object.entries(reasonLabels).forEach(([v,l])=>reason.input.append(option(v,l)));
    const state=field('业务状态','select');Object.entries(statuses).filter(([v])=>role==='owner'||v!=='completed').forEach(([v,l])=>state.input.append(option(v,l)));state.input.value=c.status;
    const due=field('下次更新期限','select');for(const n of [1,3,7])due.input.append(option(String(n),n+'天内'));due.input.value='7';
    grid.append(step.wrap,reason.wrap,state.wrap,due.wrap);const submit=el('button',c.step===1&&role==='provider'?'确认接收并记录进度':'保存本次回报','primary');submit.type='submit';form.append(grid,submit);
    form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;try{await post('progress',{id:c.id,expectedUpdatedAt:c.updated_at,step:Number(step.input.value),reason:reason.input.value,status:state.input.value,dueDays:Number(due.input.value)});status('进度与下次更新日期已保存，平台会收到记录。');await sync(true);}catch(err){status(err.message,true);}finally{submit.disabled=false;}});article.append(form);
   }target.append(article);
  }
 }
 const noticeName=kind=>kind.startsWith('review:')?'申请审核有结果':({application:'有新申请待审',contact_click:'有人查看业务联系方式（点击信号）',new_case:'有新示例咨询',progress:'跟进已回报',overdue:'咨询已逾期未回报'}[kind]||'业务有更新');
 async function sync(manual=false){
  if(syncing||!session)return;syncing=true;
  try{
   // Do not replace focused forms during background polling.
   if(!manual&&root.querySelector('form')&&document.activeElement?.closest('form'))return;
   const [directory,records,notices]=await Promise.all([post('directory'),post('cases'),post('notices')]);profiles=directory.providers;cases=records.cases;events=records.history;
   if(role!=='viewer')applications=(await post('applications')).applications;
   renderProfiles();renderApplications();renderCases();
   const inbox=$('#biz-notices');inbox.replaceChildren();if(!notices.notices.length)inbox.append(el('p','暂无业务消息。'));
   for(const n of notices.notices){const item=el('article',undefined,'biz-notice');item.append(el('strong',noticeName(n.kind)),el('p',stamp(n.created_at),'biz-meta'));if(n.kind==='application'&&role==='owner')item.append(button('查看待审申请',()=>pickPanel('owner')));else if(['new_case','progress','overdue'].includes(n.kind))item.append(button('查看客户与跟进',()=>pickPanel('funnel')));inbox.append(item);}
   if(role==='owner')await renderInvites();
   if(manual)status('已同步最新记录：'+stamp(Date.now()));
  }catch(e){status(e.message,true);}finally{syncing=false;}
 }
 async function renderInvites(){
  const {invites}=await post('access-list');const target=$('#biz-access-list');target.replaceChildren();
  for(const i of invites){const item=el('div',undefined,'biz-invitation');item.append(el('p',i.label+' · '+(i.role==='provider'?'专业人士':'内部体验者')+' · '+(i.revoked?'已撤销':'有效至 '+stamp(i.expires_at))));if(!i.revoked)item.append(button('撤销此邀请',async()=>{if(!confirm('撤销后此入口立即失效；专业人士入口被撤销时介绍页也会下架。是否撤销？'))return;await post('revoke',{id:i.id});status('邀请已撤销。');await sync(true);}));target.append(item);}
 }
 $('#biz-application-form').addEventListener('submit',async e=>{
  e.preventDefault();if(!$('#biz-apply-consent').checked)return;const form=e.currentTarget,submit=form.querySelector('button[type=submit]');submit.disabled=true;
  try{const data=Object.fromEntries(new FormData(form).entries());data.consent='application-v1';await post('application-save',{application:data});$('#biz-apply-consent').checked=false;status('申请已提交，Justin审核通过后才展示。');await sync(true);}catch(err){status(err.message,true);}finally{submit.disabled=false;}
 });
 $('#biz-invite-form').addEventListener('submit',async e=>{
  e.preventDefault();const submit=e.currentTarget.querySelector('button');submit.disabled=true;
  try{const result=await post('invite',{role:$('#biz-invite-role').value,label:$('#biz-invite-label').value});const u=new URL('business.html',location.href);u.searchParams.set('r',result.role);u.hash=new URLSearchParams({access:result.access,key:result.key}).toString();$('#biz-invite-url').value=u.href;$('#biz-invite-result').hidden=false;status('邀请已生成，仅此处显示一次完整链接。请复制给受邀者，不要分享管理入口。');await renderInvites();}catch(err){status(err.message,true);}finally{submit.disabled=false;}
 });
 $('#biz-copy-invite').addEventListener('click',async()=>{const i=$('#biz-invite-url');try{await navigator.clipboard.writeText(i.value);status('专属邀请已复制。');}catch{i.focus();i.select();status('请手动复制已选中的邀请链接。');}});
 $('#biz-refresh').addEventListener('click',()=>sync(true));$('#biz-case-filter').addEventListener('change',renderCases);
 $('#biz-exit').addEventListener('click',()=>{try{localStorage.removeItem('dingge-business-'+role);}catch{}location.reload();});
 async function pushAction(kind){
  const b=$('#biz-push-'+kind);b.disabled=true;
  try{
   if(!('Notification'in window)||!('PushManager'in window)||!('serviceWorker'in navigator))throw Error('当前浏览器不支持网页提醒；请用系统浏览器打开，或在工作台查看消息。');
   if(kind==='on'){const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('未获得通知权限。iPhone需先加到主屏幕，仍可在工作台查看消息。');}
   await navigator.serviceWorker.register('sw.js');const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('提醒尚未就绪，请刷新')),12000))]);let sub=await reg.pushManager.getSubscription();
   if(kind==='on'){
    const k=session.publicKey;if(!k)throw Error('提醒配置未接通');const decoded=atob(k.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-k.length%4)%4));const created=!sub;sub=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(decoded,c=>c.charCodeAt(0))});
    try{await post('push',{subscription:sub.toJSON()});}catch(e){if(created)await sub.unsubscribe();throw e;}$('#biz-push-note').textContent='本机已登记提醒，请发送测试并在手机桌面核对。';
   }else if(kind==='test'){if(!sub)throw Error('请先开启本机提醒');await post('test-push',{subscription:sub.toJSON()});$('#biz-push-note').textContent='推送服务已接受测试；请检查手机是否真的收到。';}
   else{if(sub)await post('unpush',{subscription:sub.toJSON()});$('#biz-push-note').textContent='本机此业务入口的提醒已关闭，其他活动提醒保留。';}
  }catch(e){status(e.message,true);}finally{b.disabled=false;}
 }
 for(const kind of ['on','test','off'])$('#biz-push-'+kind).addEventListener('click',()=>pushAction(kind));
 if(!auth)return;
 try{session=await post('session');role=session.role;save('dingge-business-last-role',role);save('dingge-business-'+role,auth);$('#biz-locked').hidden=true;$('#biz-private').hidden=false;$('#biz-identity').textContent=session.label+' · '+({owner:'管理入口',provider:'专业人士入口',viewer:'内部体验入口'}[role])+' · 仅内部可见';setupTabs();await sync(true);setInterval(()=>{if(!document.hidden)sync();},30000);}catch(e){$('#biz-private').hidden=true;status(e.message,true);}
})();
