const isoDay=ms=>new Date(ms).toISOString().slice(0,10);
const idPattern=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export function dueIndexKey(id,publishAt){
  const time=Date.parse(publishAt);
  if(!idPattern.test(id)||!Number.isFinite(time)||time%60000!==0)throw Error("Invalid due index entry");
  return 'due/'+isoDay(time)+'/'+time+'/'+id;
}
export async function indexSchedule(index,id,publishAt){
  const key=dueIndexKey(id,publishAt);
  const hint={id,publishAt};
  await index.setJSON(key,hint);
  const read=await index.get(key,{type:"json",consistency:"strong"});
  if(read?.id!==id||read?.publishAt!==publishAt)throw Error("Schedule index was not confirmed");
}
// Read from a low-cost date index, never waking Postgres when nothing is due.
export async function dueIndexEntries(index, now, maxLateMs){
  const start=now-maxLateMs;
  const days=[...new Set([isoDay(start),isoDay(now)])];
  const found=[];
  for(const day of days){
    let cursor;
    do {
      const page=await index.list({prefix:'due/'+day+'/',...(cursor?{cursor}:{})});
      for(const {key} of page.blobs){
        const [prefix,date,epoch,id,rest]=key.split('/');
        const at=Number(epoch);
        if(prefix==='due'&&date===day&&!rest&&/^\d{13}$/.test(epoch)&&idPattern.test(id)&&at>=start&&at<=now&&at%60000===0){
          const publishAt=new Date(at).toISOString();
          if(dueIndexKey(id,publishAt)===key)found.push({id,publishAt});
        }
      }
      cursor=page.cursor;
    }while(cursor);
  }
  return found;
}
