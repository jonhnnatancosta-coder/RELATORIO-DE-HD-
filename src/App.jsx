import { useState, useEffect } from "react";

const CHAVE_STORAGE = "hd-pacientes-v1";
const carregarPacientes = () => {
  try {
    const raw = localStorage.getItem(CHAVE_STORAGE);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
};

const DIAS_SEMANA = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
const DIAS_FULL = ["Domingo","Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira","Sábado"];
const STATUS = ["REALIZADA COMPLETA","SUSPENSA PRECOCEMENTE","NÃO REALIZADA","SEM PROGRAMAÇÃO"];
const STATUS_EMOJI = { "REALIZADA COMPLETA":"✅","SUSPENSA PRECOCEMENTE":"⚠️","NÃO REALIZADA":"❌","SEM PROGRAMAÇÃO":"📋" };
const STATUS_COR = { "REALIZADA COMPLETA":"#10b981","SUSPENSA PRECOCEMENTE":"#f59e0b","NÃO REALIZADA":"#ef4444","SEM PROGRAMAÇÃO":"#6b7280" };
const EMPTY_EXAMES = { dataExames:"",hb:"",ht:"",ur:"",cr:"",k:"",na:"" };

const novoPaciente = () => ({
  id: Date.now().toString(36)+Math.random().toString(36).slice(2,5),
  nome:"",idade:"",cidade:"",local:"",leito:"",diagnostico:"",inicioHD:"",acesso:"",
  diasHD:[1,3,5], // Seg, Qua, Sex por padrão
  ultimoExame:{...EMPTY_EXAMES}
});

const novoDiario = (pac) => ({
  diurese:"",
  dataExames: pac?.ultimoExame?.dataExames||"",
  hb:pac?.ultimoExame?.hb||"",ht:pac?.ultimoExame?.ht||"",
  ur:pac?.ultimoExame?.ur||"",cr:pac?.ultimoExame?.cr||"",
  k:pac?.ultimoExame?.k||"",na:pac?.ultimoExame?.na||"",
  status:"REALIZADA COMPLETA",duracao:"3 horas",uf:"",heparina:"5.000 UI",
  tempoRealizado:"",ufRealizada:"",motivoSuspensao:"",motivoNaoRealizada:"",
  evolucao:"",observacoes:""
});

const hoje = () => new Date().toLocaleDateString("pt-BR");
const diaHoje = () => DIAS_FULL[new Date().getDay()];

// Gera datas da semana a partir de hoje
const gerarSemana = () => {
  const semana = [];
  const base = new Date();
  // Encontrar próxima segunda
  const diaSemana = base.getDay();
  const diffSeg = diaSemana === 0 ? 1 : (8 - diaSemana) % 7 || 7;
  const seg = new Date(base);
  seg.setDate(base.getDate() + (diaSemana === 1 ? 0 : diffSeg));
  for (let i = 0; i < 7; i++) {
    const d = new Date(seg);
    d.setDate(seg.getDate() + i);
    semana.push({
      idx: (d.getDay()),
      label: DIAS_SEMANA[d.getDay()],
      data: d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})
    });
  }
  return semana;
};

const S = {
  input:{width:"100%",padding:"8px 10px",background:"#111827",border:"1px solid #374151",borderRadius:7,color:"#f3f4f6",fontSize:13,boxSizing:"border-box",fontFamily:"inherit",outline:"none"},
  label:{display:"block",fontSize:10,fontWeight:700,color:"#6b7280",textTransform:"uppercase",letterSpacing:1,marginBottom:3},
  btn:(bg,color="#fff")=>({padding:"9px 16px",background:bg,border:"none",borderRadius:9,color,fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:"inherit"}),
  card:{background:"#111827",border:"1px solid #1f2937",borderRadius:13,padding:14,marginBottom:12}
};

function Campo({label,value,onChange,placeholder,full,small}){
  return(
    <div style={{gridColumn:full?"1 / -1":undefined,marginBottom:8}}>
      {label&&<label style={S.label}>{label}</label>}
      <input value={value} placeholder={placeholder||""} onChange={e=>onChange(e.target.value)}
        style={{...S.input,fontSize:small?11:13,padding:small?"5px 8px":"8px 10px"}}/>
    </div>
  );
}

function gerarTexto(dataRel,diaRel,sessoes,pacientes){
  let txt=`# 📋 RELATÓRIO DIÁRIO DE HEMODIÁLISE\n**📅 ${dataRel} (${diaRel}) — SESSÕES REALIZADAS**\n\n---\n\n`;
  sessoes.forEach(s=>{
    const p=pacientes.find(x=>x.id===s.id);
    if(!p)return;
    const em=STATUS_EMOJI[s.status];
    txt+=`## **${em} ${p.nome.toUpperCase()}**\n`;
    if(p.idade) txt+=`👤 **Idade:** ${p.idade}  \n`;
    if(p.cidade) txt+=`📍 **Cidade:** ${p.cidade}  \n`;
    if(p.local||p.leito) txt+=`🏥 **${p.local}${p.leito?` - L:${p.leito}`:""}**  \n`;
    if(p.diagnostico) txt+=`🩺 **Diagnóstico:** ${p.diagnostico}  \n`;
    if(p.inicioHD) txt+=`📆 **Iniciou HD:** ${p.inicioHD}  \n`;
    if(p.acesso) txt+=`💉 **Acesso:** ${p.acesso}  \n`;
    if(s.diurese) txt+=`💧 **Diurese:** ${s.diurese}  \n`;
    txt+=`\n`;
    if(s.status==="SEM PROGRAMAÇÃO"){
      txt+=`📋 **HD do dia:** **SEM PROGRAMAÇÃO**\n`;
      if(s.observacoes) txt+=`📝 **Observações:** ${s.observacoes}\n`;
      txt+=`\n---\n\n`;return;
    }
    if(s.dataExames){
      txt+=`🧪 **Exames ${s.dataExames}:**  \n`;
      const labs=[["Hb",s.hb],["Ht",s.ht],["Ur",s.ur],["Cr",s.cr],["K",s.k],["Na",s.na]];
      const ls=labs.filter(([,v])=>v).map(([k,v])=>`**${k}: ${v}**`).join("  |  ");
      if(ls) txt+=`${ls}\n`;
      txt+=`\n`;
    }
    txt+=`⚗️ **HD do dia:** **${s.status}**\n`;
    txt+=`- ⏱️ **Programação:** ${s.duracao||"—"} | 💦 UF: ${s.uf||"—"} | 💊 Heparina: ${s.heparina||"—"}\n`;
    if(s.status==="SUSPENSA PRECOCEMENTE"){
      if(s.tempoRealizado) txt+=`- ⏳ **Tempo realizado:** **${s.tempoRealizado}**\n`;
      if(s.motivoSuspensao) txt+=`- ⚠️ **Motivo da suspensão:** **${s.motivoSuspensao}**\n`;
      if(s.ufRealizada) txt+=`- 💦 **UF realizada:** ${s.ufRealizada}\n`;
    }else if(s.status==="NÃO REALIZADA"){
      if(s.motivoNaoRealizada) txt+=`- ❌ **Motivo:** **${s.motivoNaoRealizada}**\n`;
    }else{
      if(s.evolucao) txt+=`- ✅ **Evolução:** **${s.evolucao}**\n`;
    }
    if(s.observacoes) txt+=`\n📝 **Observações:** ${s.observacoes}\n`;
    txt+=`\n---\n\n`;
  });
  return txt;
}

// ── MODAL CADASTRO ──────────────────────────────────────────────────────────
function ModalCadastro({inicial,onSalvar,onFechar}){
  const [dados,setDados]=useState(inicial?{...inicial,diasHD:[...(inicial.diasHD||[1,3,5])],ultimoExame:{...EMPTY_EXAMES,...inicial.ultimoExame}}:{...novoPaciente()});
  const set=k=>v=>setDados(p=>({...p,[k]:v}));
  const setEx=k=>v=>setDados(p=>({...p,ultimoExame:{...p.ultimoExame,[k]:v}}));
  const toggleDia=d=>setDados(p=>({...p,diasHD:p.diasHD.includes(d)?p.diasHD.filter(x=>x!==d):[...p.diasHD,d].sort()}));
  const ok=dados.nome.trim().length>0;

  return(
    <div style={{position:"fixed",inset:0,background:"#000c",zIndex:100,display:"flex",alignItems:"center",justifyContent:"center",padding:12,overflowY:"auto"}}>
      <div style={{background:"#0f172a",border:"1px solid #334155",borderRadius:18,padding:20,width:"100%",maxWidth:520,maxHeight:"90vh",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
          <h3 style={{margin:0,fontSize:16,fontWeight:900,color:"#f1f5f9"}}>🏥 {inicial?.nome?"Editar":"Novo"} Paciente</h3>
          <button onClick={onFechar} style={{background:"none",border:"none",color:"#64748b",fontSize:20,cursor:"pointer"}}>✕</button>
        </div>

        <div style={{fontSize:10,fontWeight:800,color:"#3b82f6",letterSpacing:2,textTransform:"uppercase",marginBottom:10}}>📋 Dados Fixos</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:4}}>
          <Campo label="Nome Completo *" value={dados.nome} onChange={set("nome")} placeholder="Nome do paciente" full/>
          <Campo label="Idade" value={dados.idade} onChange={set("idade")} placeholder="Ex: 64 anos"/>
          <Campo label="Cidade" value={dados.cidade} onChange={set("cidade")} placeholder="Ex: São Luís - MA"/>
          <Campo label="Local" value={dados.local} onChange={set("local")} placeholder="UTI / Enfermaria"/>
          <Campo label="Leito" value={dados.leito} onChange={set("leito")} placeholder="Ex: 08"/>
          <Campo label="Diagnóstico" value={dados.diagnostico} onChange={set("diagnostico")} placeholder="Ex: Sepse / IRA / DM" full/>
          <Campo label="Iniciou HD" value={dados.inicioHD} onChange={set("inicioHD")} placeholder="Ex: 15/02/26"/>
          <Campo label="Acesso" value={dados.acesso} onChange={set("acesso")} placeholder="Ex: CDL em VJD"/>
        </div>

        {/* Dias de HD */}
        <div style={{marginTop:14,marginBottom:14}}>
          <div style={{fontSize:10,fontWeight:800,color:"#10b981",letterSpacing:2,textTransform:"uppercase",marginBottom:8}}>📅 Dias de HD na Semana</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {[1,2,3,4,5,6].map(d=>{
              const ativo=dados.diasHD.includes(d);
              return(
                <button key={d} onClick={()=>toggleDia(d)} style={{
                  padding:"6px 12px",borderRadius:8,fontSize:12,fontWeight:800,cursor:"pointer",fontFamily:"inherit",
                  border:`1.5px solid ${ativo?"#10b981":"#374151"}`,
                  background:ativo?"#10b98130":"transparent",
                  color:ativo?"#10b981":"#6b7280"
                }}>{DIAS_SEMANA[d]}</button>
              );
            })}
          </div>
          <div style={{fontSize:11,color:"#4b5563",marginTop:6}}>💡 Selecione os dias em que este paciente dialisa</div>
        </div>

        {/* Último exame */}
        <div style={{fontSize:10,fontWeight:800,color:"#f59e0b",letterSpacing:2,textTransform:"uppercase",marginBottom:8}}>🧪 Último Exame (opcional)</div>
        <Campo label="Data dos exames" value={dados.ultimoExame.dataExames} onChange={setEx("dataExames")} placeholder="Ex: 07/06/2026" full/>
        <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:5,marginBottom:6}}>
          {["hb","ht","ur","cr","k","na"].map(ex=>(
            <div key={ex}>
              <div style={{fontSize:10,fontWeight:800,color:"#6b7280",textAlign:"center",marginBottom:3}}>{ex.toUpperCase()}</div>
              <input value={dados.ultimoExame[ex]} placeholder="—" onChange={e=>setEx(ex)(e.target.value)}
                style={{...S.input,padding:"5px 3px",textAlign:"center",fontSize:11}}/>
            </div>
          ))}
        </div>

        <button onClick={()=>ok&&onSalvar(dados)} style={{...S.btn(ok?"#1d4ed8":"#374151"),width:"100%",padding:"12px 0",fontSize:14,marginTop:8}}>
          💾 Salvar Paciente
        </button>
      </div>
    </div>
  );
}

// ── APP PRINCIPAL ────────────────────────────────────────────────────────────

// ── RELATÓRIO VISUAL (documento) ────────────────────────────────────────────
const numv=v=>parseFloat(String(v||"").replace(",","."));
const alerta=(k,v)=>{const n=numv(v);if(isNaN(n))return false;
  if(k==="k")return n<3.5||n>5.5; if(k==="na")return n<135||n>145; if(k==="hb")return n<8; return false;};
const LABS=[["hb","Hb","g/dL"],["ht","Ht","%"],["ur","Ur","mg/dL"],["cr","Cr","mg/dL"],["k","K","mEq/L"],["na","Na","mEq/L"]];

function RelatorioVisual({snap}){
  if(!snap)return null;
  const {data,dia,sessoes,pacs}=snap;
  const info=(ic,l,v)=>v?(<div><div style={{fontSize:10,color:"#94a3b8",fontWeight:700,textTransform:"uppercase",letterSpacing:.5}}>{ic} {l}</div><div style={{fontSize:13,fontWeight:700,color:"#1e293b"}}>{v}</div></div>):null;
  const chip=(t,bg,fg)=><span style={{background:bg,color:fg,fontSize:11,fontWeight:800,padding:"4px 10px",borderRadius:99}}>{t}</span>;
  return(
    <div id="folha" style={{background:"#f8fafc",color:"#0f172a",borderRadius:16,overflow:"hidden",boxShadow:"0 10px 40px #0008"}}>
      <style>{`@media print{body *{visibility:hidden}#folha,#folha *{visibility:visible}#folha{position:absolute;left:0;top:0;width:100%;box-shadow:none!important;border-radius:0!important}}`}</style>
      <div style={{background:"linear-gradient(135deg,#0b1f3a,#1d4ed8)",color:"#fff",padding:"24px 20px"}}>
        <div style={{fontSize:10,letterSpacing:3,opacity:.7,fontWeight:700}}>UNIDADE DE TERAPIA INTENSIVA</div>
        <div style={{fontSize:21,fontWeight:900,marginTop:4}}>Relatório Diário de Hemodiálise</div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:12}}>
          {chip(`📅 ${data}`,"#ffffff25","#fff")}{chip(dia,"#ffffff25","#fff")}{chip(`${sessoes.length} paciente(s)`,"#ffffff25","#fff")}
        </div>
      </div>
      <div style={{padding:14}}>
        {sessoes.map(s=>{
          const p=pacs.find(x=>x.id===s.id); if(!p)return null;
          const cor=STATUS_COR[s.status]; const sem=s.status==="SEM PROGRAMAÇÃO";
          const motivo=s.status==="SUSPENSA PRECOCEMENTE"?s.motivoSuspensao:s.status==="NÃO REALIZADA"?s.motivoNaoRealizada:"";
          return(
            <div key={s.id} style={{background:"#fff",border:"1px solid #e2e8f0",borderLeft:`6px solid ${cor}`,borderRadius:14,padding:16,marginBottom:14,breakInside:"avoid"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8,flexWrap:"wrap"}}>
                <div>
                  <div style={{fontSize:16,fontWeight:900,color:"#0f172a"}}>{p.nome.toUpperCase()}</div>
                  <div style={{fontSize:12,color:"#64748b",marginTop:2}}>🏥 {p.local}{p.leito?` · Leito ${p.leito}`:""}</div>
                </div>
                {chip(`${STATUS_EMOJI[s.status]} ${s.status}`,cor+"22",cor)}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:12,marginTop:14,paddingTop:12,borderTop:"1px solid #f1f5f9"}}>
                {info("👤","Idade",p.idade)}{info("📍","Cidade",p.cidade)}{info("💉","Acesso",p.acesso)}{info("📆","Iniciou HD",p.inicioHD)}{info("💧","Diurese",s.diurese)}
              </div>
              {p.diagnostico&&<div style={{marginTop:12,background:"#f1f5f9",borderRadius:10,padding:"8px 12px",fontSize:12,color:"#334155"}}>🩺 <b>Diagnóstico:</b> {p.diagnostico}</div>}
              {!sem&&<>
                {s.dataExames&&<div style={{marginTop:14}}>
                  <div style={{fontSize:11,fontWeight:800,color:"#b45309",marginBottom:6}}>🧪 EXAMES · {s.dataExames}</div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:6}}>
                    {LABS.map(([k,l])=>{const bad=alerta(k,s[k]);return(
                      <div key={k} style={{textAlign:"center",borderRadius:10,padding:"7px 2px",background:bad?"#fee2e2":"#f1f5f9",border:`1px solid ${bad?"#fca5a5":"#e2e8f0"}`}}>
                        <div style={{fontSize:10,fontWeight:800,color:bad?"#b91c1c":"#64748b"}}>{l}</div>
                        <div style={{fontSize:14,fontWeight:900,color:bad?"#b91c1c":"#0f172a"}}>{s[k]||"—"}</div>
                      </div>);})}
                  </div>
                </div>}
                <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:14}}>
                  {chip(`⏱️ ${s.duracao||"—"}`,"#ede9fe","#5b21b6")}{chip(`💦 UF ${s.uf||"—"}`,"#e0f2fe","#075985")}{chip(`💊 ${s.heparina||"—"}`,"#fef3c7","#92400e")}
                  {s.status==="SUSPENSA PRECOCEMENTE"&&s.tempoRealizado&&chip(`⏳ Realizado ${s.tempoRealizado}`,"#ffedd5","#9a3412")}
                  {s.status==="SUSPENSA PRECOCEMENTE"&&s.ufRealizada&&chip(`💦 UF real. ${s.ufRealizada}`,"#ffedd5","#9a3412")}
                </div>
                {motivo&&<div style={{marginTop:12,background:cor+"18",borderRadius:10,padding:"8px 12px",fontSize:12,color:"#1e293b"}}>⚠️ <b>Motivo:</b> {motivo}</div>}
                {s.evolucao&&<div style={{marginTop:12,background:"#ecfdf5",borderRadius:10,padding:"8px 12px",fontSize:12,color:"#065f46"}}>✅ <b>Evolução:</b> {s.evolucao}</div>}
              </>}
              {s.observacoes&&<div style={{marginTop:12,background:"#fffbeb",borderRadius:10,padding:"8px 12px",fontSize:12,color:"#78350f"}}>📝 <b>Observações:</b> {s.observacoes}</div>}
            </div>);
        })}
        <div style={{marginTop:24,paddingTop:10,borderTop:"1px dashed #cbd5e1",fontSize:11,color:"#94a3b8",display:"flex",justifyContent:"space-between"}}>
          <span>Enfermeiro(a) responsável: ____________________</span><span>COREN: ________</span>
        </div>
      </div>
    </div>
  );
}

export default function App(){
  const [tela,setTela]=useState("programacao");
  const [pacientes,setPacientes]=useState(carregarPacientes);
  useEffect(()=>{
    try { localStorage.setItem(CHAVE_STORAGE, JSON.stringify(pacientes)); } catch {}
  },[pacientes]);
  const [sessoes,setSessoes]=useState([]);
  const [dataRel,setDataRel]=useState(hoje());
  const [diaRel,setDiaRel]=useState(diaHoje());
  const [relatorio,setRelatorio]=useState("");
  const [snap,setSnap]=useState(null);
  const [copiado,setCopiado]=useState(false);
  const [modal,setModal]=useState(false);
  const [editandoId,setEditandoId]=useState(null);
  const [confirmarExcId,setConfirmarExcId]=useState(null);
  const [modoExportar,setModoExportar]=useState(false);
  const [modoImportar,setModoImportar]=useState(false);
  const [jsonImport,setJsonImport]=useState("");
  const [copiadoExp,setCopiadoExp]=useState(false);

  const semana=gerarSemana();
  const jsonExport=JSON.stringify(pacientes,null,2);

  const copiarExp=()=>{
    navigator.clipboard.writeText(jsonExport).then(()=>{setCopiadoExp(true);setTimeout(()=>setCopiadoExp(false),2500);});
  };

  const confirmarImport=()=>{
    try{
      const data=JSON.parse(jsonImport);
      const lista=Array.isArray(data)?data:data.pacientes;
      if(!lista)throw new Error();
      const listaFixa=lista.map(p=>({...novoPaciente(),...p,diasHD:p.diasHD||[1,3,5],ultimoExame:{...EMPTY_EXAMES,...p.ultimoExame}}));
      setPacientes(listaFixa);
      setModoImportar(false);setJsonImport("");
      alert(`✅ ${listaFixa.length} paciente(s) importado(s)!`);
    }catch{alert("❌ JSON inválido.");}
  };

  const salvarPaciente=(dados)=>{
    if(editandoId){
      setPacientes(prev=>prev.map(p=>p.id===editandoId?{...dados}:p));
    }else{
      setPacientes(prev=>[...prev,{...dados}]);
    }
    setModal(false);setEditandoId(null);
  };

  const excluir=(id)=>{
    setPacientes(prev=>prev.filter(p=>p.id!==id));
    setSessoes(prev=>prev.filter(s=>s.id!==id));
    setConfirmarExcId(null);
  };

  const toggleDiaPac=(pacId,diaIdx)=>{
    setPacientes(prev=>prev.map(p=>{
      if(p.id!==pacId)return p;
      const diasHD=p.diasHD.includes(diaIdx)?p.diasHD.filter(d=>d!==diaIdx):[...p.diasHD,diaIdx].sort();
      return{...p,diasHD};
    }));
  };

  // Sessão
  const nasSessoes=sessoes.map(s=>s.id);
  const disponiveis=pacientes.filter(p=>!nasSessoes.includes(p.id));
  const addSessao=(pac)=>{if(sessoes.find(s=>s.id===pac.id))return;setSessoes(prev=>[...prev,{...novoDiario(pac),id:pac.id}]);};
  const remSessao=(id)=>setSessoes(prev=>prev.filter(s=>s.id!==id));
  const updSessao=(id,k,v)=>setSessoes(prev=>prev.map(s=>s.id===id?{...s,[k]:v}:s));

  const gerar=()=>{
    const pacs=pacientes.map(p=>{
      const s=sessoes.find(x=>x.id===p.id);
      if(s&&s.dataExames)return{...p,ultimoExame:{dataExames:s.dataExames,hb:s.hb,ht:s.ht,ur:s.ur,cr:s.cr,k:s.k,na:s.na}};
      return p;
    });
    setPacientes(pacs);
    setRelatorio(gerarTexto(dataRel,diaRel,sessoes,pacs));
    setSnap({data:dataRel,dia:diaRel,sessoes:[...sessoes],pacs});
    setTela("relatorio");
  };

  // ── TELA EXPORTAR ──
  if(modoExportar)return(
    <div style={{minHeight:"100vh",background:"#030712",color:"#f3f4f6",fontFamily:"system-ui,sans-serif",padding:16}}>
      <div style={{maxWidth:600,margin:"0 auto"}}>
        <button onClick={()=>setModoExportar(false)} style={{...S.btn("#1f2937"),marginBottom:20}}>← Voltar</button>
        <h2 style={{margin:"0 0 8px",fontSize:18,fontWeight:900}}>📤 Exportar Pacientes</h2>
        <p style={{fontSize:13,color:"#6b7280",marginBottom:14}}>Copie e salve no WhatsApp, Google Keep ou Bloco de Notas. Os dias de HD e últimos exames ficam salvos junto!</p>
        <button onClick={copiarExp} style={{...S.btn(copiadoExp?"#065f46":"#1d4ed8"),width:"100%",padding:"12px 0",fontSize:14,marginBottom:12}}>
          {copiadoExp?"✅ Copiado!":"📋 Copiar JSON"}
        </button>
        <textarea readOnly value={jsonExport} style={{width:"100%",minHeight:280,background:"#111827",border:"1px solid #374151",borderRadius:12,color:"#9ca3af",fontSize:11,padding:12,boxSizing:"border-box",fontFamily:"monospace",resize:"vertical"}}/>
      </div>
    </div>
  );

  // ── TELA IMPORTAR ──
  if(modoImportar)return(
    <div style={{minHeight:"100vh",background:"#030712",color:"#f3f4f6",fontFamily:"system-ui,sans-serif",padding:16}}>
      <div style={{maxWidth:600,margin:"0 auto"}}>
        <button onClick={()=>{setModoImportar(false);setJsonImport("");}} style={{...S.btn("#1f2937"),marginBottom:20}}>← Voltar</button>
        <h2 style={{margin:"0 0 8px",fontSize:18,fontWeight:900}}>📥 Importar Pacientes</h2>
        <p style={{fontSize:13,color:"#6b7280",marginBottom:14}}>Cole aqui o JSON que você copiou anteriormente.</p>
        <textarea value={jsonImport} onChange={e=>setJsonImport(e.target.value)} placeholder="Cole o JSON aqui..."
          style={{width:"100%",minHeight:200,background:"#111827",border:"1px solid #374151",borderRadius:12,color:"#f3f4f6",fontSize:13,padding:12,boxSizing:"border-box",fontFamily:"monospace",resize:"vertical",marginBottom:12,outline:"none"}}/>
        <button onClick={confirmarImport} style={{...S.btn(jsonImport.trim()?"#1d4ed8":"#374151"),width:"100%",padding:"12px 0",fontSize:14}}>
          ✅ Confirmar Importação
        </button>
      </div>
    </div>
  );

  // ── APP PRINCIPAL ──
  return(
    <div style={{minHeight:"100vh",background:"#030712",color:"#f3f4f6",fontFamily:"system-ui,sans-serif"}}>

      {modal&&<ModalCadastro
        inicial={editandoId?pacientes.find(p=>p.id===editandoId):null}
        onSalvar={salvarPaciente}
        onFechar={()=>{setModal(false);setEditandoId(null);}}
      />}

      {/* Header */}
      <div style={{background:"#0d1117",borderBottom:"1px solid #1f2937",padding:"14px 14px 0"}}>
        <div style={{maxWidth:720,margin:"0 auto"}}>
          <h1 style={{margin:"0 0 12px",fontSize:17,fontWeight:900}}>📋 HD · UTI — Gestão Completa</h1>
          <div style={{display:"flex",gap:3,overflowX:"auto"}}>
            {[["programacao","📅 Programação"],["sessao","💉 Sessão"],["pacientes","👥 Pacientes"],["relatorio","📄 Relatório"]].map(([k,l])=>(
              <button key={k} onClick={()=>setTela(k)} style={{
                padding:"7px 11px",border:"none",borderRadius:"7px 7px 0 0",cursor:"pointer",
                fontWeight:700,fontSize:11,fontFamily:"inherit",whiteSpace:"nowrap",
                background:tela===k?"#1d4ed8":"transparent",
                color:tela===k?"#fff":"#6b7280",
              }}>{l}{k==="pacientes"?` (${pacientes.length})`:""}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{maxWidth:720,margin:"0 auto",padding:14}}>

        {/* ── PROGRAMAÇÃO SEMANAL ── */}
        {tela==="programacao"&&(
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
              <div>
                <div style={{fontSize:15,fontWeight:900,color:"#f1f5f9"}}>📅 Programação Semanal</div>
                <div style={{fontSize:11,color:"#6b7280",marginTop:2}}>Toque nos dias para ativar/desativar HD de cada paciente</div>
              </div>
              <button onClick={()=>{setEditandoId(null);setModal(true);}} style={{...S.btn("#1d4ed8"),padding:"7px 14px",fontSize:12}}>+ Paciente</button>
            </div>

            {pacientes.length===0?(
              <div style={{textAlign:"center",padding:"50px 20px",color:"#4b5563"}}>
                <div style={{fontSize:44,marginBottom:12}}>📅</div>
                <div style={{fontSize:15,fontWeight:700}}>Nenhum paciente cadastrado</div>
                <div style={{fontSize:13,marginTop:6}}>Vá em <strong>Pacientes</strong> para cadastrar ou clique em <strong>+ Paciente</strong></div>
              </div>
            ):(
              <div style={{overflowX:"auto"}}>
                <table style={{width:"100%",borderCollapse:"collapse",minWidth:500}}>
                  <thead>
                    <tr>
                      <th style={{background:"#1e293b",color:"#94a3b8",fontSize:11,fontWeight:800,padding:"8px 10px",textAlign:"left",borderRadius:"8px 0 0 0",whiteSpace:"nowrap"}}>PACIENTE / SETOR</th>
                      {semana.filter(d=>d.idx!==0).map(d=>(
                        <th key={d.idx} style={{background:"#1e293b",color:"#94a3b8",fontSize:10,fontWeight:800,padding:"6px 4px",textAlign:"center",minWidth:52}}>
                          <div style={{color:"#f1f5f9"}}>{d.label}</div>
                          <div style={{color:"#475569",fontSize:9}}>{d.data}</div>
                        </th>
                      ))}
                      <th style={{background:"#1e293b",padding:"8px 6px",borderRadius:"0 8px 0 0"}}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {pacientes.map((p,idx)=>(
                      <tr key={p.id} style={{background:idx%2===0?"#0f172a":"#111827"}}>
                        <td style={{padding:"8px 10px",borderBottom:"1px solid #1f2937"}}>
                          <div style={{fontSize:12,fontWeight:700,color:"#e2e8f0",whiteSpace:"nowrap"}}>{p.nome.split(" ").slice(0,2).join(" ")}</div>
                          <div style={{fontSize:10,color:"#475569"}}>{p.local} {p.leito?`L:${p.leito}`:""}</div>
                        </td>
                        {semana.filter(d=>d.idx!==0).map(d=>{
                          const dialisa=p.diasHD.includes(d.idx);
                          return(
                            <td key={d.idx} style={{padding:"4px",textAlign:"center",borderBottom:"1px solid #1f2937"}}>
                              <button onClick={()=>toggleDiaPac(p.id,d.idx)} style={{
                                width:"100%",padding:"5px 2px",borderRadius:6,border:"none",cursor:"pointer",
                                fontWeight:800,fontSize:10,fontFamily:"inherit",
                                background:dialisa?"#d5f5e3":"#fde8e8",
                                color:dialisa?"#1e8449":"#922b21"
                              }}>{dialisa?"✅":"❌"}</button>
                            </td>
                          );
                        })}
                        <td style={{padding:"4px 6px",borderBottom:"1px solid #1f2937",textAlign:"center"}}>
                          <button onClick={()=>{setEditandoId(p.id);setModal(true);}} style={{background:"#1e293b",border:"none",color:"#94a3b8",borderRadius:6,padding:"4px 7px",cursor:"pointer",fontSize:11}}>✏️</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Botão gerar sessão do dia */}
            {pacientes.length>0&&(
              <button onClick={()=>{
                const hoje_idx=new Date().getDay();
                const pacsHoje=pacientes.filter(p=>p.diasHD.includes(hoje_idx));
                setSessoes(pacsHoje.map(p=>({...novoDiario(p),id:p.id})));
                setTela("sessao");
              }} style={{...S.btn("#065f46"),width:"100%",padding:"12px 0",fontSize:14,marginTop:16}}>
                💉 Gerar Sessão de Hoje Automaticamente
              </button>
            )}
          </div>
        )}

        {/* ── SESSÃO DO DIA ── */}
        {tela==="sessao"&&(
          <div>
            <div style={{...S.card}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <div><label style={S.label}>📅 Data</label><input value={dataRel} onChange={e=>setDataRel(e.target.value)} style={S.input} placeholder="DD/MM/AAAA"/></div>
                <div>
                  <label style={S.label}>📆 Dia da Semana</label>
                  <select value={diaRel} onChange={e=>setDiaRel(e.target.value)} style={S.input}>
                    {DIAS_FULL.map(d=><option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {disponiveis.length>0&&(
              <div style={{...S.card,border:"1px dashed #374151"}}>
                <div style={S.label}>➕ Adicionar à sessão</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:7,marginTop:7}}>
                  {disponiveis.map(p=>(
                    <button key={p.id} onClick={()=>addSessao(p)} style={S.btn("#1f2937","#d1d5db")}>
                      + {p.nome.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {pacientes.length===0&&(
              <div style={{textAlign:"center",padding:"40px 20px",color:"#4b5563"}}>
                <div style={{fontSize:40,marginBottom:10}}>👥</div>
                <div style={{fontSize:14,fontWeight:700}}>Nenhum paciente cadastrado</div>
              </div>
            )}

            {sessoes.map(s=>{
              const p=pacientes.find(x=>x.id===s.id);
              if(!p)return null;
              const cor=STATUS_COR[s.status];
              const suspensa=s.status==="SUSPENSA PRECOCEMENTE";
              const naoReal=s.status==="NÃO REALIZADA";
              const semProg=s.status==="SEM PROGRAMAÇÃO";

              return(
                <div key={s.id} style={{background:"#111827",border:`1.5px solid ${cor}50`,borderRadius:15,marginBottom:14,overflow:"hidden"}}>
                  <div style={{background:`${cor}18`,padding:"11px 14px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div>
                      <div style={{fontWeight:900,fontSize:14}}>{STATUS_EMOJI[s.status]} {p.nome.toUpperCase()}</div>
                      <div style={{fontSize:10,color:"#6b7280",marginTop:1}}>{[p.local,p.leito?`L:${p.leito}`:"",p.acesso].filter(Boolean).join(" · ")}</div>
                    </div>
                    <button onClick={()=>remSessao(s.id)} style={{background:"#7f1d1d30",border:"1px solid #ef444430",color:"#ef4444",borderRadius:7,padding:"4px 9px",cursor:"pointer",fontSize:11,fontWeight:700}}>✕</button>
                  </div>

                  <div style={{padding:"12px 14px"}}>
                    <div style={{marginBottom:12}}>
                      <label style={S.label}>Status da Sessão</label>
                      <div style={{display:"flex",gap:5,flexWrap:"wrap",marginTop:5}}>
                        {STATUS.map(st=>(
                          <button key={st} onClick={()=>updSessao(s.id,"status",st)} style={{
                            padding:"4px 9px",borderRadius:7,fontSize:10,fontWeight:700,cursor:"pointer",fontFamily:"inherit",
                            border:`1.5px solid ${STATUS_COR[st]}`,
                            background:s.status===st?STATUS_COR[st]+"30":"transparent",
                            color:s.status===st?STATUS_COR[st]:"#6b7280"
                          }}>{STATUS_EMOJI[st]} {st}</button>
                        ))}
                      </div>
                    </div>

                    {semProg?(
                      <div><label style={S.label}>📝 Observações</label>
                        <input value={s.observacoes} placeholder="Ex: Sem programação no dia" onChange={e=>updSessao(s.id,"observacoes",e.target.value)} style={S.input}/>
                      </div>
                    ):(
                      <>
                        <div style={{marginBottom:9}}><label style={S.label}>💧 Diurese</label>
                          <input value={s.diurese} placeholder="Ex: ANÚRICA / Preservada" onChange={e=>updSessao(s.id,"diurese",e.target.value)} style={S.input}/>
                        </div>
                        <div style={{marginBottom:12}}>
                          <label style={{...S.label,color:"#d97706"}}>🧪 Exames</label>
                          <input value={s.dataExames} placeholder="Data dos exames" onChange={e=>updSessao(s.id,"dataExames",e.target.value)} style={{...S.input,marginBottom:7}}/>
                          <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:5}}>
                            {["hb","ht","ur","cr","k","na"].map(ex=>(
                              <div key={ex}>
                                <div style={{fontSize:10,fontWeight:800,color:"#6b7280",textAlign:"center",marginBottom:3}}>{ex.toUpperCase()}</div>
                                <input value={s[ex]} placeholder="—" onChange={e=>updSessao(s.id,ex,e.target.value)}
                                  style={{...S.input,padding:"5px 3px",textAlign:"center",fontSize:11}}/>
                              </div>
                            ))}
                          </div>
                          {p.ultimoExame?.dataExames&&<div style={{fontSize:10,color:"#4b5563",marginTop:5}}>📌 Último exame: {p.ultimoExame.dataExames}</div>}
                        </div>
                        <div>
                          <label style={{...S.label,color:"#7c3aed"}}>💉 Sessão HD</label>
                          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7,marginTop:6}}>
                            <div><label style={S.label}>Duração</label><input value={s.duracao} placeholder="Ex: 3 horas" onChange={e=>updSessao(s.id,"duracao",e.target.value)} style={S.input}/></div>
                            <div><label style={S.label}>UF programada</label><input value={s.uf} placeholder="Ex: 2 litros" onChange={e=>updSessao(s.id,"uf",e.target.value)} style={S.input}/></div>
                            <div style={{gridColumn:"1 / -1"}}><label style={S.label}>Heparina</label><input value={s.heparina} placeholder="5.000 UI" onChange={e=>updSessao(s.id,"heparina",e.target.value)} style={S.input}/></div>
                            {suspensa&&<>
                              <div><label style={S.label}>Tempo realizado</label><input value={s.tempoRealizado} placeholder="Ex: 2h" onChange={e=>updSessao(s.id,"tempoRealizado",e.target.value)} style={S.input}/></div>
                              <div><label style={S.label}>UF realizada</label><input value={s.ufRealizada} placeholder="Ex: 0,7L" onChange={e=>updSessao(s.id,"ufRealizada",e.target.value)} style={S.input}/></div>
                              <div style={{gridColumn:"1 / -1"}}><label style={S.label}>⚠️ Motivo suspensão</label><input value={s.motivoSuspensao} placeholder="Ex: Hipotensão" onChange={e=>updSessao(s.id,"motivoSuspensao",e.target.value)} style={S.input}/></div>
                            </>}
                            {naoReal&&<div style={{gridColumn:"1 / -1"}}><label style={S.label}>❌ Motivo não realizada</label><input value={s.motivoNaoRealizada} placeholder="Ex: Instabilidade hemodinâmica" onChange={e=>updSessao(s.id,"motivoNaoRealizada",e.target.value)} style={S.input}/></div>}
                            {!suspensa&&!naoReal&&<div style={{gridColumn:"1 / -1"}}><label style={S.label}>✅ Evolução</label><input value={s.evolucao} placeholder="Ex: Sem intercorrências" onChange={e=>updSessao(s.id,"evolucao",e.target.value)} style={S.input}/></div>}
                            <div style={{gridColumn:"1 / -1"}}><label style={S.label}>📝 Observações</label><input value={s.observacoes} placeholder="Informações adicionais..." onChange={e=>updSessao(s.id,"observacoes",e.target.value)} style={S.input}/></div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {sessoes.length>0&&(
              <button onClick={gerar} style={{...S.btn("#1d4ed8"),width:"100%",padding:"13px 0",fontSize:14,marginTop:4}}>
                📋 Gerar Relatório
              </button>
            )}
          </div>
        )}

        {/* ── PACIENTES ── */}
        {tela==="pacientes"&&(
          <div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9,marginBottom:9}}>
              <button onClick={()=>{setEditandoId(null);setModal(true);}} style={{...S.btn("#1d4ed8"),padding:"10px 0"}}>+ Novo Paciente</button>
              <button onClick={()=>setModoExportar(true)} style={{...S.btn("#065f46"),padding:"10px 0"}}>📤 Exportar</button>
            </div>
            <button onClick={()=>setModoImportar(true)} style={{...S.btn("transparent","#6b7280"),border:"1.5px dashed #374151",width:"100%",padding:"10px 0",marginBottom:18,borderRadius:9,fontSize:12,fontWeight:700}}>
              📥 Importar Pacientes
            </button>

            {pacientes.length===0?(
              <div style={{textAlign:"center",padding:"40px 20px",color:"#4b5563"}}>
                <div style={{fontSize:42,marginBottom:10}}>🏥</div>
                <div style={{fontSize:14,fontWeight:700}}>Nenhum paciente cadastrado</div>
              </div>
            ):pacientes.map(p=>(
              <div key={p.id} style={S.card}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:900,fontSize:13,marginBottom:3}}>🏥 {p.nome}</div>
                    <div style={{fontSize:11,color:"#6b7280"}}>{[p.idade,p.cidade,`${p.local}${p.leito?` L:${p.leito}`:""}`].filter(Boolean).join(" · ")}</div>
                    {p.diagnostico&&<div style={{fontSize:10,color:"#4b5563",marginTop:2}}>🩺 {p.diagnostico}</div>}
                    <div style={{display:"flex",gap:4,flexWrap:"wrap",marginTop:6}}>
                      {[1,2,3,4,5,6].map(d=>(
                        <span key={d} style={{
                          fontSize:10,fontWeight:700,padding:"2px 7px",borderRadius:5,
                          background:p.diasHD?.includes(d)?"#d5f5e3":"#1f2937",
                          color:p.diasHD?.includes(d)?"#1e8449":"#4b5563"
                        }}>{DIAS_SEMANA[d]}</span>
                      ))}
                    </div>
                    {p.ultimoExame?.dataExames&&<div style={{fontSize:10,color:"#065f46",marginTop:5,background:"#065f4615",borderRadius:5,padding:"2px 7px",display:"inline-block"}}>🧪 Último exame: {p.ultimoExame.dataExames}</div>}
                  </div>
                  <div style={{display:"flex",gap:5,marginLeft:8,flexShrink:0}}>
                    <button onClick={()=>{setEditandoId(p.id);setModal(true);}} style={{...S.btn("#1f2937","#9ca3af"),padding:"5px 9px",fontSize:11}}>✏️</button>
                    {confirmarExcId===p.id?(
                      <div style={{display:"flex",gap:4}}>
                        <button onClick={()=>excluir(p.id)} style={{background:"#ef4444",border:"none",color:"#fff",borderRadius:7,padding:"5px 9px",cursor:"pointer",fontSize:11,fontWeight:800}}>Confirmar</button>
                        <button onClick={()=>setConfirmarExcId(null)} style={{background:"#1f2937",border:"none",color:"#9ca3af",borderRadius:7,padding:"5px 9px",cursor:"pointer",fontSize:11}}>Cancelar</button>
                      </div>
                    ):(
                      <button onClick={()=>setConfirmarExcId(p.id)} style={{background:"#7f1d1d30",border:"1px solid #ef444430",color:"#ef4444",borderRadius:7,padding:"5px 9px",cursor:"pointer",fontSize:11,fontWeight:700}}>🗑️</button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── RELATÓRIO ── */}
        {tela==="relatorio"&&(
          <div>
            {relatorio?(
              <>
                <button onClick={()=>{navigator.clipboard.writeText(relatorio).then(()=>{setCopiado(true);setTimeout(()=>setCopiado(false),2500);});}}
                  style={{...S.btn(copiado?"#065f46":"#1d4ed8"),width:"100%",padding:"11px 0",fontSize:14,marginBottom:12}}>
                  {copiado?"✅ Copiado!":"📋 Copiar texto (WhatsApp)"}
                </button>
                <button onClick={()=>window.print()} style={{...S.btn("#065f46"),width:"100%",padding:"11px 0",fontSize:14,marginBottom:14}}>🖨️ Salvar PDF / Imprimir</button>
                <RelatorioVisual snap={snap}/>
              </>
            ):(
              <div style={{textAlign:"center",padding:"50px 20px",color:"#4b5563"}}>
                <div style={{fontSize:42,marginBottom:10}}>📄</div>
                <div style={{fontSize:14,fontWeight:700}}>Nenhum relatório gerado</div>
                <div style={{fontSize:12,marginTop:5}}>Preencha a sessão e clique em Gerar Relatório</div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
