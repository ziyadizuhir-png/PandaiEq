import {fit} from "../dsp/optimizer.ts";
self.onmessage=(e:MessageEvent)=>{
 const {revision,rows,dense,options}=e.data;
 try{self.postMessage({revision,result:fit(rows,dense,options)})}
 catch(err){self.postMessage({revision,error:err instanceof Error?err.message:String(err)})}
};
