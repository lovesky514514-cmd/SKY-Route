/* Browser planning engine: bounded search, independent validation and explicit revision. */
(function(root){
'use strict';
const labels={explore:'探索',employment:'就业',graduate:'考研',abroad:'留学'};
const templates={
 explore:[['interest','尝试一个兴趣方向',2,0],['reflect','复盘兴趣与能力',1,1]],
 employment:[['skills','了解目标岗位与技能差距',2,0],['portfolio','整理一份项目作品集',3,1],['interview','准备一次模拟面试',2,2]],
 graduate:[['research','了解研究方向与院校',2,0],['exam','核对目标院校考试科目',2,1],['review','制定个人复习安排',3,2]],
 abroad:[['programs','了解海外院校项目',2,0],['language','核对语言要求与准备方向',2,1],['application','整理申请材料清单',3,2]]
};
const W=16,H=128; // A clearly marked generic calendar, not a school calendar.
const clone=x=>JSON.parse(JSON.stringify(x));
const Research=root.RouteResearch||(typeof module!=='undefined'?require('./route-research.js'):null);
function sourceId(p,kind,topic){return 'source:'+kind+':'+encodeURIComponent(JSON.stringify([p.school,p.major,p.entryYear??null,...(kind==='topic'?[topic]:[])]));}
// An opportunity plan is a proposal for evidence checks and preparation, never registration.
const DOMAIN_LABELS={materials:'材料工程',computing:'计算机与人工智能',electronics:'电子与自动化',business:'经管',language:'语言',math:'数学与建模'};
const NEED_LABELS={practice:'项目实践',research:'科研',competition:'竞赛',job:'就业实习',further:'继续深造'};
const PREFER={employment:['employment','opensource','competition'],graduate:['graduate','research','exam'],abroad:['exam','course'],explore:['course','competition','research']};
const DOMAIN_SKILLS={materials:/材料|陶瓷|玻璃|成分|热工|工艺|表征|动力学|热力学/,computing:/编程|算法|软件|网络|数据|机器学习|模型评估|并发/,electronics:/电路|控制|信号|数字系统|电子|逻辑设计/,business:/财务|会计|市场|经营|营销/,language:/英语|翻译|跨文化|学术阅读|学术写作/,math:/数学|建模|统计|概率|矩阵|图论/};
const NEED_CATEGORY={practice:['opensource','course','competition'],research:['research','graduate','competition'],competition:['competition'],job:['employment','opensource'],further:['graduate','exam','course']};
function isoDay(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;}
function today(){const x=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return [x.year,x.month,x.day].join('-');}
function days(a,b){return (Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000;}
function opportunityCandidates(p,asOf,allowSnapshot=false){
 if(!isoDay(asOf)||!p.research||p.hours<1)return [];
 const cat=Research.catalogClean(p.research.catalog),by=new Map(cat.items.map(x=>[x.id,x])),now=slot(p.term,p.week),out=[];
 for(const g of cat.eventGroups){const item=by.get(g.representativeId);if(!item||item.tier!=='A'||item.mode==='link'||g.status==='conflict'||Research.matchEvent(g,p)==='explicit_condition_mismatch')continue;
 const dates=Object.values(g.deadlines).filter(isoDay).sort(),deadline=dates[0];if(!deadline||days(asOf,deadline)<0)continue;
 const stamp=String(item.checkedAt).slice(0,10),live=item.mode==='live'&&isoDay(stamp)&&days(stamp,asOf)>=0&&days(stamp,asOf)<=7;
 if(!live&&!allowSnapshot)continue;
 const relevant=(p.goals||[]).some(g=>PREFER[g]?.includes(item.category))||NEED_CATEGORY[p.need]?.includes(item.category);if(!relevant)continue;
 // No school calendar is inferred. Schedule relative to the reported current week and leave a full-week margin.
 const remaining=days(asOf,deadline),latest=Math.min(H,now+Math.max(0,Math.floor((remaining-7)/7)));
 const verifyOnly=!live||remaining<21||latest-now<2||p.hours<2;
 const root='opportunity:'+item.id,goal='common';const actions=[{id:root+':verify',title:'核对资格与校内安排：'+item.title.slice(0,62),hours:1,deps:[],preferred:now,latest:now,goal}];
 if(!verifyOnly){actions.push({id:root+':prepare',title:'准备项目或材料：'+item.title.slice(0,62),hours:2,deps:[root+':verify'],preferred:now+1,latest:latest-1,goal},{id:root+':review',title:'复核报名及材料清单：'+item.title.slice(0,62),hours:1,deps:[root+':prepare'],preferred:now+2,latest,goal});}
 const score=(live?30:5)+(Research.matchEvent(g,p)==='known_conditions_match'?10:0)+(NEED_CATEGORY[p.need]?.includes(item.category)?15:0)+Math.max(0,10-Math.floor(remaining/14));out.push({id:item.id,title:item.title,deadline,verifyOnly,score,actions});}
 return out.sort((a,b)=>b.score-a.score||a.deadline.localeCompare(b.deadline)||a.id.localeCompare(b.id)).slice(0,8);
}
// Compare feasible combinations (up to 2 opportunities). No partial insertion on failed solve.
function planOpportunities(p,old=null,{asOf=today(),allowSnapshot=false,evidence={}}={}){
 const base=profile(p);if(!isoDay(asOf))throw Error('日期无效');const candidates=opportunityCandidates(base,asOf,allowSnapshot).filter(c=>!c.actions.every(a=>old?.tasks?.some(t=>t.id===a.id&&t.done)));
 const rank=c=>c.score+Math.min(8,Math.floor((Number(evidence[c.id])||0)/30));const sets=[[]];for(let i=0;i<candidates.length;i++){sets.push([candidates[i]]);for(let j=i+1;j<candidates.length;j++)sets.push([candidates[i],candidates[j]]);}
 let best=null,score=-Infinity,attempted=0,feasible=0;for(const set of sets){const q={...base,opportunityPlan:{asOf,allowSnapshot:!!allowSnapshot,ids:set.map(x=>x.id)}};const proposal=solve(q,old,10000);attempted++;if(proposal.status!=='FEASIBLE')continue;feasible++;const utility=set.reduce((s,c)=>s+rank(c),0)-proposal.diff.filter(d=>d.kind==='moved').length*2;if(utility>score){best=proposal;score=utility;}}
 return {candidate:best,attempted,feasible,considered:candidates.length,selected:best?.profile.opportunityPlan.ids||[],reason:best?'按目标相关性、来源时效、已知条件与计划扰动比较可行组合':'当前约束下没有可行组合'};
}
function profile(p){
 if(!p||p.confirmed!==true||!Number.isInteger(p.term)||p.term<1||p.term>8||!Number.isInteger(p.week)||p.week<1||p.week>W||!Number.isInteger(p.hours)||p.hours<0||p.hours>60||!Array.isArray(p.goals)||!p.goals.length||new Set(p.goals).size!==p.goals.length||p.goals.some(g=>!Object.hasOwn(labels,g)))throw Error('画像未确认或参数不合法');
 if(['school','major'].some(k=>typeof(p[k]??'')!=='string'||(p[k]??'').length>100))throw Error('学校或专业字段不合法');
 const result={confirmed:true,term:p.term,week:p.week,hours:p.hours,goals:[...p.goals],school:p.school??'',major:p.major??''};
 if(p.studentLevel!=null){if(!['本科','专科','研究生'].includes(p.studentLevel))throw Error('学习层次不合法');result.studentLevel=p.studentLevel;}
 if(p.entryYear!=null){if(!Number.isInteger(p.entryYear)||p.entryYear<1990||p.entryYear>2100)throw Error('入学年份不合法');result.entryYear=p.entryYear;}
 if(p.research!=null)result.research=Research.clean(result,p.research);
 if(p.domain!=null){if(!Object.hasOwn(DOMAIN_LABELS,p.domain))throw Error('专业兴趣不合法');result.domain=p.domain;}
 if(p.need!=null){if(!Object.hasOwn(NEED_LABELS,p.need))throw Error('个人需求不合法');result.need=p.need;}
 if(p.opportunityPlan!=null){const x=p.opportunityPlan;if(!isoDay(x.asOf)||typeof x.allowSnapshot!=='boolean'||!Array.isArray(x.ids)||x.ids.length>2||new Set(x.ids).size!==x.ids.length||x.ids.some(id=>typeof id!=='string'||!(/^[a-f0-9]{24}$/.test(id))))throw Error('机会方案不合法');result.opportunityPlan={asOf:x.asOf,allowSnapshot:x.allowSnapshot,ids:[...x.ids]};}
 return result;
}
function slot(term,week){return (term-1)*W+week;}
function dateOf(s){return {term:Math.ceil(s/W),week:(s-1)%W+1};}
function build(p,old=null){
 p=profile(p); const now=slot(p.term,p.week), nodes=new Map();
 function add(id,title,hours,deps,preferred,goal){nodes.set(id,{id,title,hours,deps,preferred,goal});}
 add('foundation','梳理已有课程与经历',1,[],now,'common');
 if(p.research?.sources.length){
  add(sourceId(p,'check'),'核对本专业培养方案与适用年级',1,[],now,'common');
  if(p.research.topics.length&&p.research.sources.some(s=>s.trust==='public')){
   add(sourceId(p,'topics'),'梳理专业核心课程与技能方向',1,[],Math.min(H,now+1),'common');
   // Suggested practice only: no inferred course semester, credit, exam or prerequisite.
   if(p.hours>=2&&H-now>=4){const priority=p.goals.includes('graduate')?['材料科学基础','物理化学','数据结构']:p.goals.includes('employment')?['材料工程基础','热工设备','操作系统']:[];
    const topics=[...new Set(p.research.topics)].sort((a,b)=>Number(priority.includes(b))-Number(priority.includes(a))).slice(0,2);
    topics.forEach((t,i)=>add(sourceId(p,'topic',t),'复盘'+t+'，记录一项技能证据',1,[],Math.min(H,now+2+i),'common'));
   }
  }
 }
 for(const g of p.goals){let prev='foundation';const ts=templates[g];ts.forEach(([id,title,hours,offset],i)=>{const key=g+':'+id; const spread=Math.floor((H-now)* (i+1)/(ts.length+1));add(key,title,hours,[prev],Math.min(H,Math.max(now+offset+1,now+spread)),g);prev=key;});}
 // Course-practice suggestions, not actual course completion or graduation rules.
 if(p.research?.academicGraph?.courses.length&&p.hours>=2&&H-now>=3){const graph=p.research.academicGraph,used=new Set(p.research.topics||[]);const relevance=c=>{const skills=graph.edges.filter(e=>e.type==='skill_suggestion'&&e.from===c.code).map(e=>e.to).join(' ');return Number(!!DOMAIN_SKILLS[p.domain]?.test(skills))*10+Number(p.need==='research'&&/科研|分析|建模|表征|评估/.test(skills))*3-Math.abs((c.term||p.term)-p.term);};const ranked=graph.courses.filter(c=>!used.has(c.name)).sort((a,b)=>relevance(b)-relevance(a)||a.code.localeCompare(b.code));for(const [i,c] of ranked.slice(0,2).entries())add(sourceId(p,'topic',c.name),'复盘'+c.name+'，记录一项技能证据',1,[],Math.min(H,now+2+i),'common');}
 if(p.opportunityPlan){const x=p.opportunityPlan;for(const c of opportunityCandidates(p,x.asOf,x.allowSnapshot))if(x.ids.includes(c.id))for(const a of c.actions)nodes.set(a.id,a);}
 const prior=old?.tasks??[]; const oldMap=new Map(prior.map(t=>[t.id,t]));
 // Keep the full dependency closure of completed/locked tasks, not unrelated retired tasks.
 function retain(id){const t=oldMap.get(id);if(!t)throw Error('历史依赖缺失');if(!nodes.has(id)||id.startsWith('opportunity:')&&(t.done||t.locked))nodes.set(id,{id:t.id,title:t.title,hours:t.hours,deps:[...t.deps],preferred:t.slot,goal:t.goal,...(t.latest!=null?{latest:t.latest}:{})});for(const d of t.deps)if(!nodes.has(d))retain(d);}
 for(const t of prior)if(t.locked||t.done)retain(t.id);
 return {p,now,nodes:[...nodes.values()],previous:prior};
}
function validate(problem,tasks){
 const {p,now,nodes,previous}=problem, errors=[], by=new Map(tasks.map(t=>[t.id,t])), load=new Map(), prev=new Map(previous.map(t=>[t.id,t]));
 if(by.size!==tasks.length||by.size!==nodes.length)errors.push('节点数量或唯一性错误');
 for(const n of nodes){const t=by.get(n.id),old=prev.get(n.id);if(!t){errors.push('缺失 '+n.id);continue;}
  if(t.title!==n.title||t.hours!==n.hours||t.goal!==n.goal||JSON.stringify(t.deps)!==JSON.stringify(n.deps)||typeof t.done!=='boolean'||typeof t.locked!=='boolean')errors.push('节点契约 '+n.id);
  if(!Number.isInteger(t.slot)||t.slot<1||t.slot>H||(n.latest!=null&&t.slot>n.latest)||(!t.done&&t.slot<now))errors.push('时间窗 '+n.id);
  if(old&&(old.locked||old.done)&&(t.slot!==old.slot||t.done!==old.done||t.locked!==old.locked))errors.push('保护节点 '+n.id);
  if((t.done&&!old?.done)||(t.locked&&!old?.locked))errors.push('未授权状态 '+n.id);
  for(const d of n.deps)if(!by.has(d)||by.get(d).slot>=t.slot||(t.done&&!by.get(d).done))errors.push('先修 '+n.id);
  if(t.slot>=now&&!t.done){load.set(t.slot,(load.get(t.slot)||0)+n.hours);if(load.get(t.slot)>p.hours)errors.push('容量 '+t.slot);}
 }
 return errors;
}
function solve(p,old=null,budget=30000){
 const problem=build(p,old), {nodes,now,previous}=problem, prior=new Map(previous.map(t=>[t.id,t])), chosen=new Map(), load=new Map();let steps=0, exhausted=false;
 // Topological order of all required nodes including retained historical dependencies.
 const order=[], pending=new Map(nodes.map(n=>[n.id,n]));while(pending.size){const n=[...pending.values()].find(n=>n.deps.every(d=>order.some(t=>t.id===d)));if(!n)return {status:'INVALID',conflicts:['依赖缺失或循环']};order.push(n);pending.delete(n.id);}
 const fixed=new Map(previous.filter(t=>t.done||t.locked).map(t=>[t.id,t]));
 // Backward propagation of opportunity deadlines through the DAG, then earliest-bound ready-node ordering.
 // Existing unconstrained routes keep their original ordering to preserve stable behavior.
 const bounds=new Map(order.map(n=>[n.id,Math.min(n.latest??H,fixed.get(n.id)?.slot??H)]));
 for(const n of [...order].reverse())for(const d of n.deps)bounds.set(d,Math.min(bounds.get(d),bounds.get(n.id)-1));
 if(order.some(n=>n.latest!=null)){const original=[...order],ready=new Set(),left=[...original];order.length=0;while(left.length){const eligible=left.filter(n=>n.deps.every(d=>ready.has(d))).sort((a,b)=>bounds.get(a.id)-bounds.get(b.id)||original.indexOf(a)-original.indexOf(b));const n=eligible[0];order.push(n);ready.add(n.id);left.splice(left.indexOf(n),1);}}
 function dfs(i){if(++steps>budget){exhausted=true;return false;}if(i===order.length)return true;const n=order[i],prev=prior.get(n.id),f=fixed.get(n.id);let earliest=Math.max(1,...n.deps.map(d=>chosen.get(d).slot+1));if(!f?.done)earliest=Math.max(now,earliest);
  let slots=f?[f.slot]:Array.from({length:Math.max(0,H-earliest+1)},(_,j)=>earliest+j).sort((a,b)=>Number(b===prev?.slot)-Number(a===prev?.slot)||Math.abs(a-n.preferred)-Math.abs(b-n.preferred)||a-b);
  // Propagate fixed descendant bounds at each placement through immediate successors.
  const latest=Math.min(H,bounds.get(n.id),...order.filter(t=>t.deps.includes(n.id)&&fixed.has(t.id)).map(t=>fixed.get(t.id).slot-1));
  for(const s of slots){if(s<earliest||s>latest||s>H||(!f?.done&&(load.get(s)||0)+n.hours>problem.p.hours))continue;const t={...n,slot:s,done:f?.done??false,locked:f?.locked??false};chosen.set(n.id,t);if(!t.done)load.set(s,(load.get(s)||0)+n.hours);if(dfs(i+1))return true;chosen.delete(n.id);if(!t.done)load.set(s,load.get(s)-n.hours);if(exhausted)return false;}
  return false;
 }
 if(!dfs(0))return {status:exhausted?'UNKNOWN':'INFEASIBLE',steps,conflicts:[exhausted?'搜索预算耗尽，无法确认是否可行':'当前时间、容量或锁定条件下无可行安排']};
 const tasks=[...chosen.values()],errors=validate(problem,tasks);if(errors.length)return {status:'INVALID',steps,conflicts:errors};
 const by=new Map(tasks.map(t=>[t.id,t])),diff=[...new Set([...prior.keys(),...by.keys()])].sort().map(id=>{const a=prior.get(id),b=by.get(id);return {id,title:b?.title??a.title,before:a?.slot??null,after:b?.slot??null,kind:!a?'added':!b?'removed':a.slot===b.slot?'retained':'moved'};});
 return {status:'FEASIBLE',steps,baseRevision:old?.revision??0,profile:problem.p,tasks,diff};
}
function commit(state,candidate){const current=state.history.at(-1)??null;if(candidate.status!=='FEASIBLE'||candidate.baseRevision!==(current?.revision??0))throw Error('候选版本已过期或不可行');if(candidate.profile.opportunityPlan?.ids.length&&candidate.profile.opportunityPlan.asOf!==today()&&candidate.tasks.some(t=>t.id.startsWith('opportunity:')&&!current?.tasks.some(x=>x.id===t.id)))throw Error('机会候选日期已变化，请重新生成');const errors=validate(build(candidate.profile,current),candidate.tasks);if(errors.length)throw Error(errors.join('；'));return {history:[...state.history,{revision:(current?.revision??0)+1,profile:clone(candidate.profile),tasks:clone(candidate.tasks),reason:'确认路线'}]};}
function mark(state,id,key){if(!['done','locked'].includes(key))throw Error('非法操作');const current=state.history.at(-1);if(!current)throw Error('无路线');const next=clone(current),t=next.tasks.find(x=>x.id===id);if(!t)throw Error('未知任务');if(key==='done'){if(t.done)throw Error('已完成');if(t.deps.some(d=>!next.tasks.find(x=>x.id===d)?.done))throw Error('请先完成前置任务');if(t.slot>slot(current.profile.term,current.profile.week))throw Error('未来任务尚不可标记完成');t.done=true;}else {if(t.done)throw Error('历史成果不可修改锁定');t.locked=!t.locked;}next.revision++;next.reason=key==='done'?'完成任务':'更新锁定';return {history:[...state.history,next]};}
function restore(state,revision){const old=state.history.find(s=>s.revision===revision),current=state.history.at(-1);if(!old||!current)throw Error('未知版本'); // Restore as a fresh replan, protecting all current evidence.
 const candidate=solve(old.profile,current);if(candidate.status!=='FEASIBLE')throw Error(candidate.conflicts.join('；'));return candidate;
}
// Explicit study-task links; ledger time is evidence, never automatic milestone completion.
function validNodeId(id){if(typeof id!=='string')return false;if(/^opportunity:[a-f0-9]{24}:(verify|prepare|review)$/.test(id))return true;if(id==='foundation'||Object.keys(templates).some(g=>templates[g].some(([k])=>id===g+':'+k)))return true;const m=/^source:(check|topics|topic):(.+)$/.exec(id);if(!m||id.length>3200)return false;try{const a=JSON.parse(decodeURIComponent(m[2]));if(!Array.isArray(a)||a.length!==(m[1]==='topic'?4:3)||m[1]==='topic'&&(typeof a[3]!=='string'||!a[3]||a[3].length>80))return false;const p=Research.requestProfile({school:a[0],major:a[1],entryYear:a[2]});return sourceId(p,m[1],a[3])===id;}catch{return false;}}
function studyEvidence(nodeId,tasks,records){
 if(!validNodeId(nodeId))throw Error('未知路线节点');
 const linked=tasks.filter(t=>t.routeNodeId===nodeId&&typeof t.id==='string');
 const ids=new Set(linked.map(t=>t.id)), byRecord=new Map(), conflicts=new Set(), relevant=new Set();
 for(const r of records){
  if(typeof r.id!=='string'||!r.id||!Number.isInteger(r.minutes)||r.minutes<1||r.minutes>1440||!['timer','manual'].includes(r.source))continue;
  const direct=r.routeNodeId, owner=direct??tasks.find(t=>t.id===r.taskId)?.routeNodeId;
  const belongs=owner===nodeId&&(direct===nodeId||ids.has(r.taskId));
  if(belongs)relevant.add(r.id);
  const signature=JSON.stringify([r.taskId,r.date,r.minutes,r.source,owner??null]);
  if(byRecord.has(r.id)&&byRecord.get(r.id).signature!==signature)conflicts.add(r.id);
  else byRecord.set(r.id,{signature,minutes:r.minutes});
 }
 return {tasks:linked.map(t=>({id:t.id,title:t.title,done:t.status==='done'})),minutes:[...relevant].reduce((n,id)=>n+(conflicts.has(id)?0:byRecord.get(id).minutes),0),conflicts:[...relevant].filter(id=>conflicts.has(id)).length};
}
root.RouteEngine={labels,DOMAIN_LABELS,NEED_LABELS,opportunityCandidates,planOpportunities,today,profile,slot,dateOf,build,validate,solve,commit,mark,restore,validNodeId,studyEvidence};if(typeof module!=='undefined')module.exports=root.RouteEngine;
})(typeof globalThis==='undefined'?window:globalThis);
