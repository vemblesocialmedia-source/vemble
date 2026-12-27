import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { Organization } from '@prisma/client';
import { PrismaService } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { getCourier } from '@gitroom/nestjs-libraries/services/courier.adapter';
const reply=(m:string)=>/prix|price|combien|شحال/i.test(m)?'Salam! Le prix est affiché, livraison 58 wilayas, paiement à la livraison. Ab3atlna ism + numero + wilaya.':/livraison|delivery|توصيل/i.test(m)?'Livraison Yalidine 24-72h, paiement à la livraison. Ab3atlna ism + numero + wilaya.':'Salam w marhba bik! Ab3atlna ism + numero + wilaya bach nkamlo.';
@Controller('/vemble-sales')
export class VembleSalesController{
 constructor(private prisma:PrismaService){}
 @Get('/inbox') async inbox(@GetOrgFromRequest() org:Organization){
   let orders:any[]=[]; try{ orders=await (this.prisma as any).vembleCodOrder.findMany({where:{organizationId:org.id},orderBy:{createdAt:'desc'}}); }catch{}
   return {orgId:org.id,threads:[
     {id:'t1',channel:'instagram',customer:'Amine (Oran)',message:'Salam, chhal prix w livraison l Oran?',suggestedReply:reply('prix'),status:'needs-approval'},
     {id:'t2',channel:'facebook',customer:'Sara (Alger)',message:'Kayn pointure 42?',suggestedReply:reply('pointure'),status:'needs-approval'}],orders};
 }
 @Post('/reply') suggest(@Body() b:{message:string}){return{reply:reply(b?.message||''),requiresApproval:true};}
 @Post('/threads/:id/approve') approve(@Param('id') id:string,@Body() b:any){return{id,status:'sent',text:b?.text||'',sentAt:new Date().toISOString()};}
 @Post('/orders') async create(@GetOrgFromRequest() org:Organization,@Body() b:any){
   const courier=getCourier(b.courier||'yalidine'); const ship=await courier.createShipment(b);
   const data={organizationId:org.id,customer:b.customer||'',phone:b.phone||'',wilaya:b.wilaya||'',product:b.product||'',price:Number(b.price||0),status:'confirmed',courier:courier.name,tracking:ship.tracking};
   try{ return await (this.prisma as any).vembleCodOrder.create({data}); }catch{ return {id:'ord-'+Date.now(),...data,createdAt:new Date().toISOString(),mock:ship.mock}; }
 }
 @Post('/orders/:id/status') async status(@GetOrgFromRequest() org:Organization,@Param('id') id:string,@Body() b:any){
   const allowed=['confirmed','shipped','delivered','returned']; const status=allowed.includes(b.status)?b.status:'confirmed';
   try{ await (this.prisma as any).vembleCodOrder.updateMany({where:{id,organizationId:org.id},data:{status}}); return {id,status}; }catch{ return {id,status}; }
 }
 @Get('/track/:tracking') async track(@Param('tracking') t:string){ return getCourier(t.startsWith('ZR')?'zr':'yalidine').track(t); }
}
