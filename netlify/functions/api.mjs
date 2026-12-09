import {neon} from '@neondatabase/serverless';
const sql=neon(process.env.DATABASE_URL),J=(o,s=200)=>Response.json(o,{status:s}),
ACTS=['BANNED','LIMITED','SEMI-LIMITED','UNLIMITED','ADD1','ADD2','ADD3'],
monday=()=>{const d=new Date();d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10)};
export const config={path:'/api'};
export default async req=>{
 const w=monday();
 await sql`insert into meta values('wk',${w}) on conflict do nothing`;
 // first request of a new week (Monday UTC): the 5 most voted go into the format, then the voting list is cleared
 await sql`with g as (update meta set v=${w} where k='wk' and v<>${w} returning 1),
  t as (select id,card,act,n from sug where exists(select 1 from g) order by n desc,id limit 5),
  i as (insert into fmt(card,act) select card,act from t order by n,id desc)
  delete from sug where exists(select 1 from g)`;
 if(req.method==='POST'){
  const b=await req.json().catch(()=>({}));
  if(b.t==='vote'&&Number.isInteger(b.id))await sql`update sug set n=n+1 where id=${b.id}::int`;
  else if(b.t==='sug'&&Number.isInteger(b.card)&&b.card>0&&b.card<1e9&&ACTS.includes(b.act))
   await sql`insert into sug(card,act) select ${b.card}::int,${b.act} where (select count(*) from sug)<200 on conflict(card,act) do update set n=sug.n+1`;
  else return J({e:'bad request'},400);
 }
 const [list,fmt]=await Promise.all([sql`select id,card,act,n from sug order by n desc,id limit 40`,sql`select card,act from fmt order by id`]);
 return J({list,fmt});
};
