// No network, inference engine or third-party runtime required.
function infer(model, input) {
  const a = Array.from(String(input).normalize('NFKC').toLowerCase().replace(/\s/gu,'')).slice(0,512);
  const counts = new Map();
  for (let n=1;n<=3;n++) for(let i=0;i+n<=a.length;i++) {
    const k=a.slice(i,i+n).join('');
    if(Object.hasOwn(model.weights,k)) counts.set(k,(counts.get(k)||0)+1);
  }
  const norm=Math.sqrt([...counts.values()].reduce((a,b)=>a+b*b,0))||1;
  const logits=model.bias.slice();
  for(const [k,v] of counts) model.weights[k].forEach((w,i)=>logits[i]+=w*v/norm);
  const max=Math.max(...logits), es=logits.map(x=>Math.exp(x-max)), sum=es.reduce((a,b)=>a+b,0);
  const probabilities=es.map(e=>e/sum);
  const ranked=model.classes.map((k,i)=>({goal:k,score:probabilities[i]})).sort((a,b)=>b.score-a.score);
  const caution=/不想|不打算|不考虑|不准备|不考|不去|放弃|还是|或者|同时|一边|既.*又|两条|两手|都想|都要/u.test(input);
  const top=ranked[0], uncertain=!a.length||!counts.size||caution||['mixed','unknown'].includes(top.goal)||top.score<model.threshold||top.score-ranked[1].score<model.margin;
  return {probabilities,ranked,decision:uncertain?'clarify':top.goal,requiresConfirmation:true};
}
// Extract only explicit quantities. Ambiguous or out-of-range values stay unset.
function profileHints(model,input){
 const text=Array.from(String(input).normalize('NFKC')).slice(0,512).join('');
 const result=infer(model,text), fields={}, issues=[];
 const number=s=>Number.isFinite(Number(s))?Number(s):({'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10,'两':2}[s]);
 const collect=(key,values,lo,hi)=>{const distinct=[...new Set(values)];if(!distinct.length)return;if(distinct.length!==1||!Number.isInteger(distinct[0])||distinct[0]<lo||distinct[0]>hi){issues.push(({term:'学期',week:'周次',hours:'每周时间'})[key]+'需确认');return;}fields[key]=distinct[0];};
 const terms=[...text.matchAll(/第\s*([1-8一二三四五六七八])\s*学期/g)].map(m=>number(m[1]));
 // Year without semester cannot uniquely identify a term.
 for(const m of text.matchAll(/大([一二三四1-4])\s*(?:的)?([上下])(?:半学期|学期|半)/g))terms.push((number(m[1])-1)*2+(m[2]==='上'?1:2));
 collect('term',terms,1,8);
 if(/(?:不是|并非|还没到|计划到|将到|明年|下学期|以后)[^。；，,]{0,16}第?\s*[1-8一二三四五六七八]\s*学期/.test(text)){delete fields.term;issues.push('学期描述可能不是当前学期');}
 const years=[...new Set([...text.matchAll(/大([一二三四1-4])/g)].map(m=>number(m[1])))];
 if(years.length===1&&!fields.term)issues.push('年级已识别，具体学期需确认');
 if(years.length>1||(fields.term&&years.length===1&&Math.ceil(fields.term/2)!==years[0])){delete fields.term;issues.push('年级与学期冲突');}
 collect('week',[...text.matchAll(/第\s*(\d{1,2})\s*周/g)].map(m=>Number(m[1])),1,16);
 if(/(?:不是|并非|还没到|下|以后)[^。；，,]{0,12}第\s*\d{1,2}\s*周/.test(text)){delete fields.week;issues.push('周次描述可能不是当前周');}
 const hours=[...text.matchAll(/(?:每周|一周)\s*(?:大约|约|有|能用|能抽出|可用|能学习|学习|可投入|能投入|投入|安排|拿出|只有|最多|至少|大概|可以|能|抽出|\s)*\s*(\d+(?:\.\d+)?|[一二三四五六七八九十两])\s*(?:个)?小时/g)].map(m=>number(m[1]));
 if(/(?:每周|一周)[^。；，,]{0,30}(?:\d+\s*[-~至到–]\s*\d+|不超过|以上|以下|至少|最多)/.test(text)){if(hours.length||/小时/.test(text))issues.push('每周时间为范围或上限，需确认');}else collect('hours',hours,0,60);
 // A negation/contrast must not be presented as an affirmative model decision.
 const cautious=/不(?:想|打算|考虑|准备|考|去|再|会|愿|能)|放弃|别|从.+转|改成|转向|但是|不过|还是|或者|同时|既.*又|两手/.test(text);
 return {fields,issues,ranked:result.ranked,decision:cautious?'clarify':result.decision,requiresConfirmation:true};
}
if(typeof module!=='undefined') module.exports={infer,profileHints};
// Independent semantic heads. Only explicit confirmation may change the profile.
const semanticLabels={domain:{materials:'材料工程',computing:'计算机与人工智能',electronics:'电子与自动化',business:'经管',language:'语言',math:'数学与建模',unknown:'待探索'},need:{practice:'项目实践',research:'科研',competition:'竞赛',job:'就业实习',further:'继续深造',unknown:'待探索'},document:{curriculum:'培养方案',event:'赛事通知',employment:'就业信息',learning:'学习资源',experience:'个人经验',unknown:'其他'}};
function inferSemantic(model,head,text){
 const m=model.heads[head];if(!m)throw Error('未知模型任务');const a=Array.from(String(text).normalize('NFKC').toLowerCase().replace(/\s/gu,'')).slice(0,512),counts=new Map();for(let n=1;n<=3;n++)for(let i=0;i+n<=a.length;i++){const k=a.slice(i,i+n).join('');if(Object.hasOwn(m.weights,k))counts.set(k,(counts.get(k)||0)+1);}const norm=Math.sqrt([...counts.values()].reduce((s,v)=>s+v*v,0))||1,logits=m.bias.slice();for(const [k,v] of counts)m.weights[k].forEach((w,i)=>logits[i]+=w*v/norm);const z=logits.map(x=>Math.exp(x-Math.max(...logits))),total=z.reduce((s,v)=>s+v,0);const ranked=m.classes.map((label,i)=>({label,score:z[i]/total})).sort((a,b)=>b.score-a.score),top=ranked[0];return {ranked,decision:!counts.size||top.label==='unknown'||top.score<m.threshold||top.score-ranked[1].score<m.margin?'clarify':top.label};
}
function semanticHints(model,text){const domain=inferSemantic(model,'domain',text),need=inferSemantic(model,'need',text);const ambiguous=/不想|不准备|不打算|不考虑|不学|不要|放弃|转向|转行|或者|同时|既.*又|但是|不过|一边/.test(text);return {domain:ambiguous?'clarify':domain.decision,need:ambiguous?'clarify':need.decision,domainCandidates:domain.ranked.slice(0,2),needCandidates:need.ranked.slice(0,2),requiresConfirmation:true};}
if(typeof module!=='undefined')Object.assign(module.exports,{inferSemantic,semanticHints,semanticLabels});
