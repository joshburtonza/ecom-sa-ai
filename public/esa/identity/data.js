const bank = (key, label, subline, rows) => ({label, subline, tiles: rows.map(([text,bridge],i)=>({id:`${key}-${i+1}`,text,bridge}))});
export const identities = {
 family: bank('family','Family driven','More room for the people who matter.',[
 ["I don't want to miss bedtime.",'Work through a lesson when you have time, then return to where you left off.'],
 ["I don't want to miss family dinners.",'Use the AI workflow to give your store work a clearer structure.'],
 ["I don't want to miss them growing up.",'Build at your pace with lessons you can revisit.'],
 ["I don't want money stress at the table.",'Use the analytics to understand sales and costs before your next decision.'],
 ["I don't want them to see me stuck.",'Bring the part you are stuck on to the community.'],
 ["I want options for their school and life.",'Turn that ambition into practical store-building skills, one lesson at a time.'],
 ["I want a business that fits around them.",'Use stock and fulfilment boards to organise work around existing commitments.'],
 ["I want to provide without burning out.",'Use AI to help with pages and ads; you still make the decisions.'],
 ["I want them proud of what I built.",'Build your own store with lessons, tools and feedback to support the work.']]),
 career: bank('career','Career driven','Build something that is yours, beyond your job.',[
 ["I don't want to be passed over.",'Build practical e-commerce skills you can put to use outside your job.'],
 ["I don't want to watch someone else build it.",'Follow the store-setup workflow and put your own ideas into practice.'],
 ["I don't want to retire with nothing to show.",'Develop a skill you can keep using; this is not a retirement or income guarantee.'],
 ["I don't want my job to be my only story.",'Give your own project a structure with lessons and a place to ask questions.'],
 ["I don't want to wait for a raise that never comes.",'Start learning store setup and ads alongside your existing commitments.'],
 ["I want skills that outlast one employer.",'Learn the reasoning behind product pages, store setup and advertising.'],
 ["I want proof I can build, not just work.",'Build alongside the lessons and use the dashboard to see what is happening.'],
 ["I want income that isn't one boss's decision.",'Explore running your own store, with real work, costs and uncertainty involved.'],
 ["I want to be the one who built something.",'Use the workflow and student reviews to move from an idea to practical action.']]),
 freedom: bank('freedom','Freedom driven','More choice in how you spend your days.',[
 ["I don't want to ask permission to do anything.",'Learn how to run your own store and make informed decisions about it.'],
 ["I want to control my own time.",'Use self-paced lessons and tools to organise the work; a store still needs your time.'],
 ["I want my money to work for me.",'Use the dashboard to understand sales and performance; returns are never assured.'],
 ["I don't want my calendar owned by someone else.",'Work through the lessons at a pace that fits your current life.'],
 ["I don't want to trade every hour for a wage.",'Learn a different business model, with ongoing work and costs to understand.'],
 ["I want to work from where I choose.",'Access the lessons and community online wherever you have a connection.'],
 ["I want sales coming in while I'm offline.",'Learn how an online store works beyond opening hours; sales still depend on demand and execution.'],
 ["I want out of the paycheck-to-paycheck loop.",'Build skills and understand your numbers without assuming the store will cover your bills.'],
 ["I want to say yes to life without asking first.",'Take a practical step with lessons, tools and people to ask.']])
};
export const affirmationLines=['Yes, this matches my ambition.','Yes, this matches my goal.','Yes, this is me.'];
export function validState(raw){
 if(!raw || raw.version!==1 || !identities[raw.identity])return {version:1,identity:null,picks:[],affirmed:[]};
 const allowed=new Set(identities[raw.identity].tiles.map(t=>t.id));
 const picks=[...new Set(Array.isArray(raw.picks)?raw.picks:[])].filter(id=>allowed.has(id)).slice(0,3);
 const affirmed=[...new Set(Array.isArray(raw.affirmed)?raw.affirmed:[])].filter(id=>picks.includes(id));
 return {version:1,identity:raw.identity,picks,affirmed};
}
