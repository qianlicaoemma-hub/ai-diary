import {emptyContent,localDate,type Entry,type Task} from '../shared/diary';

// Entirely fictional: a product manager improving search in a large company's knowledge tool.
// No real employer, colleague, user, metric, or diary is represented here.
type SampleDay = {
 mainEvent:string; events:string[]; gains:string; mood:string; moodScore:number;
 notes:string[]; tasks?:{text:string;done:boolean;due:'same'|'next'|null;time?:string}[];
};
const days:SampleDay[]=[
 {
  mainEvent:'翻了一下午搜索反馈',
  events:['接了知识库搜索改版，下午在翻反馈、听客服录音','有人搜不到资料，有人打开了旧版，还有人卡在权限申请，先分别记下了'],
  gains:'反馈里大多只有一句“搜不到”。下次得让对方顺手发一下搜的词和想找的文档，不然还得挨个追问。',
  mood:'脑子有点乱，至少知道先找谁聊了',moodScore:7,
  notes:['下午一直在翻搜索的反馈，听完录音耳朵都有点累。大家都说不好用，细看又各有各的问题。有个同事其实已经搜到了，只是没权限打开。','先把这些分开记了，原型还没动。明天下午两点约了两个一线同事，看看他们平时怎么找资料。今天算 7 分吧。'],
  tasks:[{text:'下午两点和两位一线同事聊搜索',done:true,due:'next',time:'14:00'}]
 },
 {
  mainEvent:'看同事找了半天报销说明',
  events:['下午聊了两位同事，请他们现场找报销说明','一个人换了四种搜法，最后还是去群里问了','和设计师记下了他们用过的六个搜索词，午饭拖到快两点才吃'],
  gains:'文档叫“费用报销管理办法”，同事搜的是“出差怎么报”。之前看原型的时候，我没想到过这个。',
  mood:'聊完有精神了，就是有点饿',moodScore:8,
  notes:['今天访谈有个场面很好笑，也挺尴尬：同事在我们面前换了四种搜法，没找到，转头打开群聊问人。我和设计师在旁边都没说话。','他根本不记得文档名，只记得是“去年那个流程”。把他们搜过的六个词都记下来了，明天评审拿出来看。虽然饭都凉了，今天还是有 8 分。'],
  tasks:[{text:'把访谈笔记和那六个搜索词整理好',done:true,due:'same'}]
 },
 {
  mainEvent:'自动回答这版先不做了',
  events:['评审多开了一个小时，卡在自动回答的权限问题上','最后定下来先做搜索建议和版本提示，我回去删了几页原型'],
  gains:'权限这块我在评审前没找研发确认，白画了几页。下次碰到拿不准的地方，先问完再画。',
  mood:'累，删原型的时候还有点不甘心',moodScore:5.5,
  notes:['评审拖了好久。研发问了一句“没权限看的文档，会不会也被拿来生成回答”，我答不上来。这个之前确实没想清楚。','自动回答先拿掉了，留搜索建议和版本提示。回去删原型有点心疼，毕竟画了那么久。5.5 分，晚上走了二十分钟，没再打开电脑。'],
  tasks:[{text:'改一下需求文档，把这版不做的标清楚',done:true,due:'next'}]
 },
 {
  mainEvent:'找了几个同事试新版搜索',
  events:['新版先给几个同事试了，我在旁边看了四次','两处建议词读着别扭，截图发给了研发','看了一下午报表，样本太少，暂时说不出效果怎么样'],
  gains:'有个同事点了建议词又退回来，我才想起去问他到底找到了没有。下次得把最后这一步也记下来。',
  mood:'总想刷新一下，看有没有新反馈',moodScore:7,
  notes:['今天终于给几个人试上了。坐在旁边看他们搜，比我自己点的时候紧张多了。有两个建议词一看就不太对，已经截图发过去。','忍不住看了好几遍报表，其实就那么点数据。明天下午三点再问问之前找报销说明的同事，看看这次找到了没。今天 7 分。'],
  tasks:[{text:'问问试用的同事，这次找到资料了吗',done:true,due:'next',time:'15:00'}]
 },
 {
  mainEvent:'过完试用反馈，准点下班了',
  events:['和研发、设计过了这两天的反馈，补了一批常用叫法','有些问题还没弄清楚，先不往更多团队推','下班绕了点路，买了束花带回家'],
  gains:'下次访谈的问题可以再少一点。今天问到一半才知道，对方只想赶紧找到文件去报销，没空跟我聊那么久。',
  mood:'放松了，周末不想再看文档',moodScore:8,
  notes:['下午把反馈过完了，研发补了一批同义词。还有几条没弄明白，先留着，下周接着看。现在就推给所有团队，我心里没底。','难得准点下班，绕路买了束花。8 分。下个工作日上午十点看一眼试用结果，再找空把访谈提纲删短一点，现在那版问得太多了。'],
  tasks:[{text:'看一下新版搜索的试用结果',done:false,due:'next',time:'10:00'},{text:'把访谈提纲删短一点',done:false,due:null}]
 }
];
function nextWorkday(date:Date){const d=new Date(date);do{d.setDate(d.getDate()+1);}while(d.getDay()===0||d.getDay()===6);return d;}
export function sampleEntries(now=new Date()):Entry[]{
 const dates:Date[]=[];const cursor=new Date(now);cursor.setHours(12,0,0,0);
 while(dates.length<days.length){if(cursor.getDay()!==0&&cursor.getDay()!==6)dates.unshift(new Date(cursor));cursor.setDate(cursor.getDate()-1);}
 return days.map(({notes,tasks=[],...content},i)=>{
  const date=localDate(dates[i]);
  const messages=notes.map((text,n)=>({id:`sample-${i}-note-${n}`,text,at:`${date}T${n===0?'18:20':'21:10'}:00`}));
  const entry={...emptyContent(),...content,date,version:1,moodSource:'self',
   tasks:tasks.map((task,n):Task=>({id:`sample-${i}-task-${n}`,text:task.text,done:task.done,dueDate:task.due==='same'?date:task.due==='next'?localDate(nextWorkday(dates[i])):null,dueTime:task.time||null})),
   messages,processedMessages:messages.length,updatedAt:`${date}T21:10:00`,aiState:'ready',syncState:'synced'
  } as Entry;
  entry.aiSnapshot={mainEvent:entry.mainEvent,events:entry.events,gains:entry.gains,mood:entry.mood,moodScore:entry.moodScore,moodSource:entry.moodSource,tasks:entry.tasks};
  return entry;
 }).reverse();
}
