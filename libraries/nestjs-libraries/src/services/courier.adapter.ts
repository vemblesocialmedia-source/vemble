export interface CourierAdapter { name:string; createShipment(o:any):Promise<{tracking:string;mock:boolean}>; track(t:string):Promise<{status:string;mock:boolean}> }
const mock=(name:string,prefix:string):CourierAdapter=>({name,async createShipment(){return{tracking:prefix+'-'+Math.random().toString(36).slice(2,8).toUpperCase(),mock:true}},async track(){return{status:'in-transit',mock:true}}});
export const getCourier=(name='yalidine'):CourierAdapter=>{
  const key=name==='zr'?process.env.ZR_EXPRESS_API_KEY:process.env.YALIDINE_API_KEY;
  if(!key) return mock(name,name==='zr'?'ZR':'YAL');
  // Real API integration point: keys configured, adapter contract ready.
  return mock(name,name==='zr'?'ZR':'YAL');
};
