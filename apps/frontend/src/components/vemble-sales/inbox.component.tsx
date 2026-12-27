'use client';
import { useEffect, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
export default function InboxComponent(){
  const fetch=useFetch(); const [data,setData]=useState<any>(null); const [form,setForm]=useState({customer:'',phone:'',wilaya:'',product:'',price:''});
  const load=async()=>{ try{ setData(await (await fetch('/vemble-sales/inbox')).json()); }catch{} };
  useEffect(()=>{load();},[]);
  const create=async()=>{ await fetch('/vemble-sales/orders',{method:'POST',body:JSON.stringify(form)}); load(); };
  return (<div className="flex-1 p-5 flex flex-col gap-5 overflow-y-auto">
    <h1 className="text-2xl font-bold">Sales Inbox</h1>
    <div className="grid md:grid-cols-2 gap-4">{(data?.threads||[]).map((t:any)=>(<div key={t.id} className="bg-newBgColorInner rounded-[24px] p-5 flex flex-col gap-3">
      <div className="text-sm opacity-60 capitalize">{t.channel} · {t.customer}</div><div>{t.message}</div>
      <div className="rounded-[18px] bg-boxFocused text-textItemFocused p-4 text-sm">{t.suggestedReply}</div>
      <div className="flex gap-2"><button className="px-4 py-2 rounded-full bg-btnPrimary text-white">Approve & send</button><button className="px-4 py-2 rounded-full bg-btnSimple">Edit</button></div>
    </div>))}</div>
    <h2 className="text-xl font-bold">COD Orders · Yalidine tracking</h2>
    <div className="bg-newBgColorInner rounded-[24px] p-5 flex flex-wrap gap-2">
      {(['customer','phone','wilaya','product','price'] as const).map(k=>(<input key={k} placeholder={k} value={(form as any)[k]} onChange={e=>setForm({...form,[k]:e.target.value})} className="px-4 py-2 rounded-full bg-btnSimple" />))}
      <button onClick={create} className="px-5 py-2 rounded-full bg-btnPrimary text-white">Create order</button>
    </div>
    <div className="flex flex-col gap-2">{(data?.orders||[]).map((o:any)=>(<div key={o.id} className="bg-newBgColorInner rounded-full px-5 py-3 flex flex-wrap gap-3 text-sm"><b>{o.customer}</b><span>{o.wilaya}</span><span>{o.product}</span><span>{o.price} DA</span><span>{o.tracking}</span><span className="capitalize">{o.status}</span></div>))}</div>
  </div>);
}
