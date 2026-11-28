
const disciplines=[
{id:"60",name:"Běh na 60 m",color:"green",cats:["Přípravka","Modrá přípravka","Mladší mladší dívky","Mladší starší dívky","Mladší mladší chlapci","Mladší starší chlapci","Starší mladší dívky","Starší starší dívky","Starší mladší chlapci","Starší starší chlapci"]},
{id:"100",name:"Běh na 100 m",color:"green",cats:["Mladší dorostenky","Mladší dorostenci","Střední dorostenky","Střední dorostenci","Starší dorostenky","Starší dorostenci","Ženy","Muži"]},
{id:"4x60",name:"Štafeta 4×60 m",color:"blue",cats:["Mladší","Starší"]},
{id:"4x100",name:"Štafeta 4×100 m",color:"blue",cats:["Dorostenky","Dorostenci","Ženy","Muži"]},
{id:"utok",name:"Požární útok",color:"purple",cats:["Mladší","Starší","Dorostenky","Dorostenci","Ženy","Muži"]}
];

const app=document.getElementById("app");

const sample=[
{team:"SDH Javor",time:"12,48"},
{team:"SDH Lhota",time:"13,02"},
{team:"SDH Bor",time:"12,76"},
{team:"SDH Hradec",time:"—"},
{team:"SDH Dolní Ves",time:"13,02"}
];

function makeButton(label,cls,fn){
const b=document.createElement("button");
b.textContent=label;
b.className=cls;
b.onclick=fn;
return b;
}

function categoryColor(d,c){
if(d.id==="60"){
if(c.includes("dívky"))return "orange";
if(c.includes("chlapci"))return "lightblue";
return "prep-green";
}

if(d.id==="100"||d.id==="4x100"){
if(c==="Dorostenky"||c==="Ženy"||c.endsWith("dorostenky"))return "orange";
return "lightblue";
}

if(d.id==="4x60"){
return c==="Mladší"?"orange":"lightblue";
}

if(d.id==="utok"){
if(c==="Mladší"||c==="Dorostenky"||c==="Ženy")return "orange";
return "lightblue";
}

return d.color;
}

function showHome(){
app.replaceChildren();
const h=document.createElement("h2");
h.textContent="Vyberte disciplínu";
app.append(h);
const g=document.createElement("div");
g.className="grid";
disciplines.forEach((d,i)=>
g.append(makeButton(d.name,d.color+(i===4?" full":""),()=>showCategories(d)))
);
app.append(g);
}

function showCategories(d){
app.replaceChildren(makeButton("← Zpět na disciplíny","back",showHome));
const h=document.createElement("h2");
h.textContent=d.name;
app.append(h);
const g=document.createElement("div");
g.className="grid";
d.cats.forEach(c=>
g.append(makeButton(c,categoryColor(d,c),()=>showResults(d,c)))
);
app.append(g);
}

function numeric(t){
if(!t||t==="—"||t==="-")return Infinity;
const n=Number(String(t).replace(",","."));
return Number.isFinite(n)?n:Infinity;
}

function showResults(d,cat){
app.replaceChildren(makeButton("← Kategorie","back",()=>showCategories(d)));
const h=document.createElement("h2");
h.textContent=d.name;
const sub=document.createElement("h3");
sub.textContent=cat;
app.append(h,sub);

const rows=sample.slice().sort((a,b)=>numeric(a.time)-numeric(b.time));
const table=document.createElement("table");
const head=document.createElement("tr");

["Pořadí","SDH / závodník","Čas"].forEach(x=>{
const th=document.createElement("th");
th.textContent=x;
head.append(th);
});

table.append(head);
let rank=0,last=null;

rows.forEach((r,i)=>{
const t=numeric(r.time);
if(Number.isFinite(t)){
if(last===null||t!==last)rank=i+1;
last=t;
}
const tr=document.createElement("tr");
[Number.isFinite(t)?rank:"—",r.team,r.time].forEach(v=>{
const td=document.createElement("td");
td.textContent=v;
tr.append(td);
});
table.append(tr);
});

const note=document.createElement("p");
note.className="note";
note.textContent="Ukázková tabulka s fiktivními údaji.\nGoogle tabulky zatím nejsou připojené.";
app.append(table,note);
}

showHome();
