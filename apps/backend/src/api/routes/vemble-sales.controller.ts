import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { Organization } from '@prisma/client';
// Vemble Task 016: Sales Inbox + COD orders (mock Yalidine until API keys)
type Order = { id:string; orgId:string; customer:string; phone:string; wilaya:string; product:string; price:number; status:string; tracking:string; createdAt:string };
const orders: Order[] = [];
const reply = (msg:string) => /prix|price|combien|شحال/i.test(msg)
  ? 'Salam! Le prix est affiché sur la publication, livraison disponible 58 wilayas, paiement à la livraison. Ab3atlna ism + numero + wilaya w nkamlo la commande.'
  : /livraison|delivery|توصيل/i.test(msg)
  ? 'Livraison Yalidine disponible, 24-72h selon wilaya, paiement à la livraison. Ab3atlna ism + numero + wilaya.'
  : 'Salam w marhba bik! Golna wach rak hab, w ab3atlna ism + numero + wilaya bach nkamlo.';
@Controller('/vemble-sales')
export class VembleSalesController {
  @Get('/inbox') inbox(@GetOrgFromRequest() org: Organization) {
    return { orgId: org.id, threads: [
      { id:'t1', channel:'instagram', customer:'Amine (Oran)', message:'Salam, chhal prix w livraison l Oran?', suggestedReply: reply('prix livraison'), status:'needs-approval' },
      { id:'t2', channel:'facebook', customer:'Sara (Alger)', message:'Kayn pointure 42?', suggestedReply: reply('pointure'), status:'needs-approval' },
    ], orders: orders.filter(o=>o.orgId===org.id) };
  }
  @Post('/reply') suggest(@Body() body:{message:string}) { return { reply: reply(body?.message||''), requiresApproval:true }; }
  @Post('/orders') create(@GetOrgFromRequest() org: Organization, @Body() b:any) {
    const o:Order={id:'ord-'+Date.now(),orgId:org.id,customer:b.customer||'',phone:b.phone||'',wilaya:b.wilaya||'',product:b.product||'',price:Number(b.price||0),status:'confirmed',tracking:'YAL-'+Math.random().toString(36).slice(2,8).toUpperCase(),createdAt:new Date().toISOString()};
    orders.unshift(o); return o;
  }
  @Post('/orders/:id/status') status(@Param('id') id:string,@Body() b:any){ const o=orders.find(x=>x.id===id); if(o) o.status=b.status||o.status; return o||{error:'not found'}; }
}
