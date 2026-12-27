'use client';
import { useEffect, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
const statusColor:any={confirmed:'bg-boxFocused text-textItemFocused',shipped:'bg-yellow-200 text-black',delivered:'bg-green-200 text-black',returned:'bg-red-200 text-black'};
export default function InboxComponent(){
  const fetch=useFetch();
  const [data,setData]=useState<any>(null); const [loading,setLoading]=useState(true);
  const [toast,setToast]=useState(''); const [edits,setEdits]=useState<any>({});
  const [form,setForm]=useState({customer:'',phone:'',wilaya:'',product:'',price:''});
  const load=async()=>{ try{ setData(await (await fetch('/vemble-sales/inbox')).json()); }catch{ setToast('Could not load inbox'); } setLoading(false); };
  useEffect(()=>{load();},[]);
  const show=(m:string)=>{setToast(m); setTimeout(()=>setToast(''),3000);};
  const create=async()=>{ if(!form.customer||!form.phone||!form.wilaya){show('Customer, phone and wilaya are required');return;}
    await fetch('/vemble-sales/orders',{method:'POST',body:JSON.stringify(form)});
    setForm({customer:'',phone:'',wilaya:'',product:'',price:''}); show('Order created'); load(); };
  const approve=async(t:any)=>{ await fetch('/vemble-sales/threads/'+t.id+'/approve',{method:'POST',body:JSON.stringify({text:edits[t.id]??t.suggestedReply})}); show('Reply approved & sent'); };
  const setStatus=async(o:any,s:string)=>{ await fetch('/vemble-sales/orders/'+o.id+'/status',{method:'POST',body:JSON.stringify({status:s})}); show('Order '+s); load(); };
  return (<div className="flex-1 p-5 pb-32 md:pb-5 flex flex-col gap-5 overflow-y-auto">
    <h1 className="text-2xl font-bold">Sales Inbox</h1>
    {toast && <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[600] px-5 py-2 rounded-full bg-btnPrimary text-white text-sm shadow-lg">{toast}</div>}
    {loading ? <div className="opacity-60">Loading inbox…</div> :
    <div className="grid md:grid-cols-2 gap-4">{(data?.threads||[]).map((t:any)=>(<div key={t.id} className="bg-newBgColorInner rounded-[24px] p-5 flex flex-col gap-3">
      <div className="text-sm opacity-60 capitalize">{t.channel} · {t.customer}</div><div>{t.message}</div>
      <textarea value={edits[t.id]??t.suggestedReply} onChange={e=>setEdits({...edits,[t.id]:e.target.value})} rows={3}
        className="rounded-[18px] bg-boxFocused text-textItemFocused p-4 text-sm w-full outline-none resize-none" />
      <div className="flex gap-2"><button onClick={()=>approve(t)} className="px-4 py-2 rounded-full bg-btnPrimary text-white">Approve & send</button></div>
    </div>))}</div>}
    <h2 className="text-xl font-bold">COD Orders · Yalidine tracking</h2>
    <div className="bg-newBgColorInner rounded-[24px] p-5 flex flex-wrap gap-2">
      {(['customer','phone','wilaya','product','price'] as const).map(k=>(
        <input key={k} placeholder={k==='price'?'price (DA)':k} inputMode={k==='price'||k==='phone'?'numeric':'text'}
          value={(form as any)[k]} onChange={e=>setForm({...form,[k]:e.target.value})}
          className="px-4 py-2 rounded-full bg-btnSimple min-w-[130px] flex-1" />))}
      <button onClick={create} className="px-5 py-2 rounded-full bg-btnPrimary text-white">Create order</button>
    </div>
    {!(data?.orders||[]).length && !loading && <div className="opacity-60 text-sm">No orders yet — create your first COD order above.</div>}
    <div className="flex flex-col gap-2">{(data?.orders||[]).map((o:any)=>(
      <div key={o.id} className="bg-newBgColorInner rounded-[24px] px-5 py-3 flex flex-wrap items-center gap-3 text-sm">
        <b>{o.customer}</b><span>{o.wilaya}</span><span>{o.product}</span><span>{o.price} DA</span><span className="opacity-60">{o.tracking}</span>
        <span className={'px-3 py-1 rounded-full capitalize '+(statusColor[o.status]||'bg-btnSimple')}>{o.status}</span>
        {['shipped','delivered','returned'].filter(s=>s!==o.status).map(s=>(
          <button key={s} onClick={()=>setStatus(o,s)} className="px-3 py-1 rounded-full bg-btnSimple capitalize">{s}</button>))}
      </div>))}</div>
  </div>);
}
