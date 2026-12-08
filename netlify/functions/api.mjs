import { getStore } from '@netlify/blobs';
const store = getStore('terrace-demo', { consistency: 'strong' });
const properties = [
  { id: 1, name: 'Cedar Court', area: 'Lekki Phase 1', type: 'Apartment', price: 185000000, beds: 3, summary: 'A bright, practical home with generous living space.', color: 'sage' },
  { id: 2, name: 'The Palm House', area: 'Ikeja GRA', type: 'Detached home', price: 245000000, beds: 4, summary: 'Quiet street, shaded garden, and room to grow.', color: 'sand' },
  { id: 3, name: 'Harbour View', area: 'Victoria Island', type: 'Apartment', price: 315000000, beds: 2, summary: 'A considered city home close to work and the water.', color: 'blue' },
  { id: 4, name: 'Maple Terraces', area: 'Yaba', type: 'Townhome', price: 128000000, beds: 3, summary: 'Connected living with a calm, residential feel.', color: 'plum' }
];
const seed = () => ({ leads: [], events: [], nextLeadId: 1, nextEventId: 1 });
async function load() { return await store.get('state', { type: 'json' }) || seed(); }
async function save(s) { await store.setJSON('state', s); }
const json = (body, status=200) => Response.json(body, { status, headers: { 'Cache-Control':'no-store' } });
const clean = x => String(x ?? '').trim();
const addEvent = (s,id,kind,message) => s.events.unshift({ id:s.nextEventId++, lead_id:id, kind, message, created_at:new Date().toISOString() });
function scoreLead(l) { let s=25; if(l.timeline==='0-30 days')s+=30; else if(l.timeline==='1-3 months')s+=20; else if(l.timeline==='3-6 months')s+=10; if(l.budget>0)s+=20; if(l.intent==='buy')s+=10; if(l.area.toLowerCase()!=='flexible')s+=10; return Math.min(s,95); }
function matchProperty(l) { return properties.find(p=>p.area.toLowerCase()===l.area.toLowerCase()&&p.price<=l.budget&&p.type.toLowerCase().includes(l.property_type.toLowerCase())) || properties.filter(p=>p.price<=l.budget).sort((a,b)=>Math.abs(a.price-l.budget)-Math.abs(b.price-l.budget))[0] || null; }
function localInsight(l,p) { const when=l.timeline==='0-30 days'?'soon':l.timeline==='1-3 months'?'in the next quarter':'over a longer horizon'; return `${l.intent==='rent'?'Rental':'Purchase'} enquiry for a ${l.beds||'flexible'}-bed ${l.property_type.toLowerCase()} in ${l.area}, with a ₦${l.budget.toLocaleString('en-NG')} budget. Timeline: ${when}. ${p?`First listing to review: ${p.name} in ${p.area}.`:'No listing fits all stated preferences yet; confirm flexibility before recommending a property.'} Suggested next step: an agent should verify availability before replying.`; }
export default async request => {
  try {
    const url=new URL(request.url), path=url.pathname, method=request.method;
    if(path==='/api/health')return json({status:'ok'});
    const s=await load();
    if(path==='/api/overview'&&method==='GET') {
      const leads=s.leads.slice(0,15).map(l=>({...l,property_name:properties.find(p=>p.id===l.matched_property)?.name||null}));
      return json({properties,leads,events:s.events.slice(0,15),metrics:{leads:s.leads.length,hot:s.leads.filter(l=>l.tier==='Priority').length,awaiting:s.leads.filter(l=>l.status==='new').length,approved:s.leads.filter(l=>l.status==='contact approved').length}});
    }
    if(path==='/api/leads'&&method==='POST') {
      const b=await request.json(), l={name:clean(b.name),email:clean(b.email).toLowerCase(),phone:clean(b.phone),intent:clean(b.intent),area:clean(b.area),budget:Number(b.budget),timeline:clean(b.timeline),property_type:clean(b.propertyType),beds:Number(b.beds)||0};
      if(l.name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l.email)||l.phone.length<6||!['buy','rent'].includes(l.intent)||l.area.length<2||!Number.isFinite(l.budget)||l.budget<1||l.property_type.length<2)return json({error:'Check your contact details and property preferences.'},400);
      const score=scoreLead(l), tier=score>=70?'Priority':score>=50?'Active':'Nurture', match=matchProperty(l);
      const agent=l.area.toLowerCase().includes('lekki')||l.area.toLowerCase().includes('island')?'Tomi · Island desk':l.area.toLowerCase().includes('ikeja')?'Kemi · Mainland desk':'Ayo · New enquiries';
      const insight=localInsight(l,match), id=s.nextLeadId++;
      const lead={id,name:'Demo enquiry',email:'',phone:'',intent:l.intent,area:l.area,budget:l.budget,timeline:l.timeline,property_type:l.property_type,beds:l.beds,score,tier,matched_property:match?.id||null,agent,status:'new',insight,ai_mode:'rules demo',created_at:new Date().toISOString()};
      s.leads.unshift(lead); addEvent(s,id,'lead captured','A demo enquiry was submitted. Contact details were not saved.'); addEvent(s,id,'lead routed',`${tier} enquiry routed to ${agent}; score ${score}/100.`); addEvent(s,id,'agent follow-up queued','A draft insight is ready for human review. No contact message was sent.'); if(tier==='Priority')addEvent(s,id,'priority alert',`Priority lead #${id} needs a timely agent response.`);
      await save(s); return json({ok:true,id,tier,score,property:match?.name||null,agent,insight,aiMode:'rules demo'},201);
    }
    const approve=path.match(/^\/api\/leads\/(\d+)\/approve$/);
    if(approve&&method==='POST') { const l=s.leads.find(x=>x.id===Number(approve[1])); if(!l)return json({error:'Lead not found.'},404); if(l.status!=='contact approved'){l.status='contact approved';addEvent(s,l.id,'human approval',`Agent approved the next step for demo enquiry #${l.id}. No message was sent.`);await save(s);} return json({ok:true}); }
    return json({error:'Not found.'},404);
  } catch(error) { console.error(error); return json({error:'Something went wrong. Please try again.'},500); }
};
export const config={path:['/api/health','/api/overview','/api/leads','/api/leads/:id/approve']};
