// Frozen generated stress matrix. Distinct from 30 authored base briefs.
// All data and expected states generated before evaluating the new matrix.
// R=required, O=not confirmed/unresolved, X=excluded. Blocks denote required
// explicit blockers; extra reported blocker labels are retained separately.
const contexts=[
 ['Freelancing','Build a portfolio website for an independent illustrator.','Website'],
 ['Web development','Build a web app for our municipal community team.','App'],
 ['E-commerce','Build an online store for artisan furniture.','Store'],
 ['SaaS','Build an admin dashboard for our subscription business.','Dashboard'],
 ['Mobile applications','Build a mobile app for bicycle maintenance.','App'],
 ['Design agencies','Build a website for our branding studio.','Website'],
 ['Education','Build a training platform for vocational students.','App'],
 ['Healthcare administration','Build an appointment booking system for our clinic.','App'],
 ['Logistics','Build an inventory tracking platform for cold-chain couriers.','App'],
 ['Data analytics','Build a dashboard for regional sales analysts.','Dashboard']
 ];
const features=[['Search','search'],['Export','CSV export'],['Notifications','notifications'],['Login','login'],['File upload','file uploads']];
const owners=['marketing lead','IT director','operations manager','compliance officer','client'];
const cases=[];
function add(family,d,serial,tail,expect,blocked=[]){const [domain,base,label]=contexts[d];cases.push([family+'-'+d+'-'+serial,domain,base+' '+tail,label+':R'+(expect?','+expect:''),blocked,[]]);}
for(let d=0;d<contexts.length;d++)for(let j=0;j<features.length;j++)for(let k=0;k<4;k++){
 const [label,f]=features[j],id=j+'-'+k;
 // The differing linguistic shapes also change scope meaning and state.
 const clauses=[['Include '+f+'.','R'],['Do not include '+f+'.','X'],['The client has not decided about '+f+'.','O'],['Add '+f+' if the budget allows.','O']];
 let [phrase,state]=clauses[k];add('scope',d,id,phrase,label+':'+state);
 const conflicts=[
 ['Include '+f+'. Exclude '+f+'.','O',[label]],
 ['Exclude '+f+'. Include '+f+'.','O',[label]],
 ['Include '+f+'. Include '+f+'.','R',[]],
 ['Exclude '+f+'. Exclude '+f+'.','X',[]]
 ];
 [phrase,state]=conflicts[k];add('conflict',d,id,phrase,label+':'+state,conflicts[k][2]);
 const owner=owners[(d+j)%owners.length];
 const conditional=[
 ['Include '+f+'. The '+owner+' must approve '+f+' before work begins.','O',[label]],
 ['Do not include '+f+' unless the '+owner+' approves it.','O',[]],
 ['If the '+owner+' requests '+f+', please let us know.','O',[]],
 ['Include '+f+'. The '+owner+' will review '+f+' after implementation.','R',[]]
 ];
 [phrase,state]=conditional[k];add('approval',d,id,phrase,label+':'+state,conditional[k][2]);
 const unit=['₹','USD ','GBP ','EUR ','INR '][j],low=(d+1)*1000,high=low+250;
 const budget=[
 ['Budget must be at least '+unit+high+'. Budget cannot exceed '+unit+low+'.',['Budget']],
 ['Budget must be at least '+unit+low+'. Budget cannot exceed '+unit+high+'.',[]],
 ['Budget is exactly '+unit+low+'. Budget must be at least '+unit+high+'.',['Budget']],
 ['Budget is exactly '+unit+high+'. Budget must be at most '+unit+high+'.',[]]
 ];
 add('budget',d,id,budget[k][0],'',budget[k][1]);
 const [req,r]=features[(j+1)%features.length];
 const deps=[
 ['Include '+f+'. '+f+' requires '+r+'. Exclude '+r+'.',label+':O,'+req+':X',[label]],
 ['Include '+f+'. Include '+r+'. '+f+' requires '+r+'. '+r+' requires '+f+'.',label+':O,'+req+':O',[label,req]],
 ['Include '+f+'. Include '+r+'. '+f+' requires '+r+'.',label+':R,'+req+':R',[]],
 ['Include '+f+'. Include '+r+'. '+r+' requires '+f+'.',label+':R,'+req+':R',[]]
 ];
 add('dependency',d,id,deps[k][0],deps[k][1],deps[k][2]);
}
if(new Set(cases.map(c=>c[2])).size!==1000)throw Error('Duplicate or missing source');
process.stdout.write(JSON.stringify(cases,null,2)+'\n');
